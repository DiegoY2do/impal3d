const http = require('http');
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const { validarProducto, armarProducto, esWebp, nombreBase } = require('./lib/productos.cjs');
const { leerMultipart } = require('./lib/multipart.cjs');
const { validarCupon, evaluarCupon, cuponesSemilla, normalizarCodigo } = require('./lib/cupones.cjs');

const ROOT = path.resolve(__dirname, '..');

function argumento(nombre, porDefecto) {
    const prefijo = `--${nombre}=`;
    const dado = process.argv.find((valor) => valor.startsWith(prefijo));
    if (dado) return dado.slice(prefijo.length);
    const entorno = process.env[nombre.toUpperCase().replace(/-/g, '_')];
    return entorno === undefined ? porDefecto : entorno;
}

const OPCIONES = {
    puerto: Number(argumento('puerto', 8800)),
    autenticacion: argumento('autenticacion', 'cookie'),
    soloApi: argumento('solo-api', '0') === '1',
    corsOrigen: argumento('cors-origen', ''),
    sinCsrf: argumento('sin-csrf', '0') === '1',
    limiteIntentos: Number(argumento('limite-intentos', 5)),
    pagoTarjeta: argumento('pago-tarjeta', 'redirigir'),
};

const COOKIE_SESION = 'IMPAL3D_SESSION';
const COOKIE_CSRF = 'XSRF-TOKEN';
const CABECERA_CSRF = 'x-xsrf-token';
const MAX_JSON = 1024 * 1024;
const MAX_IMAGEN = 10 * 1024 * 1024;
const VENTANA_INTENTOS_MS = 60 * 1000;
const VIGENCIA_TOKEN_RECUPERACION_MS = 30 * 60 * 1000;
const DURACION_RECORDAR_MS = 7 * 24 * 60 * 60 * 1000;
const DURACION_SESION_MS = 12 * 60 * 60 * 1000;
const ENVIO_ESTANDAR = 99;
const ENVIO_EXPRESS = 189;
const MAX_POR_PRODUCTO = 10;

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

let estado;

async function leerDatos(nombre) {
    return JSON.parse(await fs.readFile(path.join(ROOT, 'data', nombre), 'utf-8'));
}

function hashContrasena(contrasena) {
    const sal = crypto.randomBytes(16);
    return `${sal.toString('hex')}:${crypto.scryptSync(contrasena, sal, 32).toString('hex')}`;
}

function contrasenaCoincide(contrasena, guardado) {
    const [sal, hash] = guardado.split(':');
    const calculado = crypto.scryptSync(contrasena, Buffer.from(sal, 'hex'), 32);
    return crypto.timingSafeEqual(calculado, Buffer.from(hash, 'hex'));
}

function nuevoUsuario({ nombre, apellido = '', correo, telefono = '', contrasena, rol = 'cliente' }) {
    return { nombre, apellido, correo, telefono, rol, hash: hashContrasena(contrasena), direcciones: [], pedidos: [], siguienteDireccion: 1 };
}

async function semilla() {
    const productos = await leerDatos('productos.json');
    const ana = nuevoUsuario({ nombre: 'Ana', apellido: 'López', correo: 'ana@correo.com', telefono: '5512345678', contrasena: 'Secreta123' });
    const admin = nuevoUsuario({ nombre: 'Diego', apellido: 'Segundo', correo: 'admin@impal3d.mx', contrasena: 'Admin12345', rol: 'admin' });

    ana.direcciones.push({ id: 1, nombre: 'Casa', calle: 'Calle 5 de Mayo 20', colonia: 'Centro', codigoPostal: '06000', ciudad: 'Cuauhtémoc', estado: 'Ciudad de México', principal: true });
    ana.siguienteDireccion = 2;
    ana.pedidos.push({
        numero: 'IMP-000900',
        fecha: '2026-10-20T10:00:00-06:00',
        estado: 'enviado',
        articulos: [{ id: 1, nombre: 'Coraline', cantidad: 2, precioUnitario: 25, subtotal: 50, imagen: null }],
        subtotal: 50,
        descuento: 0,
        codigo: null,
        envio: { nombre: 'Envío estándar', costo: 99 },
        total: 149,
        direccion: { nombre: 'Casa', calle: 'Calle 5 de Mayo 20', colonia: 'Centro', codigoPostal: '06000', ciudad: 'Cuauhtémoc', estado: 'Ciudad de México' },
        pago: { metodo: 'transfer', redirectUrl: null, referencia: null, clabe: null, vence: null },
        seguimiento: { paqueteria: 'Estafeta', guia: '0000000000', url: null },
    });

    estado = {
        productos,
        resenasDestacadas: await leerDatos('resenas.json'),
        resenasProducto: await leerDatos('resenas-productos.json'),
        novedades: await leerDatos('novedades.json'),
        tienda: await leerDatos('store.json'),
        cupones: new Map(cuponesSemilla().map((cupon) => [cupon.code, cupon])),
        usuarios: new Map([[ana.correo, ana], [admin.correo, admin]]),
        sesiones: new Map(),
        tokensRecuperacion: new Map(),
        idempotencia: new Map(),
        intentos: new Map(),
        imagenes: new Map(),
        suscriptores: [],
        contactos: [],
        siguientePedido: 1000,
        trafico: estado?.trafico ?? [],
    };
}

