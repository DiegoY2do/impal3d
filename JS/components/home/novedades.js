import { escapar } from '../../core/util.js';

const MAXIMO_ARTICULOS = 3;
const ENLACE_BLOG = 'blog.html';


const formatoFecha = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });

const iconoFlecha = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>`;

function metadatos(articulo) {
    const partes = [];
    if (Number(articulo.readingTime) > 0) partes.push(`${Number(articulo.readingTime)} min de lectura`);

    const fecha = articulo.publishedAt ? new Date(articulo.publishedAt) : null;
    if (fecha && !isNaN(fecha)) {
        partes.push(`<time datetime="${escapar(articulo.publishedAt)}">${formatoFecha.format(fecha)}</time>`);
    }

    return partes.length ? `<p class="novedad-meta">${partes.join(' · ')}</p>` : '';
}

function titulo(articulo) {
    const texto = escapar(articulo.title);
    return articulo.url
        ? `<h3 class="novedad-titulo"><a class="novedad-enlace" href="${escapar(articulo.url)}">${texto}</a></h3>`
        : `<h3 class="novedad-titulo">${texto}</h3>`;
}

function imagen(articulo, ancho, alto, prioridad) {
    return `<img class="novedad-imagen" src="${escapar(articulo.image)}" alt="${escapar(articulo.imageAlt ?? '')}" width="${ancho}" height="${alto}" loading="${prioridad ? 'eager' : 'lazy'}" decoding="async">`;
}

function plantillaDestacado(articulo) {
    return `
        <article class="novedad-destacado${articulo.url ? ' tiene-enlace' : ''}">
            ${imagen(articulo, 960, 720, false)}
            <div class="novedad-destacado-contenido">
                <span class="novedad-categoria">${escapar(articulo.category)}</span>
                ${titulo(articulo)}
                <p class="novedad-extracto">${escapar(articulo.excerpt)}</p>
                ${metadatos(articulo)}
                ${articulo.url ? `<span class="novedad-flecha">${iconoFlecha}</span>` : ''}
            </div>
        </article>
    `;
}

function plantillaLateral(articulo) {
    return `
        <article class="novedad-lateral${articulo.url ? ' tiene-enlace' : ''}">
            <div class="novedad-lateral-media">${imagen(articulo, 480, 480, false)}</div>
            <div class="novedad-lateral-contenido">
                <span class="novedad-categoria">${escapar(articulo.category)}</span>
                ${titulo(articulo)}
                <p class="novedad-extracto">${escapar(articulo.excerpt)}</p>
                ${metadatos(articulo)}
            </div>
        </article>
    `;
}

export function renderNovedades(articulos = [], { enlace = ENLACE_BLOG } = {}) {
    const lista = (articulos ?? [])
        .filter((a) => a && a.title && a.image)
        .slice(0, MAXIMO_ARTICULOS);

    if (!lista.length) return '';

    const [destacado, ...laterales] = lista;

    return `
        <section class="novedades-section" aria-labelledby="novedades-titulo">
            <div class="novedades-container container-max">

                <div class="novedades-header">
                    <div class="novedades-textos">
                        <h2 id="novedades-titulo">Novedades del taller</h2>
                        <p>Guías, ideas y lo que pasa detrás de cada capa.</p>
                    </div>
                    ${enlace ? `<a class="novedades-ver-todas" href="${escapar(enlace)}">Ver todas las novedades</a>` : ''}
                </div>

                <div class="novedades-grid${laterales.length === 0 ? ' es-solo' : ''}">
                    ${plantillaDestacado(destacado)}
                    ${laterales.map(plantillaLateral).join('')}
                </div>

            </div>
        </section>
    `;
}
