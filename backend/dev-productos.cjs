const http = require('http');
const fs = require('fs/promises');
const path = require('path');
const { validarProducto, armarProducto, serializar, esWebp, nombreBase } = require('./lib/productos.cjs');
const { leerMultipart } = require('./lib/multipart.cjs');

const ROOT = path.resolve(__dirname, '..');
const JSON_FILE = path.join(ROOT, 'data', 'productos.json');
const IMG_DIR = path.join(ROOT, 'assets', 'img', 'productos');
const IMG_RUTA = './assets/img/productos/';
const PORT = Number(process.env.PORT) || 4000;
const MAX_JSON = 200 * 1024;
const MAX_IMG = 10 * 1024 * 1024;

const MIME = {
    '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
    '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
    '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8',
};

class ErrorHttp extends Error {
    constructor(estado, mensaje, errores = null) {
        super(mensaje);
        this.estado = estado;
        this.errores = errores;
    }
}

async function leerLista() {
    let crudo;
    try {
        crudo = await fs.readFile(JSON_FILE, 'utf-8');
    } catch {
        throw new ErrorHttp(500, 'No encuentro data/productos.json.');
    }

    let lista;
    try {
        lista = JSON.parse(crudo);
    } catch {
        throw new ErrorHttp(500, 'data/productos.json no es un JSON válido.');
    }

    if (!Array.isArray(lista)) throw new ErrorHttp(500, 'data/productos.json debe ser un arreglo.');
    return lista;
}

async function escribirLista(lista) {
    const temporal = `${JSON_FILE}.tmp`;
    await fs.writeFile(temporal, serializar(lista), 'utf-8');
    await fs.rename(temporal, JSON_FILE);
}

let cola = Promise.resolve();

function enCola(tarea) {
    const resultado = cola.then(tarea);
    cola = resultado.catch(() => {});
    return resultado;
}

const siguienteId = (lista) => lista.reduce((mayor, producto) => Math.max(mayor, Number(producto.id) || 0), 0) + 1;

function validar(cuerpo) {
    const { errores, valor } = validarProducto(cuerpo);
    if (errores) throw new ErrorHttp(400, 'Revisa los datos del producto.', errores);
    return valor;
}

const crear = (cuerpo) => enCola(async () => {
    const valor = validar(cuerpo);
    const lista = await leerLista();
    const producto = armarProducto(valor, siguienteId(lista));
    lista.push(producto);
    await escribirLista(lista);
    return producto;
});

const editar = (id, cuerpo) => enCola(async () => {
    const valor = validar(cuerpo);
    const lista = await leerLista();
    const indice = lista.findIndex((producto) => producto.id === id);
    if (indice < 0) throw new ErrorHttp(404, 'Ese producto no existe.');
    lista[indice] = armarProducto(valor, id, lista[indice]);
    await escribirLista(lista);
    return lista[indice];
});

const eliminar = (id) => enCola(async () => {
    const lista = await leerLista();
    const indice = lista.findIndex((producto) => producto.id === id);
    if (indice < 0) throw new ErrorHttp(404, 'Ese producto no existe.');
    lista.splice(indice, 1);
    await escribirLista(lista);
    return lista.length;
});

async function guardarImagen(nombre, contenido) {
    if (!esWebp(contenido)) throw new ErrorHttp(415, 'El archivo no es un WebP válido.');

    await fs.mkdir(IMG_DIR, { recursive: true });
    const base = nombreBase(nombre);

    for (let indice = 0; indice < 1000; indice++) {
        const archivo = indice === 0 ? `${base}.webp` : `${base}-${indice}.webp`;
        try {
            await fs.writeFile(path.join(IMG_DIR, archivo), contenido, { flag: 'wx' });
            return { ruta: IMG_RUTA + archivo };
        } catch (error) {
            if (error.code !== 'EEXIST') throw error;
        }
    }

    throw new ErrorHttp(409, 'No pude encontrar un nombre libre para la imagen.');
}

function responder(res, estado, datos) {
    if (datos === undefined) {
        res.writeHead(estado);
        res.end();
        return;
    }
    res.writeHead(estado, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(datos));
}

function leerCuerpo(req, limite) {
    return new Promise((resolver, rechazar) => {
        let tamano = 0;
        let excedido = false;
        const partes = [];

        req.on('data', (parte) => {
            tamano += parte.length;
            if (tamano > limite) {
                excedido = true;
                return;
            }
            partes.push(parte);
        });
        req.on('end', () => (excedido
            ? rechazar(new ErrorHttp(413, 'El archivo es demasiado grande.'))
            : resolver(Buffer.concat(partes))));
        req.on('error', rechazar);
    });
}