function registrar(req, res) {
    const consulta = req.url.indexOf('?');
    const entrada = {
        metodo: req.method,
        ruta: consulta < 0 ? req.url : req.url.slice(0, consulta),
        consulta: consulta < 0 ? '' : req.url.slice(consulta),
        cabeceras: {
            xsrf: Boolean(req.headers[CABECERA_CSRF]),
            autorizacion: Boolean(req.headers.authorization),
            idempotencia: req.headers['idempotency-key'] ?? null,
            cookie: Boolean(req.headers.cookie),
            origen: req.headers.origin ?? null,
            preflight: req.method === 'OPTIONS' ? (req.headers['access-control-request-headers'] ?? '') : null,
            preflightMetodo: req.method === 'OPTIONS' ? (req.headers['access-control-request-method'] ?? '') : null,
        },
        peticion: null,
        estado: null,
        respuesta: null,
    };
    req.entrada = entrada;
    res.entrada = entrada;
    res.on('finish', () => {
        estado.trafico.push(entrada);
        if (estado.trafico.length > 2000) estado.trafico.shift();
    });
}

function responder(res, codigo, datos, cabeceras = {}) {
    if (res.entrada) {
        res.entrada.estado = codigo;
        res.entrada.respuesta = datos === undefined ? null : datos;
    }
    if (datos === undefined) {
        res.writeHead(codigo, cabeceras);
        res.end();
        return;
    }
    res.writeHead(codigo, { 'Content-Type': 'application/json; charset=utf-8', ...cabeceras });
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

async function leerJson(req) {
    const crudo = await leerCuerpo(req, MAX_JSON);
    if (!crudo.length) return {};
    let cuerpo;
    try {
        cuerpo = JSON.parse(crudo.toString('utf-8'));
    } catch {
        throw new ErrorHttp(400, 'JSON inválido.');
    }
    if (req.entrada) req.entrada.peticion = cuerpo;
    return cuerpo;
}

function cookiesDe(req) {
    const cookies = {};
    for (const par of (req.headers.cookie || '').split(';')) {
        const indice = par.indexOf('=');
        if (indice > 0) cookies[par.slice(0, indice).trim()] = decodeURIComponent(par.slice(indice + 1).trim());
    }
    return cookies;
}

function sesionDe(req) {
    const autorizacion = req.headers.authorization || '';
    const id = OPCIONES.autenticacion === 'token'
        ? (autorizacion.startsWith('Bearer ') ? autorizacion.slice(7).trim() : null)
        : cookiesDe(req)[COOKIE_SESION];

    const sesion = id ? estado.sesiones.get(id) : null;
    if (!sesion) return null;
    if (sesion.expira < Date.now()) {
        estado.sesiones.delete(id);
        return null;
    }

    const usuario = estado.usuarios.get(sesion.correo);
    return usuario ? { id, usuario } : null;
}

function exigirSesion(req) {
    const sesion = sesionDe(req);
    if (!sesion) throw new ErrorHttp(401, 'Inicia sesión para continuar.');
    return sesion;
}

function exigirAdmin(req) {
    const sesion = exigirSesion(req);
    if (sesion.usuario.rol !== 'admin') throw new ErrorHttp(403, 'No tienes permiso para hacer esto.');
    return sesion;
}

function limitar(clave, maximo) {
    const ahora = Date.now();
    const recientes = (estado.intentos.get(clave) || []).filter((momento) => ahora - momento < VENTANA_INTENTOS_MS);
    estado.intentos.set(clave, recientes);
    return recientes.length >= maximo;
}

function registrarIntento(clave) {
    estado.intentos.set(clave, [...(estado.intentos.get(clave) || []), Date.now()]);
}

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const texto = (valor) => typeof valor === 'string' && valor.trim() !== '';
const contrasenaValida = (valor) => typeof valor === 'string' && valor.length >= 8 && /[A-Z]/.test(valor) && /\d/.test(valor);

function exigirValido(errores) {
    if (Object.keys(errores).length) throw new ErrorHttp(400, 'Revisa los datos.', errores);
}

function partirNombre(completo) {
    const [nombre = '', ...resto] = completo.trim().split(/\s+/);
    return { nombre, apellido: resto.join(' ') };
}

function sesionPublica(usuario, extra = {}) {
    return { nombre: `${usuario.nombre} ${usuario.apellido}`.trim(), correo: usuario.correo, rol: usuario.rol, ...extra };
}

function crearSesion(res, usuario, recordarme) {
    const id = crypto.randomBytes(24).toString('hex');
    estado.sesiones.set(id, { correo: usuario.correo, expira: Date.now() + (recordarme ? DURACION_RECORDAR_MS : DURACION_SESION_MS) });

    if (OPCIONES.autenticacion === 'token') return { token: id, cabeceras: {} };

    const duracion = recordarme ? `; Max-Age=${DURACION_RECORDAR_MS / 1000}` : '';
    return { token: null, cabeceras: { 'Set-Cookie': `${COOKIE_SESION}=${id}; Path=/; HttpOnly; SameSite=Lax${duracion}` } };
}

function vigente(producto) {
    if (!producto.offerEndsAt || Date.parse(producto.offerEndsAt) > Date.now()) return producto;
    const { discount, offerEndsAt, ...resto } = producto;
    return { ...resto, collections: resto.collections.filter((coleccion) => coleccion !== 'ofertas') };
}

function precioFinal(producto) {
    return producto.discount > 0 ? Math.round(producto.price * (100 - producto.discount) / 100) : producto.price;
}

function cotizar({ items, codigo, envio }) {
    exigirValido(Array.isArray(items) && items.length ? {} : { items: 'Tu carrito está vacío.' });

    const lineas = [];
    for (const item of items) {
        const id = Number(item?.id);
        const cantidad = Math.floor(Number(item?.cantidad));
        if (!Number.isFinite(id) || !(cantidad >= 1)) continue;
        const original = estado.productos.find((candidato) => candidato.id === id);
        const producto = original && vigente(original);
        if (!producto || producto.soldOut) continue;
        const unidades = Math.min(cantidad, MAX_POR_PRODUCTO);
        const unitario = precioFinal(producto);
        lineas.push({
            id,
            nombre: producto.name,
            detalle: [producto.category, producto.size].filter(Boolean).join(' · '),
            imagen: producto.images[0] ?? '',
            cantidad: unidades,
            precioUnitario: unitario,
            subtotal: unitario * unidades,
        });
    }

    const subtotal = lineas.reduce((suma, linea) => suma + linea.subtotal, 0);
    const clave = typeof codigo === 'string' ? normalizarCodigo(codigo) : '';
    const evaluacion = clave ? evaluarCupon(estado.cupones.get(clave), subtotal) : null;
    const aplicado = evaluacion?.ok ? evaluacion : null;
    const descuento = aplicado?.descuento ?? 0;
    const gratisDesde = Number(estado.tienda.freeShippingFrom);
    const hayUmbral = Number.isFinite(gratisDesde) && gratisDesde > 0;
    const gratis = hayUmbral && subtotal >= gratisDesde;

    const opcionesEnvio = [
        { id: 'standard', nombre: 'Envío estándar', costo: gratis ? 0 : ENVIO_ESTANDAR },
        { id: 'express', nombre: 'Envío express', costo: ENVIO_EXPRESS },
    ];
    const elegido = opcionesEnvio.find((opcion) => opcion.id === envio) ?? opcionesEnvio[0];

    return {
        lineas,
        subtotal,
        codigo: aplicado?.codigo ?? null,
        codigoError: evaluacion && !evaluacion.ok ? evaluacion.mensaje : null,
        porcentaje: aplicado?.porcentaje ?? 0,
        montoFijo: aplicado?.montoFijo ?? 0,
        descuento,
        opcionesEnvio,
        envio: elegido,
        faltanteEnvioGratis: hayUmbral ? Math.max(0, gratisDesde - subtotal) : 0,
        metodosPago: [
            { id: 'card', nombre: 'Tarjeta bancaria', detalle: 'Crédito o débito' },
            { id: 'transfer', nombre: 'Transferencia SPEI', detalle: 'Transferencia bancaria' },
            { id: 'oxxo', nombre: 'Pago en OXXO', detalle: 'Pago en efectivo' },
        ],
        total: subtotal - descuento + elegido.costo,
    };
}

function digitos(cantidad) {
    return Array.from({ length: cantidad }, () => crypto.randomInt(0, 10)).join('');
}

function validarPedido(cuerpo) {
    const errores = {};
    const cliente = cuerpo?.cliente ?? {};
    const direccion = cuerpo?.direccion ?? {};

    if (!CORREO.test(cliente.email ?? '')) errores['cliente.email'] = 'Escribe un correo válido.';
    if (!/^\d{10}$/.test(cliente.telefono ?? '')) errores['cliente.telefono'] = 'Escribe un teléfono de 10 dígitos.';
    if (!texto(cliente.nombre)) errores['cliente.nombre'] = 'Escribe tu nombre.';
    if (!texto(cliente.apellidos)) errores['cliente.apellidos'] = 'Escribe tus apellidos.';
    if (!texto(direccion.calle)) errores['direccion.calle'] = 'Escribe la calle y el número.';
    if (!texto(direccion.colonia)) errores['direccion.colonia'] = 'Escribe la colonia.';
    if (!/^\d{5}$/.test(direccion.codigoPostal ?? '')) errores['direccion.codigoPostal'] = 'Escribe un código postal de 5 dígitos.';
    if (!texto(direccion.ciudad)) errores['direccion.ciudad'] = 'Escribe la ciudad.';
    if (!texto(direccion.estado)) errores['direccion.estado'] = 'Elige un estado.';
    if (cuerpo?.aceptaTerminos !== true) errores.aceptaTerminos = 'Debes aceptar los términos.';
    exigirValido(errores);
}

function crearPedido(usuario, cuerpo, origen) {
    validarPedido(cuerpo);
    const cotizacion = cotizar({ items: cuerpo.items, codigo: cuerpo.codigo, envio: cuerpo.envio });
    const pedidos = Array.isArray(cuerpo.items) ? cuerpo.items.length : 0;
    const pedidasValidas = cotizacion.lineas.length;
    if (!pedidasValidas || pedidasValidas !== pedidos) {
        throw new ErrorHttp(409, 'Algunos productos ya no están disponibles. Revisa tu pedido.');
    }
    if (typeof cuerpo.codigo === 'string' && cuerpo.codigo.trim() && !cotizacion.codigo) {
        throw new ErrorHttp(409, cotizacion.codigoError);
    }

    const metodo = ['card', 'transfer', 'oxxo'].includes(cuerpo.pago) ? cuerpo.pago : 'card';
    estado.siguientePedido += 1;
    const numero = `IMP-${String(estado.siguientePedido).padStart(6, '0')}`;
    const vence = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });

    const pago = {
        metodo,
        redirectUrl: metodo === 'card' && OPCIONES.pagoTarjeta === 'redirigir' ? `${origen}/checkout.html?pedido=${numero}&estado=ok` : null,
        referencia: metodo === 'oxxo' ? digitos(14) : metodo === 'transfer' ? digitos(7) : null,
        clabe: metodo === 'transfer' ? `000${digitos(15)}` : null,
        vence: metodo === 'card' ? null : vence,
    };

    const pedido = {
        numero,
        fecha: new Date().toISOString(),
        estado: 'pendiente_pago',
        articulos: cotizacion.lineas.map(({ id, nombre, cantidad, precioUnitario, subtotal, imagen }) => ({ id, nombre, cantidad, precioUnitario, subtotal, imagen: imagen || null })),
        subtotal: cotizacion.subtotal,
        descuento: cotizacion.descuento,
        codigo: cotizacion.codigo,
        envio: { nombre: cotizacion.envio.nombre, costo: cotizacion.envio.costo },
        total: cotizacion.total,
        direccion: {
            nombre: null,
            calle: cuerpo.direccion.calle.trim(),
            colonia: cuerpo.direccion.colonia.trim(),
            codigoPostal: cuerpo.direccion.codigoPostal,
            ciudad: cuerpo.direccion.ciudad.trim(),
            estado: cuerpo.direccion.estado.trim(),
        },
        pago,
        seguimiento: null,
    };

    if (cotizacion.codigo) estado.cupones.get(cotizacion.codigo).uses += 1;

    usuario.pedidos.unshift(pedido);
    return { numero, total: pedido.total, estado: pedido.estado, pago };
}

