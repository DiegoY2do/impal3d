import { esLocal, leerJson, solicitar } from './cliente.js';

const RESENAS_POR_PRODUCTO = 3;
const NIVELES = [5, 4, 3, 2, 1];

export async function cargarResenas() {
    try {
        const resenas = esLocal() ? await leerJson('data/resenas.json') : await solicitar('GET', '/resenas?destacadas=true');
        return Array.isArray(resenas) ? resenas.filter((resena) => resena.featured) : [];
    } catch {
        return [];
    }
}

function normalizarDistribucion(distribucion) {
    if (!distribucion || typeof distribucion !== 'object') return null;

    const conteos = Object.fromEntries(NIVELES.map((nivel) => {
        const cantidad = Math.floor(Number(distribucion[nivel]));
        return [nivel, Number.isFinite(cantidad) && cantidad > 0 ? cantidad : 0];
    }));

    return Object.values(conteos).some(Boolean) ? conteos : null;
}

function normalizarResenas(datos, limite) {
    const total = Math.max(0, Math.floor(Number(datos?.total) || 0));
    const reviews = Array.isArray(datos?.reviews) ? datos.reviews.filter((resena) => resena && typeof resena === 'object') : [];

    return {
        average: total ? Math.min(5, Math.max(0, Number(datos.average) || 0)) : 0,
        total,
        distribution: total ? normalizarDistribucion(datos.distribution) : null,
        reviews: reviews.slice(0, limite),
    };
}

export async function cargarResenasProducto(productoId, limite = RESENAS_POR_PRODUCTO) {
    if (esLocal()) {
        const porProducto = await leerJson('data/resenas-productos.json');
        return normalizarResenas(porProducto?.[String(productoId)], limite);
    }

    const ruta = `/productos/${encodeURIComponent(productoId)}/resenas?limit=${limite}`;
    return normalizarResenas(await solicitar('GET', ruta), limite);
}
