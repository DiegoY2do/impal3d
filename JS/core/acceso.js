import { obtenerSesion } from '../api/auth.js';
import { esLocal } from '../api/cliente.js';

const PAGINA_LOGIN = 'login.html';
const PAGINA_INICIO = 'index.html';
const EXIGIR_ADMIN_EN_LOCAL = true;
const RUTA_INTERNA = /^[\w-]+\.html(?:[?#][^\s\\]*)?$/;
const RUTA_LOGIN = /^login\.html(?:[?#]|$)/i;

let consulta = null;

export function sesionActual() {
    consulta ??= obtenerSesion().catch((error) => {
        consulta = null;
        throw error;
    });
    return consulta;
}

export const esAdmin = (sesion) => String(sesion?.rol ?? '').toLowerCase() === 'admin';

export function rutaInterna(valor) {
    return typeof valor === 'string' && RUTA_INTERNA.test(valor) && !RUTA_LOGIN.test(valor) ? valor : null;
}

export function paginaActual() {
    const pagina = location.pathname.split('/').pop() || PAGINA_INICIO;
    return `${pagina}${location.search}${location.hash}`;
}

export function urlLogin(volver = paginaActual(), ancla = '') {
    const ruta = rutaInterna(volver);
    return `${PAGINA_LOGIN}${ruta ? `?volver=${encodeURIComponent(ruta)}` : ''}${ancla}`;
}

export function destinoTrasEntrar(porDefecto) {
    return rutaInterna(new URLSearchParams(location.search).get('volver')) ?? porDefecto;
}

export function irALogin(volver) {
    location.replace(urlLogin(volver));
}

export async function comprobarAcceso({ admin = false } = {}) {
    const sinControl = admin && esLocal() && !EXIGIR_ADMIN_EN_LOCAL;

    let sesion;
    try {
        sesion = await sesionActual();
    } catch {
        return { estado: sinControl ? 'permitido' : 'error', sesion: null };
    }

    if (sinControl) return { estado: 'permitido', sesion };
    if (!sesion) return { estado: 'sin-sesion', sesion: null };
    if (admin && !esAdmin(sesion)) return { estado: 'sin-permiso', sesion };
    return { estado: 'permitido', sesion };
}