function validarDireccion(cuerpo) {
    const errores = {};
    if (!texto(cuerpo?.calle)) errores.calle = 'Escribe la calle y el número.';
    if (!texto(cuerpo?.colonia)) errores.colonia = 'Escribe la colonia.';
    if (!/^\d{5}$/.test(cuerpo?.codigoPostal ?? '')) errores.codigoPostal = 'Escribe un código postal de 5 dígitos.';
    if (!texto(cuerpo?.ciudad)) errores.ciudad = 'Escribe la ciudad.';
    if (!texto(cuerpo?.estado)) errores.estado = 'Elige un estado.';
    exigirValido(errores);
}

function normalizarPrincipal(usuario, preferida = null) {
    if (preferida) usuario.direcciones.forEach((direccion) => { direccion.principal = direccion.id === preferida.id; });
    if (usuario.direcciones.length && !usuario.direcciones.some((direccion) => direccion.principal)) usuario.direcciones[0].principal = true;
}

function aDireccion(cuerpo) {
    return {
        nombre: texto(cuerpo.nombre) ? cuerpo.nombre.trim() : null,
        calle: cuerpo.calle.trim(),
        colonia: cuerpo.colonia.trim(),
        codigoPostal: cuerpo.codigoPostal,
        ciudad: cuerpo.ciudad.trim(),
        estado: cuerpo.estado.trim(),
        principal: cuerpo.principal === true,
    };
}

