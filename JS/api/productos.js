import { esLocal, leerJson, solicitar } from './cliente.js';

export const RUTA_PRODUCTOS = 'data/productos.json';

let promesa;

export function cargarProductos() {
    promesa ??= (esLocal() ? leerJson(RUTA_PRODUCTOS) : solicitar('GET', '/productos'))
        .then((datos) => (Array.isArray(datos) ? datos : datos.productos ?? []))
        .catch((error) => {
            promesa = undefined;
            throw error;
        });
    return promesa;
}

export async function obtenerProducto(id) {
    if (!esLocal()) {
        try {
            return await solicitar('GET', `/productos/${encodeURIComponent(id)}`);
        } catch (error) {
            if (error.estado === 404) return null;
            throw error;
        }
    }

    const productos = await cargarProductos();
    return productos.find((producto) => String(producto.id) === String(id)) ?? null;
}
