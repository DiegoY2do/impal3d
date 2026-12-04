import * as auth from '../../api/auth.js';
import { ErrorApi, esLocal } from '../../api/cliente.js';
import { destinoTrasEntrar, esAdmin } from '../../core/acceso.js';
import { normalizarTelefono, validarInicioSesion, validarRecuperacion, validarRegistro } from './auth-validation.js';

const DESTINO_TRAS_ENTRAR = 'cuenta.html';
const DESTINO_ADMIN_TRAS_ENTRAR = 'Panel.html';
const VISTA_INICIAL = 'vista-sesion';

const AVISOS_POR_DESTINO = [
    [/^checkout\.html/i, 'Inicia sesión para finalizar tu compra. Tu carrito se conserva.'],
    [/^panel\.html/i, 'Inicia sesión con una cuenta de administrador para entrar al panel.'],
];

const MENSAJE_GENERICO = 'No pudimos completar la solicitud. Inténtalo de nuevo en unos minutos.';
const MENSAJE_SIN_CONEXION = 'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.';
const MENSAJE_DEMASIADOS_INTENTOS = 'Demasiados intentos. Inténtalo de nuevo en unos minutos.';

const MENSAJES_ENTRAR = { 401: 'Correo o contraseña inválidos.', 429: MENSAJE_DEMASIADOS_INTENTOS };
const MENSAJES_REGISTRO = { 409: 'Este correo ya está registrado.' };
const MENSAJES_RECUPERAR = { 429: MENSAJE_DEMASIADOS_INTENTOS };

const porId = (id) => document.getElementById(id);
const valor = (formulario, nombre) => formulario.elements[nombre].value;

function vistaDesdeHash() {
    const panel = document.getElementById(location.hash.slice(1));
    return panel?.classList.contains('login-panel') ? panel.id : VISTA_INICIAL;
}

function avisoPorDestino() {
    const destino = destinoTrasEntrar('');
    return AVISOS_POR_DESTINO.find(([patron]) => patron.test(destino))?.[1] ?? '';
}

function limpiarMensaje(id) {
    const alerta = porId(id);
    alerta.className = 'login-alerta';
    alerta.textContent = '';
}

function mostrarMensaje(id, tipo, texto) {
    const alerta = porId(id);
    alerta.className = `login-alerta login-alerta--${tipo}`;
    alerta.textContent = texto;
}

function limpiarMarcas(contenedor) {
    contenedor.querySelectorAll('[aria-invalid]').forEach((campo) => campo.removeAttribute('aria-invalid'));
}

function marcarCampos(formulario, nombres) {
    limpiarMarcas(formulario);
    const campos = nombres.map((nombre) => formulario.elements.namedItem(nombre)).filter(Boolean);
    campos.forEach((campo) => campo.setAttribute('aria-invalid', 'true'));
    campos[0]?.focus();
}

function mostrarErrores(idMensaje, formulario, errores) {
    const textos = [...new Set(errores.map((error) => error.mensaje))];
    mostrarMensaje(idMensaje, 'error', textos.join('\n'));
    marcarCampos(formulario, errores.map((error) => error.campo));
}

function erroresDeCampos(error) {
    const errores = error instanceof ErrorApi && error.estado === 400 ? error.datos?.errores : null;
    if (!errores || typeof errores !== 'object') return [];
    return Object.entries(errores).map(([campo, mensaje]) => ({ campo, mensaje: String(mensaje) }));
}

function textoDeError(error, mensajesPorEstado) {
    if (error instanceof ErrorApi) {
        return mensajesPorEstado[error.estado] ?? error.datos?.mensaje ?? MENSAJE_GENERICO;
    }
    return error instanceof TypeError ? MENSAJE_SIN_CONEXION : MENSAJE_GENERICO;
}

function mostrarErrorDeServidor(idMensaje, formulario, error, mensajesPorEstado) {
    const errores = erroresDeCampos(error);
    if (errores.length) {
        mostrarErrores(idMensaje, formulario, errores);
        return;
    }
    mostrarMensaje(idMensaje, 'error', textoDeError(error, mensajesPorEstado));
}

function activarVista(id) {
    document.querySelectorAll('.login-panel').forEach((panel) => {
        panel.hidden = panel.id !== id;
    });
    document.querySelectorAll('.login-alerta').forEach((alerta) => limpiarMensaje(alerta.id));
    limpiarMarcas(document);
}