function usuarioPublico(usuario) {
    return { nombre: usuario.nombre, apellido: usuario.apellido, correo: usuario.correo, telefono: usuario.telefono };
}

function resumenPedido({ numero, fecha, estado: estadoPedido, total }) {
    return { numero, fecha, estado: estadoPedido, total };
}

async function guardarImagen(req, origen) {
    const partes = leerMultipart(await leerCuerpo(req, MAX_IMAGEN), req.headers['content-type']);
    const archivo = partes?.find((parte) => parte.nombre === 'archivo' && parte.archivo !== null);
    if (!archivo) throw new ErrorHttp(400, 'Falta el archivo.', { archivo: 'Adjunta una imagen WebP.' });
    if (!esWebp(archivo.contenido)) throw new ErrorHttp(415, 'El archivo no es un WebP válido.');

    let nombre = `${nombreBase(archivo.archivo)}.webp`;
    for (let indice = 1; estado.imagenes.has(nombre); indice++) nombre = `${nombreBase(archivo.archivo)}-${indice}.webp`;
    estado.imagenes.set(nombre, archivo.contenido);
    return { ruta: `${origen}/uploads/${encodeURIComponent(nombre)}` };
}

async function api(req, res, url) {
    const { pathname } = url;
    const metodo = req.method;
    const origen = `http://${req.headers.host}`;
    const ip = req.socket.remoteAddress;
    let m;

    const permitir = (...metodos) => {
        if (!metodos.includes(metodo)) throw new ErrorHttp(405, `Usa ${metodos.join(' o ')}.`);
    };

    if (pathname === '/api/productos') {
        permitir('GET', 'POST');
        if (metodo === 'GET') return responder(res, 200, estado.productos.map(vigente));
        exigirAdmin(req);
        const { errores, valor } = validarProducto(await leerJson(req));
        if (errores) throw new ErrorHttp(400, 'Revisa los datos del producto.', errores);
        const id = estado.productos.reduce((mayor, producto) => Math.max(mayor, producto.id), 0) + 1;
        const producto = armarProducto(valor, id);
        estado.productos.push(producto);
        return responder(res, 201, vigente(producto));
    }

    if ((m = pathname.match(/^\/api\/productos\/(\d+)$/))) {
        permitir('GET', 'PUT', 'DELETE');
        const id = Number(m[1]);
        const indice = estado.productos.findIndex((producto) => producto.id === id);

        if (metodo === 'GET') {
            if (indice < 0) throw new ErrorHttp(404, 'Ese producto no existe.');
            return responder(res, 200, vigente(estado.productos[indice]));
        }

        exigirAdmin(req);
        if (indice < 0) throw new ErrorHttp(404, 'Ese producto no existe.');

        if (metodo === 'DELETE') {
            estado.productos.splice(indice, 1);
            return responder(res, 204);
        }

        const { errores, valor } = validarProducto(await leerJson(req));
        if (errores) throw new ErrorHttp(400, 'Revisa los datos del producto.', errores);
        estado.productos[indice] = armarProducto(valor, id, estado.productos[indice]);
        return responder(res, 200, vigente(estado.productos[indice]));
    }

    if ((m = pathname.match(/^\/api\/productos\/(\d+)\/resenas$/))) {
        permitir('GET');
        const id = Number(m[1]);
        if (!estado.productos.some((producto) => producto.id === id)) throw new ErrorHttp(404, 'Ese producto no existe.');
        const limite = Math.min(50, Math.max(1, Math.floor(Number(url.searchParams.get('limit'))) || 3));
        const datos = estado.resenasProducto[String(id)] ?? { average: 0, total: 0, distribution: null, reviews: [] };
        return responder(res, 200, { ...datos, reviews: datos.reviews.slice(0, limite) });
    }

    if (pathname === '/api/resenas') {
        permitir('GET');
        return responder(res, 200, estado.resenasDestacadas.filter((resena) => resena.featured));
    }

    if (pathname === '/api/novedades') {
        permitir('GET');
        return responder(res, 200, estado.novedades);
    }

    if (pathname === '/api/tienda') {
        permitir('GET');
        return responder(res, 200, estado.tienda);
    }

    if (pathname === '/api/cupones') {
        permitir('GET', 'POST');
        exigirAdmin(req);
        if (metodo === 'GET') return responder(res, 200, [...estado.cupones.values()]);
        const { errores, valor } = validarCupon(await leerJson(req));
        if (errores) throw new ErrorHttp(400, 'Revisa los datos del cupón.', errores);
        if (estado.cupones.has(valor.code)) throw new ErrorHttp(400, 'Revisa los datos del cupón.', { code: 'Ya existe un cupón con ese código.' });
        const cupon = { ...valor, uses: 0 };
        estado.cupones = new Map([[cupon.code, cupon], ...estado.cupones]);
        return responder(res, 201, cupon);
    }

    if ((m = pathname.match(/^\/api\/cupones\/([^/]+)$/))) {
        permitir('PUT', 'DELETE');
        exigirAdmin(req);
        let clave;
        try {
            clave = normalizarCodigo(decodeURIComponent(m[1]));
        } catch {
            throw new ErrorHttp(404, 'Ese cupón no existe.');
        }
        const existente = estado.cupones.get(clave);
        if (!existente) throw new ErrorHttp(404, 'Ese cupón no existe.');

        if (metodo === 'DELETE') {
            estado.cupones.delete(clave);
            return responder(res, 204);
        }

        const { errores, valor } = validarCupon({ ...(await leerJson(req)), code: clave }, { usos: existente.uses });
        if (errores) throw new ErrorHttp(400, 'Revisa los datos del cupón.', errores);
        const guardado = { ...valor, uses: existente.uses };
        estado.cupones.set(clave, guardado);
        return responder(res, 200, guardado);
    }

    if (pathname === '/api/imagenes') {
        permitir('POST');
        exigirAdmin(req);
        return responder(res, 201, await guardarImagen(req, origen));
    }

    if (pathname === '/api/checkout/cotizacion') {
        permitir('POST');
        return responder(res, 200, cotizar(await leerJson(req)));
    }

    if (pathname === '/api/pedidos') {
        permitir('POST');
        const { usuario } = exigirSesion(req);
        const clave = req.headers['idempotency-key'];
        if (!clave) throw new ErrorHttp(400, 'Falta la cabecera Idempotency-Key.');
        const guardado = estado.idempotencia.get(`${usuario.correo}:${clave}`);
        if (guardado) return responder(res, 201, guardado);
        const pedido = crearPedido(usuario, await leerJson(req), origen);
        estado.idempotencia.set(`${usuario.correo}:${clave}`, pedido);
        return responder(res, 201, pedido);
    }

    if (pathname === '/api/cuenta/usuario') {
        permitir('GET', 'PUT');
        const { usuario } = exigirSesion(req);
        if (metodo === 'GET') return responder(res, 200, usuarioPublico(usuario));
        const cuerpo = await leerJson(req);
        const errores = {};
        if (!texto(cuerpo.nombre)) errores.nombre = 'Escribe tu nombre.';
        if (!texto(cuerpo.apellido)) errores.apellido = 'Escribe tus apellidos.';
        if (!CORREO.test(cuerpo.correo ?? '')) errores.correo = 'Escribe un correo válido.';
        if (texto(cuerpo.telefono) && !/^\d{10}$/.test(cuerpo.telefono)) errores.telefono = 'Escribe un teléfono de 10 dígitos.';
        exigirValido(errores);
        Object.assign(usuario, { nombre: cuerpo.nombre.trim(), apellido: cuerpo.apellido.trim(), telefono: texto(cuerpo.telefono) ? cuerpo.telefono : '' });
        return responder(res, 200, usuarioPublico(usuario));
    }

    if (pathname === '/api/cuenta/pedidos') {
        permitir('GET');
        return responder(res, 200, exigirSesion(req).usuario.pedidos.map(resumenPedido));
    }

    if ((m = pathname.match(/^\/api\/cuenta\/pedidos\/([^/]+)$/))) {
        permitir('GET');
        const pedido = exigirSesion(req).usuario.pedidos.find((candidato) => candidato.numero === decodeURIComponent(m[1]));
        if (!pedido) throw new ErrorHttp(404, 'No encontramos ese pedido.');
        return responder(res, 200, pedido);
    }

    if (pathname === '/api/cuenta/direcciones') {
        permitir('GET', 'POST');
        const { usuario } = exigirSesion(req);
        if (metodo === 'GET') return responder(res, 200, usuario.direcciones);
        const cuerpo = await leerJson(req);
        validarDireccion(cuerpo);
        const direccion = { id: usuario.siguienteDireccion++, ...aDireccion(cuerpo) };
        usuario.direcciones.push(direccion);
        normalizarPrincipal(usuario, direccion.principal || usuario.direcciones.length === 1 ? direccion : null);
        return responder(res, 201, direccion);
    }

    if ((m = pathname.match(/^\/api\/cuenta\/direcciones\/(\d+)$/))) {
        permitir('PUT', 'DELETE');
        const { usuario } = exigirSesion(req);
        const id = Number(m[1]);
        const direccion = usuario.direcciones.find((candidata) => candidata.id === id);
        if (!direccion) throw new ErrorHttp(404, 'No encontramos esa dirección.');

        if (metodo === 'DELETE') {
            usuario.direcciones = usuario.direcciones.filter((candidata) => candidata.id !== id);
            normalizarPrincipal(usuario);
            return responder(res, 204);
        }

        const cuerpo = await leerJson(req);
        validarDireccion(cuerpo);
        Object.assign(direccion, aDireccion(cuerpo));
        normalizarPrincipal(usuario, direccion.principal ? direccion : null);
        return responder(res, 200, direccion);
    }

    if (pathname === '/api/auth/registro') {
        permitir('POST');
        if (limitar(`registro:${ip}`, OPCIONES.limiteIntentos * 4)) throw new ErrorHttp(429, 'Demasiados intentos. Inténtalo de nuevo en unos minutos.');
        registrarIntento(`registro:${ip}`);
        const cuerpo = await leerJson(req);
        const errores = {};
        if (!texto(cuerpo.nombre)) errores.nombre = 'Escribe tu nombre completo.';
        if (!CORREO.test(cuerpo.correo ?? '')) errores.correo = 'Escribe un correo electrónico válido.';
        if (!/^\d{10}$/.test(cuerpo.telefono ?? '')) errores.telefono = 'Escribe un teléfono de 10 dígitos.';
        if (!contrasenaValida(cuerpo.contrasena)) errores.contrasena = 'La contraseña debe tener 8 caracteres, una mayúscula y un número.';
        exigirValido(errores);

        const correo = cuerpo.correo.trim().toLowerCase();
        if (estado.usuarios.has(correo)) throw new ErrorHttp(409, 'Este correo ya está registrado.');
        const { nombre, apellido } = partirNombre(cuerpo.nombre);
        estado.usuarios.set(correo, nuevoUsuario({ nombre, apellido, correo, telefono: cuerpo.telefono, contrasena: cuerpo.contrasena }));
        return responder(res, 201, { nombre: cuerpo.nombre.trim(), correo });
    }

    if (pathname === '/api/auth/iniciar-sesion') {
        permitir('POST');
        const cuerpo = await leerJson(req);
        const correo = String(cuerpo.correo ?? '').trim().toLowerCase();
        exigirValido({
            ...(CORREO.test(correo) ? {} : { correo: 'Escribe un correo electrónico válido.' }),
            ...(texto(cuerpo.contrasena) ? {} : { contrasena: 'Escribe tu contraseña.' }),
        });

        if (limitar(`login:${correo}`, OPCIONES.limiteIntentos)) throw new ErrorHttp(429, 'Demasiados intentos. Inténtalo de nuevo en unos minutos.');

        const usuario = estado.usuarios.get(correo);
        if (!usuario || !contrasenaCoincide(cuerpo.contrasena, usuario.hash)) {
            registrarIntento(`login:${correo}`);
            throw new ErrorHttp(401, 'Correo o contraseña inválidos.');
        }

        estado.intentos.delete(`login:${correo}`);
        const { token, cabeceras } = crearSesion(res, usuario, cuerpo.recordarme === true);
        return responder(res, 200, sesionPublica(usuario, token ? { token } : {}), cabeceras);
    }

    if (pathname === '/api/auth/recuperar') {
        permitir('POST');
        if (limitar(`recuperar:${ip}`, OPCIONES.limiteIntentos * 2)) throw new ErrorHttp(429, 'Demasiados intentos. Inténtalo de nuevo en unos minutos.');
        registrarIntento(`recuperar:${ip}`);
        const cuerpo = await leerJson(req);
        const correo = String(cuerpo.correo ?? '').trim().toLowerCase();
        exigirValido(CORREO.test(correo) ? {} : { correo: 'Escribe un correo electrónico válido.' });

        if (estado.usuarios.has(correo)) {
            const token = crypto.randomBytes(24).toString('base64url');
            estado.tokensRecuperacion.set(token, { correo, expira: Date.now() + VIGENCIA_TOKEN_RECUPERACION_MS, usado: false });
            console.log(`[correo] restablecer.html?token=${token}  (${correo})`);
        }
        return responder(res, 202);
    }

    if (pathname === '/api/auth/restablecer') {
        permitir('POST');
        if (limitar(`restablecer:${ip}`, OPCIONES.limiteIntentos * 2)) throw new ErrorHttp(429, 'Demasiados intentos. Inténtalo de nuevo en unos minutos.');
        registrarIntento(`restablecer:${ip}`);
        const cuerpo = await leerJson(req);
        const registro = estado.tokensRecuperacion.get(String(cuerpo.token ?? ''));

        if (!registro || registro.usado || registro.expira < Date.now()) {
            throw new ErrorHttp(400, 'El enlace ya no es válido.', { token: 'El enlace ya no es válido.' });
        }
        if (!contrasenaValida(cuerpo.contrasena)) {
            throw new ErrorHttp(400, 'Revisa los datos.', { contrasena: 'La contraseña debe tener 8 caracteres, una mayúscula y un número.' });
        }

        const usuario = estado.usuarios.get(registro.correo);
        usuario.hash = hashContrasena(cuerpo.contrasena);
        registro.usado = true;
        for (const [id, sesion] of estado.sesiones) if (sesion.correo === usuario.correo) estado.sesiones.delete(id);
        return responder(res, 204);
    }

    if (pathname === '/api/auth/cerrar-sesion') {
        permitir('POST');
        const { id } = exigirSesion(req);
        estado.sesiones.delete(id);
        const cabeceras = OPCIONES.autenticacion === 'token' ? {} : { 'Set-Cookie': `${COOKIE_SESION}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0` };
        return responder(res, 204, undefined, cabeceras);
    }

    if (pathname === '/api/auth/sesion') {
        permitir('GET');
        return responder(res, 200, sesionPublica(exigirSesion(req).usuario));
    }

    if (pathname === '/api/subscribe') {
        permitir('POST');
        if (limitar(`subscribe:${ip}`, OPCIONES.limiteIntentos * 4)) throw new ErrorHttp(429, 'Demasiados intentos. Inténtalo de nuevo en unos minutos.');
        registrarIntento(`subscribe:${ip}`);
        const cuerpo = await leerJson(req);
        const correo = String(cuerpo.email ?? '').trim();
        exigirValido(CORREO.test(correo) ? {} : { email: 'Correo inválido.' });
        estado.suscriptores.push(correo);
        return responder(res, 200, { ok: true });
    }

    if (pathname === '/api/contacto') {
        permitir('POST');
        if (limitar(`contacto:${ip}`, OPCIONES.limiteIntentos * 4)) throw new ErrorHttp(429, 'Demasiados intentos. Inténtalo de nuevo en unos minutos.');
        registrarIntento(`contacto:${ip}`);
        const cuerpo = await leerJson(req);
        const errores = {};
        if (!texto(cuerpo.nombre)) errores.nombre = 'Escribe tu nombre.';
        if (!CORREO.test(cuerpo.correo ?? '')) errores.correo = 'Escribe un correo válido.';
        if (!/^\d{10}$/.test(cuerpo.telefono ?? '')) errores.telefono = 'Escribe un teléfono de 10 dígitos.';
        if (!['cotizacion', 'pedido', 'informacion'].includes(cuerpo.asunto)) errores.asunto = 'Selecciona un asunto.';
        if (!texto(cuerpo.mensaje) || cuerpo.mensaje.trim().length < 10) errores.mensaje = 'Escribe un mensaje de al menos 10 caracteres.';
        if (cuerpo.aceptaPrivacidad !== true) errores.aceptaPrivacidad = 'Acepta el aviso de privacidad.';
        exigirValido(errores);
        estado.contactos.push({ ...cuerpo, recibido: new Date().toISOString() });
        return responder(res, 204);
    }

    throw new ErrorHttp(404, 'Ruta de API desconocida.');
}

