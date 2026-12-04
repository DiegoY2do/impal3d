import { ErrorApi, esLocal, leerJson, solicitar } from './cliente.js';

const ARCHIVO_LOCAL = 'data/productos.json';
const SIN_SERVIDOR = 'No hay conexión con el servidor local. Inícialo con "node backend/dev-productos.cjs" y abre http://localhost:4000/Panel.html';
const TIEMPO_IMAGEN_MS = 60000;

const MENSAJES = {
    401: 'Tu sesión terminó. Inicia sesión de nuevo.',
    403: 'No tienes permiso para hacer esto.',
    404: 'Ese producto no existe.',
    413: 'El archivo es demasiado grande.',
    415: 'El archivo no es un WebP válido.',
};

function traducir(error) {
    if (!(error instanceof ErrorApi)) return error;

    if (esLocal() && (error.estado === 0 || error.datos === null)) {
        return new ErrorApi(error.estado, { mensaje: SIN_SERVIDOR });
    }

    const mensaje = error.datos?.mensaje ?? MENSAJES[error.estado] ?? error.message;
    return new ErrorApi(error.estado, { ...error.datos, mensaje });
}

async function enviar(metodo, ruta, cuerpo, opciones) {
    try {
        return await solicitar(metodo, ruta, cuerpo, {}, opciones);
    } catch (error) {
        throw traducir(error);
    }
}

function comoLista(datos) {
    return Array.isArray(datos) ? datos : datos?.productos ?? [];
}

export async function leerProductos() {
    if (!esLocal()) return comoLista(await enviar('GET', '/productos'));

    try {
        return comoLista(await leerJson(ARCHIVO_LOCAL, { cache: 'no-store' }));
    } catch {
        throw new Error('No pude leer data/productos.json.');
    }
}

export const crearProducto = (producto) => enviar('POST', '/productos', producto);

export const actualizarProducto = (id, producto) => enviar('PUT', `/productos/${encodeURIComponent(id)}`, producto);

export const eliminarProducto = (id) => enviar('DELETE', `/productos/${encodeURIComponent(id)}`);

export function subirImagen(blob, nombre) {
    const datos = new FormData();
    datos.append('archivo', blob, nombre);
    return enviar('POST', '/imagenes', datos, { tiempoMaxMs: TIEMPO_IMAGEN_MS });
}
