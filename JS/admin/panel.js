import { cerrarSesion } from '../api/auth.js';
import { esLocal } from '../api/cliente.js';
import { comprobarAcceso, irALogin, urlLogin } from '../core/acceso.js';
import { renderSidebar, activarSidebar } from './components/sidebar.js';
import { montarTopbar } from './components/topbar.js';
import { montarProductosLista } from './components/productos-lista.js';
import { montarProductoForm } from './components/producto-form.js';
import { montarProximamente } from './components/proximamente.js';
import { esc } from './components/util.js';
import { iniciarRouter } from './router.js';

const contenido = document.querySelector('#panel-contenido');

const SECCIONES = {
    dashboard: () => import('./secciones/dashboard.js'),
    pedidos: () => import('./secciones/pedidos.js'),
    inventario: () => import('./secciones/inventario.js'),
    clientes: () => import('./secciones/clientes.js'),
    resenas: () => import('./secciones/resenas.js'),
    cupones: () => import('./secciones/cupones.js'),
    contenido: () => import('./secciones/contenido.js'),
    reportes: () => import('./secciones/reportes.js'),
    configuracion: () => import('./secciones/configuracion.js')
};

const CONECTADAS_AL_BACK = new Set(['cupones']);

async function montarSeccion(clave, vigente, parametros) {
    const cargar = SECCIONES[clave];

    if (!cargar || (!esLocal() && !CONECTADAS_AL_BACK.has(clave))) {
        montarProximamente(contenido, clave, { sinConexion: Boolean(cargar) });
        return;
    }

    const modulo = await cargar();
    if (!vigente()) return;
    await modulo.montar(contenido, vigente, parametros);
}

const BLOQUEOS = {
    'sin-permiso': (sesion) => ({
        titulo: 'Esta cuenta no tiene acceso al panel',
        texto: `Iniciaste sesión como ${sesion.correo}, pero solo las cuentas de administrador pueden entrar aquí.`,
        acciones: '<a class="pn-btn pn-btn--primario" href="./index.html">Ir a la tienda</a><button type="button" class="pn-btn pn-btn--secundario" data-accion="cambiar-cuenta">Entrar con otra cuenta</button>',
    }),
    error: () => ({
        titulo: 'No pudimos comprobar tu acceso',
        texto: 'Revisa tu conexión e inténtalo de nuevo.',
        acciones: '<button type="button" class="pn-btn pn-btn--primario" data-accion="reintentar">Reintentar</button><a class="pn-btn pn-btn--secundario" href="./index.html">Ir a la tienda</a>',
    }),
};

const DESTINOS_DE_SALIDA = {
    'salir-panel': () => 'index.html',
    'cambiar-cuenta': () => urlLogin(),
};

function mostrarBloqueo({ estado, sesion }) {
    const { titulo, texto, acciones } = BLOQUEOS[estado](sesion);

    document.body.classList.add('panel--bloqueado');
    document.title = `${titulo} | IMP AL3D Panel`;
    contenido.innerHTML = `
        <section class="pn-card pn-acceso">
            <h1 tabindex="-1">${esc(titulo)}</h1>
            <p class="pn-acceso__texto">${esc(texto)}</p>
            <div class="pn-acceso__acciones">${acciones}</div>
        </section>`;
    contenido.querySelector('h1').focus();
}

function montarPanel(sesion) {
    // La barra lateral se arma una sola vez; solo cambia lo que hay en #panel-contenido
    document.querySelector('#panel-sidebar').innerHTML = renderSidebar(sesion);

    iniciarRouter([
        { patron: /^\/productos\/?$/, clave: 'productos', vista: (m, vigente) => montarProductosLista(contenido, vigente) },
        { patron: /^\/productos\/nuevo$/, clave: 'productos', vista: (m, vigente) => montarProductoForm(contenido, null, vigente) },
        { patron: /^\/productos\/(\d+)$/, clave: 'productos', vista: (m, vigente) => montarProductoForm(contenido, Number(m[1]), vigente) },
        { patron: /^\/([a-z-]+)\/?$/, clave: (m) => m[1], vista: (m, vigente, parametros) => montarSeccion(m[1], vigente, parametros) }
    ], {
        inicio: esLocal() ? '/dashboard' : '/productos',
        alCambiar: activarSidebar,
        alError: (err) => {
            montarTopbar({ titulo: 'Algo salió mal' });
            contenido.innerHTML = `
                <section class="pn-card">
                    <h2>No pude cargar esta pantalla</h2>
                    <p class="pn-hint">${esc(err.message)}</p>
                    <p><a href="#/productos">Volver a productos</a></p>
                </section>`;
        }
    });
}

async function iniciar() {
    const acceso = await comprobarAcceso({ admin: true });

    if (acceso.estado === 'sin-sesion') {
        irALogin();
        return;
    }

    if (acceso.estado === 'permitido') montarPanel(acceso.sesion);
    else mostrarBloqueo(acceso);
}

iniciar();

document.addEventListener('click', async (e) => {
    if (e.target.closest('[data-accion="reintentar"]')) {
        location.reload();
        return;
    }

    const boton = e.target.closest('[data-accion]');
    const destino = DESTINOS_DE_SALIDA[boton?.dataset.accion];
    if (!destino) return;

    boton.disabled = true;
    try {
        await cerrarSesion();
    } catch {}
    location.assign(destino());
});

// Menú en móvil
document.addEventListener('click', (e) => {
    if (e.target.closest('.panel-burger')) document.body.classList.toggle('panel--menu');
    else if (e.target.closest('.panel-backdrop') || e.target.closest('.pn-nav__link')) document.body.classList.remove('panel--menu');
});
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') document.body.classList.remove('panel--menu');
});