async function depuracion(req, res, url) {
    if (url.pathname === '/__mock/estado') {
        return responder(res, 200, {
            productos: estado.productos.length,
            cupones: [...estado.cupones.keys()],
            usuarios: [...estado.usuarios.keys()],
            pedidos: [...estado.usuarios.values()].flatMap((usuario) => usuario.pedidos.map((pedido) => pedido.numero)),
            suscriptores: estado.suscriptores,
            contactos: estado.contactos,
            sesiones: estado.sesiones.size,
            imagenes: [...estado.imagenes.keys()],
            opciones: OPCIONES,
        });
    }

    if (url.pathname === '/__mock/token-recuperacion') {
        const correo = String(url.searchParams.get('correo') ?? '').toLowerCase();
        const token = [...estado.tokensRecuperacion].reverse().find(([, registro]) => registro.correo === correo && !registro.usado)?.[0];
        return token ? responder(res, 200, { token }) : responder(res, 404, { mensaje: 'Sin token.' });
    }

    if (url.pathname === '/__mock/caducar-token') {
        const token = url.searchParams.get('token');
        if (estado.tokensRecuperacion.has(token)) estado.tokensRecuperacion.get(token).expira = 0;
        return responder(res, 204);
    }

    if (url.pathname === '/__mock/trafico') {
        if (req.method === 'DELETE') {
            estado.trafico = [];
            return responder(res, 204);
        }
        return responder(res, 200, estado.trafico);
    }

    if (url.pathname === '/__mock/reiniciar' && req.method === 'POST') {
        await semilla();
        return responder(res, 204);
    }

    throw new ErrorHttp(404, 'No existe.');
}

