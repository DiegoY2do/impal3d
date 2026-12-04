const CLAVE_AJUSTES = 'impal3d-api';
const CLAVE_TOKEN = 'impal3d-token';
const COOKIE_CSRF = 'XSRF-TOKEN';
const CABECERA_CSRF = 'X-XSRF-TOKEN';
const METODOS_SEGUROS = new Set(['GET', 'HEAD', 'OPTIONS']);
const AJUSTES_PERMITIDOS = ['modo', 'baseUrl', 'autenticacion', 'tiempoMaxMs'];

const MENSAJE_SIN_CONEXION = 'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.';
const MENSAJE_TIEMPO = 'El servidor tardó demasiado en responder. Inténtalo de nuevo.';
const MENSAJE_NO_JSON = 'El servidor respondió algo que no es JSON. Revisa CONFIG.baseUrl en JS/api/cliente.js.';

export const CONFIG = {
    modo: 'local',
    baseUrl: '/api',
    autenticacion: 'cookie',
    tiempoMaxMs: 15000,
    servicios: {
        newsletter: 'externo',
        contacto: 'externo',
    },
};

export const EN_DESARROLLO = ['localhost', '127.0.0.1'].includes(location.hostname);

if (EN_DESARROLLO) {
    try {
        const ajustes = JSON.parse(localStorage.getItem(CLAVE_AJUSTES));
        if (ajustes && typeof ajustes === 'object') {
            AJUSTES_PERMITIDOS.filter((clave) => clave in ajustes).forEach((clave) => { CONFIG[clave] = ajustes[clave]; });
            if (ajustes.servicios && typeof ajustes.servicios === 'object') Object.assign(CONFIG.servicios, ajustes.servicios);
        }
    } catch {}

    if (CONFIG.modo === 'api') console.info(`[IMPAL3D] Modo api → ${CONFIG.baseUrl} (${CONFIG.autenticacion})`);
}

export class ErrorApi extends Error {
    constructor(estado, datos) {
        super(datos?.mensaje ?? `Error ${estado}`);
        this.estado = estado;
        this.datos = datos;
    }
}

export const esLocal = () => CONFIG.modo !== 'api';

export const usaApi = (servicio) => !esLocal() && CONFIG.servicios[servicio] === 'api';

function mismoOrigen() {
    try {
        return new URL(CONFIG.baseUrl, location.href).origin === location.origin;
    } catch {
        return true;
    }
}

function credenciales() {
    if (CONFIG.autenticacion === 'token') return 'omit';
    return mismoOrigen() ? 'same-origin' : 'include';
}

function leerCookie(nombre) {
    const par = document.cookie.split('; ').find((cookie) => cookie.startsWith(`${nombre}=`));
    return par ? decodeURIComponent(par.slice(nombre.length + 1)) : null;
}

export function leerToken() {
    for (const almacen of [sessionStorage, localStorage]) {
        try {
            const token = almacen.getItem(CLAVE_TOKEN);
            if (token) return token;
        } catch {}
    }
    return null;
}

export function borrarToken() {
    for (const almacen of [sessionStorage, localStorage]) {
        try {
            almacen.removeItem(CLAVE_TOKEN);
        } catch {}
    }
}

export function guardarToken(token, persistente = false) {
    borrarToken();
    if (typeof token !== 'string' || !token) return;
    try {
        (persistente ? localStorage : sessionStorage).setItem(CLAVE_TOKEN, token);
    } catch {}
}

let cebado = null;

function cebarXsrf() {
    if (CONFIG.autenticacion === 'token' || leerCookie(COOKIE_CSRF)) return null;

    const opciones = { headers: { Accept: 'application/json' }, credentials: credenciales() };
    if (CONFIG.tiempoMaxMs > 0 && typeof AbortSignal.timeout === 'function') opciones.signal = AbortSignal.timeout(CONFIG.tiempoMaxMs);

    cebado ??= fetch(`${CONFIG.baseUrl}/auth/sesion`, opciones).catch(() => {});
    return cebado;
}

function cabecerasDeSeguridad(metodo) {
    if (CONFIG.autenticacion === 'token') {
        const token = leerToken();
        return token ? { Authorization: `Bearer ${token}` } : {};
    }
    if (METODOS_SEGUROS.has(metodo)) return {};
    const csrf = leerCookie(COOKIE_CSRF);
    return csrf ? { [CABECERA_CSRF]: csrf } : {};
}

export async function solicitar(metodo, ruta, cuerpo, cabeceras = {}, { tiempoMaxMs = CONFIG.tiempoMaxMs } = {}) {
    const verbo = metodo.toUpperCase();
    if (!METODOS_SEGUROS.has(verbo)) await cebarXsrf();

    const opciones = {
        method: verbo,
        headers: { Accept: 'application/json', ...cabecerasDeSeguridad(verbo), ...cabeceras },
        credentials: credenciales(),
    };

    if (tiempoMaxMs > 0 && typeof AbortSignal.timeout === 'function') opciones.signal = AbortSignal.timeout(tiempoMaxMs);

    if (cuerpo instanceof FormData) {
        opciones.body = cuerpo;
    } else if (cuerpo !== undefined) {
        opciones.headers['Content-Type'] = 'application/json';
        opciones.body = JSON.stringify(cuerpo);
    }

    let respuesta;
    try {
        respuesta = await fetch(`${CONFIG.baseUrl}${ruta}`, opciones);
    } catch (error) {
        throw new ErrorApi(0, { mensaje: error?.name === 'TimeoutError' ? MENSAJE_TIEMPO : MENSAJE_SIN_CONEXION });
    }

    const texto = await respuesta.text().catch(() => '');
    let datos = null;
    let esJson = false;

    if (texto) {
        try {
            datos = JSON.parse(texto);
            esJson = true;
        } catch {}
    }

    if (!respuesta.ok) {
        if (respuesta.status === 401 && CONFIG.autenticacion === 'token') borrarToken();
        throw new ErrorApi(respuesta.status, esJson ? datos : null);
    }

    if (texto && !esJson) throw new ErrorApi(respuesta.status, { mensaje: MENSAJE_NO_JSON });
    return datos;
}

export async function leerJson(ruta, opciones) {
    const respuesta = await fetch(ruta, opciones);
    if (!respuesta.ok) throw new Error(`No se pudo cargar ${ruta}`);
    return respuesta.json();
}