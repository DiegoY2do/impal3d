import { escapar } from '../../core/util.js';
import { initCarruselResenas } from './carrusel-resenas.js';
import { renderEstrellas, textoResenas } from './estrellas.js';

const NIVELES = [5, 4, 3, 2, 1];

const formatoFecha = new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
});

function leerFecha(valor) {
    const coincidencia = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(valor ?? ''));
    if (!coincidencia) return null;

    const [anio, mes, dia] = coincidencia.slice(1).map(Number);
    const fecha = new Date(Date.UTC(anio, mes - 1, dia));
    const valida = fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia;

    return valida ? { iso: coincidencia[0], texto: formatoFecha.format(fecha) } : null;
}

function renderSeccion(contenido) {
    return `
        <section class="resenas-producto-container" aria-labelledby="resenas-titulo">
            <div class="container-max">
                <h2 id="resenas-titulo" class="resenas-producto-titulo">Reseñas de clientes</h2>
                ${contenido}
            </div>
        </section>
    `;
}

function renderEstado({ rol, titulo, texto, accion = '' }) {
    return `
        <div class="resenas-producto-estado" role="${rol}">
            ${titulo ? `<strong>${titulo}</strong>` : ''}
            <p>${texto}</p>
            ${accion}
        </div>
    `;
}

function renderDistribucion(distribucion) {
    const suma = distribucion ? NIVELES.reduce((acumulado, nivel) => acumulado + distribucion[nivel], 0) : 0;
    if (!suma) return '';

    return `
        <div class="resenas-producto-distribucion">
            ${NIVELES.map((nivel) => {
                const porcentaje = Math.round((distribucion[nivel] / suma) * 100);
                return `
                    <div class="resenas-producto-fila">
                        <span>${nivel}★</span>
                        <span class="resenas-producto-barra"><span style="width: ${porcentaje}%"></span></span>
                        <span>${porcentaje}%</span>
                    </div>
                `;
            }).join('')}
        </div>
    `;
}

function renderResumen({ average, total, distribution }) {
    const promedio = average.toFixed(1);

    return `
        <aside class="resenas-producto-resumen" aria-label="Resumen de calificaciones">
            <div class="resenas-producto-promedio">
                <strong>${promedio}</strong>
                <span>de 5</span>
            </div>

            <div class="resenas-producto-estrellas" role="img" aria-label="${promedio} de 5 estrellas">
                ${renderEstrellas(average)}
            </div>

            <p class="resenas-producto-total">Basado en ${textoResenas(total)}</p>

            ${renderDistribucion(distribution)}
        </aside>
    `;
}

function renderResena(resena) {
    const calificacion = Math.min(5, Math.max(0, Math.round(Number(resena.rating) || 0)));
    const fecha = leerFecha(resena.date);

    return `
        <article class="resenas-producto-card">
            <div class="resenas-producto-card-header">
                <div class="resenas-producto-card-estrellas" role="img" aria-label="${calificacion} de 5 estrellas">
                    ${renderEstrellas(calificacion)}
                </div>
                ${fecha ? `<time datetime="${fecha.iso}">${fecha.texto}</time>` : ''}
            </div>

            ${resena.title ? `<h3>${escapar(resena.title)}</h3>` : ''}

            <p>${escapar(resena.comment)}</p>

            <div class="resenas-producto-cliente">
                <strong>${escapar(resena.author || 'Cliente')}</strong>
                ${resena.verifiedPurchase ? '<span> · Compra verificada</span>' : ''}
            </div>
        </article>
    `;
}

function renderResenas(resenas) {
    const lista = resenas.reviews.length
        ? resenas.reviews.map(renderResena).join('')
        : renderEstado({ rol: 'status', texto: 'Todavía no hay comentarios para mostrar.' });

    const indicadores = resenas.reviews.length > 1
        ? '<div class="resenas-indicadores resenas-producto-indicadores" aria-label="Páginas de reseñas"></div>'
        : '';

    return `
        <div class="resenas-producto-layout">
            ${renderResumen(resenas)}
            <div class="resenas-producto-lista">${lista}</div>
        </div>
        ${indicadores}
    `;
}

export function renderResenasProducto({ fase, resenas }) {
    if (fase === 'cargando') {
        return renderSeccion(renderEstado({ rol: 'status', texto: 'Cargando reseñas…' }));
    }

    if (fase === 'error') {
        return renderSeccion(renderEstado({
            rol: 'alert',
            titulo: 'No pudimos cargar las reseñas',
            texto: 'Revisa tu conexión e inténtalo de nuevo.',
            accion: '<button type="button" class="btn-primary" data-accion="reintentar-resenas">Reintentar</button>',
        }));
    }

    if (!resenas.total) {
        return renderSeccion(renderEstado({
            rol: 'status',
            titulo: 'Todavía no hay reseñas',
            texto: 'Las opiniones de quienes compren este producto aparecerán aquí.',
        }));
    }

    return renderSeccion(renderResenas(resenas));
}

export function initResenasProducto() {
    initCarruselResenas(
        '.resenas-producto-lista',
        '.resenas-producto-card',
        '.resenas-producto-indicadores'
    );
}

export function initReintentoResenas(alReintentar) {
    document.querySelector('[data-accion="reintentar-resenas"]')?.addEventListener('click', alReintentar, { once: true });
}