function leerJson(buffer) {
    try {
        return JSON.parse(buffer.toString('utf-8'));
    } catch {
        throw new ErrorHttp(400, 'JSON inválido.');
    }
}

async function api(req, res, url) {
    const { pathname } = url;
    let coincidencia;

    if (pathname === '/api/productos') {
        if (req.method === 'GET') return responder(res, 200, await leerLista());
        if (req.method !== 'POST') throw new ErrorHttp(405, 'Usa GET o POST.');
        const producto = await crear(leerJson(await leerCuerpo(req, MAX_JSON)));
        console.log(`+ producto agregado (id ${producto.id})`);
        return responder(res, 201, producto);
    }

    if ((coincidencia = pathname.match(/^\/api\/productos\/(\d+)$/))) {
        const id = Number(coincidencia[1]);

        if (req.method === 'GET') {
            const producto = (await leerLista()).find((item) => item.id === id);
            if (!producto) throw new ErrorHttp(404, 'Ese producto no existe.');
            return responder(res, 200, producto);
        }

        if (req.method === 'PUT') {
            const producto = await editar(id, leerJson(await leerCuerpo(req, MAX_JSON)));
            console.log(`~ producto ${id} actualizado`);
            return responder(res, 200, producto);
        }

        if (req.method === 'DELETE') {
            const total = await eliminar(id);
            console.log(`- producto ${id} eliminado (total ${total})`);
            return responder(res, 204);
        }

        throw new ErrorHttp(405, 'Usa GET, PUT o DELETE.');
    }

    if (pathname === '/api/imagenes') {
        if (req.method !== 'POST') throw new ErrorHttp(405, 'Usa POST.');
        const partes = leerMultipart(await leerCuerpo(req, MAX_IMG), req.headers['content-type']);
        const archivo = partes?.find((parte) => parte.nombre === 'archivo' && parte.archivo !== null);
        if (!archivo) throw new ErrorHttp(400, 'Falta el archivo.', { archivo: 'Adjunta una imagen WebP.' });
        const imagen = await guardarImagen(archivo.archivo, archivo.contenido);
        console.log(`+ imagen ${imagen.ruta}`);
        return responder(res, 201, imagen);
    }

    throw new ErrorHttp(404, 'Ruta de API desconocida.');
}

async function estatico(req, res, pathname) {
    let ruta;
    try {
        ruta = decodeURIComponent(pathname);
    } catch {
        throw new ErrorHttp(400, 'URL inválida.');
    }
    if (ruta.endsWith('/')) ruta += 'index.html';

    const archivo = path.normalize(path.join(ROOT, ruta));
    const relativa = path.relative(ROOT, archivo);
    const partes = relativa.split(path.sep);

    if (relativa.startsWith('..') || path.isAbsolute(relativa)
        || partes.some((segmento) => segmento.startsWith('.')) || partes[0].toLowerCase() === 'backend') {
        throw new ErrorHttp(403, 'Prohibido.');
    }

    let datos;
    try {
        datos = await fs.readFile(archivo);
    } catch {
        throw new ErrorHttp(404, 'No encontrado.');
    }

    res.writeHead(200, {
        'Content-Type': MIME[path.extname(archivo).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': 'no-store',
    });
    res.end(req.method === 'HEAD' ? undefined : datos);
}

const servidor = http.createServer(async (req, res) => {
    try {
        const url = new URL(req.url, 'http://x');
        if (url.pathname.startsWith('/api/')) return await api(req, res, url);
        if (req.method === 'GET' || req.method === 'HEAD') return await estatico(req, res, url.pathname);
        throw new ErrorHttp(405, 'Método no permitido.');
    } catch (error) {
        if (!(error instanceof ErrorHttp)) console.error(error);
        const cuerpo = error instanceof ErrorHttp
            ? { mensaje: error.message, ...(error.errores ? { errores: error.errores } : {}) }
            : { mensaje: 'Error interno del servidor.' };
        responder(res, error.estado || 500, cuerpo);
    }
});

servidor.listen(PORT, '127.0.0.1', () => {
    console.log(`Servidor local: http://localhost:${PORT}/Panel.html`);
    console.log(`Guardando en:   ${JSON_FILE}`);
});