async function registrar(formulario, idMensaje) {
    const datos = {
        nombre: valor(formulario, 'nombre').trim(),
        correo: valor(formulario, 'correo').trim().toLowerCase(),
        telefono: valor(formulario, 'telefono'),
        contrasena: valor(formulario, 'contrasena'),
        confirmacion: valor(formulario, 'confirmacion'),
        terminos: formulario.elements.terminos.checked,
    };

    const errores = validarRegistro(datos);
    if (errores.length) {
        mostrarErrores(idMensaje, formulario, errores);
        return;
    }

    try {
        await auth.registrar({
            nombre: datos.nombre,
            correo: datos.correo,
            telefono: normalizarTelefono(datos.telefono),
            contrasena: datos.contrasena,
        });
    } catch (error) {
        mostrarErrorDeServidor(idMensaje, formulario, error, MENSAJES_REGISTRO);
        if (error instanceof ErrorApi && error.estado === 409) marcarCampos(formulario, ['correo']);
        return;
    }

    formulario.reset();
    activarVista('vista-sesion');
    porId('sesion-correo').value = datos.correo;
    mostrarMensaje(
        'sesion-mensaje',
        'exito',
        esLocal() ? 'Cuenta creada en este navegador. Ya puedes iniciar sesión.' : 'Cuenta creada. Ya puedes iniciar sesión.',
    );
    porId('sesion-contrasena').focus();
}

async function iniciarSesion(formulario, idMensaje) {
    const datos = {
        correo: valor(formulario, 'correo').trim().toLowerCase(),
        contrasena: valor(formulario, 'contrasena'),
        recordarme: formulario.elements.recordarme.checked,
    };

    const errores = validarInicioSesion(datos);
    if (errores.length) {
        mostrarErrores(idMensaje, formulario, errores);
        return;
    }

    let sesion;
    try {
        sesion = await auth.iniciarSesion(datos);
    } catch (error) {
        mostrarErrorDeServidor(idMensaje, formulario, error, MENSAJES_ENTRAR);
        return;
    }

    location.assign(destinoTrasEntrar(esAdmin(sesion) ? DESTINO_ADMIN_TRAS_ENTRAR : DESTINO_TRAS_ENTRAR));
}

async function recuperar(formulario, idMensaje) {
    const datos = { correo: valor(formulario, 'correo').trim().toLowerCase() };

    const errores = validarRecuperacion(datos);
    if (errores.length) {
        mostrarErrores(idMensaje, formulario, errores);
        return;
    }

    try {
        await auth.recuperarContrasena(datos.correo);
    } catch (error) {
        mostrarErrorDeServidor(idMensaje, formulario, error, MENSAJES_RECUPERAR);
        return;
    }

    mostrarMensaje(
        idMensaje,
        'exito',
        esLocal()
            ? 'Modo de prueba: no se envía ningún correo.'
            : 'Si el correo está registrado, te enviaremos un enlace para crear una contraseña nueva.',
    );
}

async function enviar(formulario, idMensaje, tarea) {
    const boton = formulario.querySelector('[type="submit"]');
    limpiarMensaje(idMensaje);
    limpiarMarcas(formulario);
    boton.disabled = true;
    formulario.setAttribute('aria-busy', 'true');

    try {
        await tarea(formulario, idMensaje);
    } finally {
        boton.disabled = false;
        formulario.removeAttribute('aria-busy');
    }
}

const FORMULARIOS = [
    { id: 'formulario-sesion', mensaje: 'sesion-mensaje', tarea: iniciarSesion },
    { id: 'formulario-registro', mensaje: 'registro-mensaje', tarea: registrar },
    { id: 'formulario-recuperar', mensaje: 'recuperar-mensaje', tarea: recuperar },
];

export function initAuth() {
    activarVista(vistaDesdeHash());

    const aviso = avisoPorDestino();
    if (aviso) mostrarMensaje('sesion-mensaje', 'aviso', aviso);

    document.querySelectorAll('a[href^="#vista-"]').forEach((enlace) => {
        enlace.addEventListener('click', (evento) => {
            evento.preventDefault();
            const id = enlace.getAttribute('href').slice(1);
            activarVista(id);
            history.replaceState(null, '', `#${id}`);
            porId(id).querySelector('h2').focus();
        });
    });

    window.addEventListener('hashchange', () => activarVista(vistaDesdeHash()));

    FORMULARIOS.forEach(({ id, mensaje, tarea }) => {
        const formulario = porId(id);
        formulario.addEventListener('submit', (evento) => {
            evento.preventDefault();
            enviar(formulario, mensaje, tarea);
        });
        formulario.addEventListener('input', (evento) => evento.target.removeAttribute('aria-invalid'));
    });
}