async function estatico(req, res, pathname) {
    let ruta;
    try {
        ruta = decodeURIComponent(pathname);
    } catch {
        throw new ErrorHttp(400, 'URL inválida.');
    }

    if (ruta.startsWith('/uploads/')) {
        const imagen = estado.imagenes.get(ruta.slice('/uploads/'.length));
        if (!imagen) throw new ErrorHttp(404, 'No encontrado.');
        res.writeHead(200, { 'Content-Type': 'image/webp', 'Cache-Control': 'no-store' });
        res.end(imagen);
        return;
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

function aplicarCors(req, res) {
    const origen = req.headers.origin;
    if (!OPCIONES.corsOrigen || !origen) return false;

    if (origen === OPCIONES.corsOrigen) {
        res.setHeader('Access-Control-Allow-Origin', origen);
        res.setHeader('Vary', 'Origin');
        if (OPCIONES.autenticacion !== 'token') res.setHeader('Access-Control-Allow-Credentials', 'true');
    }

    if (req.method === 'OPTIONS') {
        responder(res, origen === OPCIONES.corsOrigen ? 204 : 403, undefined, {
            'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization, Idempotency-Key, X-XSRF-TOKEN',
            'Access-Control-Max-Age': '600',
        });
        return true;
    }
    return false;
}

function exigirCsrf(req, res) {
    if (OPCIONES.autenticacion === 'token' || OPCIONES.sinCsrf) return;

    const cookies = cookiesDe(req);
    let token = cookies[COOKIE_CSRF];

    if (!token) {
        token = crypto.randomBytes(18).toString('hex');
        res.setHeader('Set-Cookie', `${COOKIE_CSRF}=${token}; Path=/; SameSite=Lax`);
    }

    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return;
    if (!cookies[COOKIE_CSRF] || req.headers[CABECERA_CSRF] !== cookies[COOKIE_CSRF]) {
        throw new ErrorHttp(403, 'Token CSRF inválido o ausente.');
    }
}

const servidor = http.createServer(async (req, res) => {
    try {
        if (req.url.startsWith('/api/')) registrar(req, res);
        if (aplicarCors(req, res)) return;
        const url = new URL(req.url, 'http://x');

        if (url.pathname.startsWith('/__mock/')) return await depuracion(req, res, url);

        if (url.pathname.startsWith('/api/')) {
            exigirCsrf(req, res);
            return await api(req, res, url);
        }

        if (OPCIONES.soloApi && !url.pathname.startsWith('/uploads/')) throw new ErrorHttp(404, 'Este servidor solo atiende /api.');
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

semilla().then(() => {
    servidor.listen(OPCIONES.puerto, '127.0.0.1', () => {
        console.log(`API simulada: http://localhost:${OPCIONES.puerto}/api  (${OPCIONES.autenticacion}${OPCIONES.soloApi ? ', solo API' : ''}${OPCIONES.corsOrigen ? `, CORS ${OPCIONES.corsOrigen}` : ''})`);
        console.log('Cuentas: ana@correo.com / Secreta123 (cliente) · admin@impal3d.mx / Admin12345 (admin)');
    });
});