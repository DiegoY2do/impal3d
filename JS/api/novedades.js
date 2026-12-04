import { esLocal, leerJson, solicitar } from './cliente.js';

export async function cargarNovedades() {
    try {
        const articulos = esLocal() ? await leerJson('data/novedades.json') : await solicitar('GET', '/novedades');
        return Array.isArray(articulos) ? articulos : [];
    } catch {
        return [];
    }
}
