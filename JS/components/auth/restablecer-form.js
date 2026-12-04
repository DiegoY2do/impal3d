import { restablecerContrasena } from '../../api/auth.js';
import { ErrorApi } from '../../api/cliente.js';
import { esContrasenaValida } from './auth-validation.js';

const MENSAJE_GENERICO = 'No pudimos completar la solicitud. Inténtalo de nuevo en unos minutos.';
const MENSAJE_DEMASIADOS_INTENTOS = 'Demasiados intentos. Inténtalo de nuevo en unos minutos.';
const LONGITUD_MAXIMA_TOKEN = 512;

const porId = (id) => document.getElementById(id);

function leerToken() {
    const token = new URLSearchParams(location.search).get('token')?.trim() ?? '';
    return token.length > 0 && token.length <= LONGITUD_MAXIMA_TOKEN ? token : '';
}

function mostrarVista(id) {
    document.querySelectorAll('.login-panel').forEach((panel) => {
        panel.hidden = panel.id !== id;
    });
    porId(id).querySelector('h2').focus();
}

function mostrarMensaje(tipo, texto) {
    const alerta = porId('restablecer-mensaje');
    alerta.className = `login-alerta login-alerta--${tipo}`;
    alerta.textContent = texto;
}

function limpiar(formulario) {
    const alerta = porId('restablecer-mensaje');
    alerta.className = 'login-alerta';
    alerta.textContent = '';
    formulario.querySelectorAll('[aria-invalid]').forEach((campo) => campo.removeAttribute('aria-invalid'));
}

function marcar(formulario, nombre) {
    const campo = formulario.elements.namedItem(nombre);
    campo?.setAttribute('aria-invalid', 'true');
    campo?.focus();
}

function validar(contrasena, confirmacion) {
    if (!esContrasenaValida(contrasena)) {
        return { campo: 'contrasena', mensaje: 'La contraseña debe tener 8 caracteres, una mayúscula y un número.' };
    }
    if (contrasena !== confirmacion) {
        return { campo: 'confirmacion', mensaje: 'Las contraseñas no coinciden.' };
    }
    return null;
}

function mostrarErrorDeServidor(formulario, error) {
    if (!(error instanceof ErrorApi)) {
        mostrarMensaje('error', MENSAJE_GENERICO);
        return;
    }

    const errores = error.estado === 400 && error.datos?.errores && typeof error.datos.errores === 'object'
        ? error.datos.errores
        : null;

    if (errores?.token) {
        mostrarVista('vista-invalido');
        return;
    }

    if (errores?.contrasena) {
        mostrarMensaje('error', String(errores.contrasena));
        marcar(formulario, 'contrasena');
        return;
    }

    mostrarMensaje('error', error.estado === 429 ? MENSAJE_DEMASIADOS_INTENTOS : error.datos?.mensaje ?? MENSAJE_GENERICO);
}

async function enviar(formulario, token) {
    const contrasena = formulario.elements.contrasena.value;
    const confirmacion = formulario.elements.confirmacion.value;
    const boton = formulario.querySelector('[type="submit"]');

    limpiar(formulario);

    const problema = validar(contrasena, confirmacion);
    if (problema) {
        mostrarMensaje('error', problema.mensaje);
        marcar(formulario, problema.campo);
        return;
    }

    boton.disabled = true;
    formulario.setAttribute('aria-busy', 'true');

    try {
        await restablecerContrasena({ token, contrasena });
        formulario.reset();
        mostrarVista('vista-exito');
    } catch (error) {
        mostrarErrorDeServidor(formulario, error);
    } finally {
        boton.disabled = false;
        formulario.removeAttribute('aria-busy');
    }
}

export function initRestablecer() {
    const token = leerToken();

    if (!token) {
        mostrarVista('vista-invalido');
        return;
    }

    const formulario = porId('formulario-restablecer');

    formulario.addEventListener('submit', (evento) => {
        evento.preventDefault();
        enviar(formulario, token);
    });

    formulario.addEventListener('input', (evento) => evento.target.removeAttribute('aria-invalid'));
}
