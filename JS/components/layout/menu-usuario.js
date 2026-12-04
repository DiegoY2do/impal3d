import { cerrarSesion } from '../../api/auth.js';
import { esAdmin, sesionActual, urlLogin } from '../../core/acceso.js';
import { escapar } from '../../core/util.js';

const ICONO_USUARIO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.5"></circle><path d="M5.5 20a6.5 6.5 0 0 1 13 0"></path></svg>';

const enlace = (href, texto) => `<a class="store-user__item" href="${escapar(href)}">${texto}</a>`;

const itemsSinSesion = () => `${enlace(urlLogin(), 'Iniciar sesión')}${enlace(urlLogin(undefined, '#vista-registro'), 'Crear cuenta')}`;

const itemsConSesion = (sesion) => `
    <div class="store-user__perfil">
        <strong>${escapar(sesion.nombre)}</strong>
        <span>${escapar(sesion.correo)}</span>
    </div>
    ${enlace('cuenta.html', 'Mi perfil')}
    ${enlace('cuenta.html#pedidos', 'Mis pedidos')}
    ${esAdmin(sesion) ? enlace('Panel.html', 'Panel de administración') : ''}
    <div class="store-user__pie">
        <button type="button" class="store-user__item" data-accion="salir-usuario">Cerrar sesión</button>
    </div>`;

const CONTENIDOS = {
    pendiente: () => '<p class="store-user__estado" role="status">Comprobando sesión…</p>',
    fallo: () => `<p class="store-user__estado">No pudimos comprobar tu sesión.</p>${itemsSinSesion()}`,
    listo: (sesion) => (sesion ? itemsConSesion(sesion) : itemsSinSesion()),
};

export function renderMenuUsuario() {
    return `<div class="store-user" data-menu-usuario>
              <button type="button" class="store-action store-user__boton" aria-label="Mi cuenta" aria-expanded="false" aria-controls="menu-usuario">${ICONO_USUARIO}</button>
              <div id="menu-usuario" class="store-user__menu" hidden></div>
            </div>`;
}

export function initMenuUsuario(cabecera) {
    const contenedor = cabecera.querySelector('[data-menu-usuario]');
    if (!contenedor) return;

    const boton = contenedor.querySelector('.store-user__boton');
    const menu = contenedor.querySelector('.store-user__menu');
    const estado = { fase: 'pendiente', sesion: null, consulta: null };

    const abierto = () => !menu.hidden;
    const pintar = () => {
        menu.innerHTML = CONTENIDOS[estado.fase](estado.sesion);
    };

    function consultar() {
        estado.fase = 'pendiente';
        estado.consulta = sesionActual().then(
            (sesion) => {
                estado.fase = 'listo';
                estado.sesion = sesion;
            },
            () => {
                estado.fase = 'fallo';
                estado.sesion = null;
            },
        );
    }

    function cerrar({ enfocar = false } = {}) {
        menu.hidden = true;
        boton.setAttribute('aria-expanded', 'false');
        if (enfocar) boton.focus();
    }

    function abrir() {
        if (estado.fase === 'fallo') consultar();
        menu.hidden = false;
        boton.setAttribute('aria-expanded', 'true');
        pintar();
        if (estado.fase === 'pendiente') estado.consulta.then(() => abierto() && pintar());
    }

    boton.addEventListener('click', () => (abierto() ? cerrar() : abrir()));

    contenedor.addEventListener('keydown', (evento) => {
        if (evento.key === 'Escape' && abierto()) cerrar({ enfocar: true });
    });

    contenedor.addEventListener('focusout', (evento) => {
        if (abierto() && evento.relatedTarget && !contenedor.contains(evento.relatedTarget)) cerrar();
    });

    document.addEventListener('click', (evento) => {
        if (abierto() && !contenedor.contains(evento.target)) cerrar();
    });

    window.addEventListener('scroll', () => {
        if (abierto()) cerrar();
    }, { passive: true });

    document.getElementById('menu-toggle')?.addEventListener('change', () => cerrar());

    menu.addEventListener('click', async (evento) => {
        const salir = evento.target.closest('[data-accion="salir-usuario"]');
        if (!salir) return;

        salir.disabled = true;
        try {
            await cerrarSesion();
        } catch {}
        location.assign('index.html');
    });

    consultar();
}
