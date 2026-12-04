import { esLocal, leerJson, solicitar } from './cliente.js';

let promesa;

export function cargarTienda() {
    promesa ??= (esLocal() ? leerJson('data/store.json') : solicitar('GET', '/tienda')).catch(() => {
        promesa = undefined;
        return null;
    });
    return promesa;
}
