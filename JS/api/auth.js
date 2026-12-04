import { CONFIG, ErrorApi, borrarToken, esLocal, guardarToken, leerToken, solicitar } from './cliente.js';
import { DEMO_ACTIVA, USUARIOS_DEMO } from './demo.js';

const CLAVE_USUARIOS = 'impal3d_usuarios';
const CLAVE_SESION = 'impal3d_sesion';

function leerUsuarios() {
    try {
        const usuarios = JSON.parse(localStorage.getItem(CLAVE_USUARIOS));
        return Array.isArray(usuarios) ? usuarios : [];
    } catch {
        return [];
    }
}

function usuariosConocidos() {
    const guardados = leerUsuarios();
    if (!DEMO_ACTIVA) return guardados;
    const faltantes = USUARIOS_DEMO.filter((demo) => !guardados.some((usuario) => usuario.correo?.toLowerCase() === demo.correo));
    return [...guardados, ...faltantes];
}

async function crearHash(contrasena) {
    if (!globalThis.crypto?.subtle) {
        throw new ErrorApi(0, { mensaje: 'En modo local, el acceso solo funciona en localhost o con HTTPS.' });
    }
    const resumen = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(contrasena));
    return Array.from(new Uint8Array(resumen), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function leerSesionLocal() {
    for (const almacen of [sessionStorage, localStorage]) {
        try {
            const sesion = JSON.parse(almacen.getItem(CLAVE_SESION));
            if (typeof sesion?.nombre === 'string' && typeof sesion?.correo === 'string') {
                return { nombre: sesion.nombre, correo: sesion.correo, rol: sesion.rol === 'admin' ? 'admin' : 'cliente' };
            }
        } catch {}
    }
    return null;
}

export function buscarUsuarioLocal(correo) {
    const usuario = usuariosConocidos().find((guardado) => guardado.correo?.toLowerCase() === String(correo).toLowerCase());
    return usuario ? { nombre: usuario.nombre, correo: usuario.correo, telefono: usuario.telefono ?? '' } : null;
}

const rolDe = (usuario) => (usuario.rol === 'admin' ? { rol: 'admin' } : {});

function borrarSesionLocal() {
    localStorage.removeItem(CLAVE_SESION);
    sessionStorage.removeItem(CLAVE_SESION);
}

function guardarSesionLocal(usuario, recordarme) {
    borrarSesionLocal();
    const almacen = recordarme ? localStorage : sessionStorage;
    almacen.setItem(CLAVE_SESION, JSON.stringify({ nombre: usuario.nombre, correo: usuario.correo, ...rolDe(usuario) }));
}

export async function registrar({ nombre, correo, telefono, contrasena }) {
    if (!esLocal()) return solicitar('POST', '/auth/registro', { nombre, correo, telefono, contrasena });

    const usuarios = leerUsuarios();
    if (usuariosConocidos().some((usuario) => usuario.correo?.toLowerCase() === correo)) {
        throw new ErrorApi(409, { mensaje: 'Este correo ya está registrado.' });
    }

    const passwordHash = await crearHash(contrasena);
    usuarios.push({ nombre, correo, telefono, passwordHash });
    localStorage.setItem(CLAVE_USUARIOS, JSON.stringify(usuarios));
    return { nombre, correo };
}

export async function iniciarSesion({ correo, contrasena, recordarme }) {
    if (!esLocal()) {
        const sesion = await solicitar('POST', '/auth/iniciar-sesion', { correo, contrasena, recordarme });
        if (CONFIG.autenticacion === 'token') guardarToken(sesion?.token, Boolean(recordarme));
        return sesion;
    }

    const passwordHash = await crearHash(contrasena);
    const usuario = usuariosConocidos().find(
        (guardado) => guardado.correo?.toLowerCase() === correo && guardado.passwordHash === passwordHash,
    );
    if (!usuario) throw new ErrorApi(401, { mensaje: 'Correo o contraseña inválidos.' });

    guardarSesionLocal(usuario, recordarme);
    return { nombre: usuario.nombre, correo: usuario.correo, ...rolDe(usuario) };
}

export async function recuperarContrasena(correo) {
    if (!esLocal()) return solicitar('POST', '/auth/recuperar', { correo });
    return null;
}

export async function restablecerContrasena({ token, contrasena }) {
    if (!esLocal()) return solicitar('POST', '/auth/restablecer', { token, contrasena });
    if (!token) throw new ErrorApi(400, { errores: { token: 'El enlace no es válido.' } });
    return null;
}

export async function cerrarSesion() {
    if (!esLocal()) {
        try {
            return await solicitar('POST', '/auth/cerrar-sesion');
        } finally {
            if (CONFIG.autenticacion === 'token') borrarToken();
        }
    }
    borrarSesionLocal();
    return null;
}

export async function obtenerSesion() {
    if (esLocal()) return leerSesionLocal();
    if (CONFIG.autenticacion === 'token' && !leerToken()) return null;

    try {
        const sesion = await solicitar('GET', '/auth/sesion');
        return sesion && typeof sesion === 'object' ? sesion : null;
    } catch (error) {
        if (error instanceof ErrorApi && error.estado === 401) return null;
        throw error;
    }
}