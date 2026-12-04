import { escapar } from '../../core/util.js';
import { prepareBlocks, renderBlocks } from './article-blocks.js';

const MIN_HEADINGS_FOR_TOC = 3;

const STATES = {
    'not-found': {
        title: 'No encontramos este artículo',
        text: 'Puede que el enlace esté incompleto o que el artículo ya no esté disponible.',
        label: 'Ver novedades',
        href: 'index.html#novedades'
    },
    error: {
        title: 'No pudimos cargar el artículo',
        text: 'Revisa tu conexión e inténtalo de nuevo.',
        label: 'Reintentar',
        href: ''
    }
};

function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
    return new Intl.DateTimeFormat('es-MX', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: dateOnly ? 'UTC' : undefined
    }).format(date);
}

function renderMeta(article) {
    const date = article.publishedAt ? formatDate(article.publishedAt) : '';
    const minutes = Number(article.readingTime) > 0 ? Number(article.readingTime) : 0;

    return `
        <p class="article-meta">
            <span>Por el equipo de IMP AL3D</span>
            ${date ? `<time datetime="${escapar(article.publishedAt)}">${date}</time>` : ''}
            ${minutes ? `<span>${minutes} min de lectura</span>` : ''}
        </p>
    `;
}

function renderHeader(article) {
    const title = escapar(article.title);

    return `
        <header class="article-hero container-max">
            <div class="article-hero-inner">
                <nav class="article-breadcrumb" aria-label="Ruta de navegación">
                    <ol>
                        <li><a href="index.html">Inicio</a></li>
                        <li><a href="index.html#novedades">Novedades del taller</a></li>
                        <li aria-current="page">${title}</li>
                    </ol>
                </nav>

                <div class="article-heading">
                    ${article.category ? `<span class="article-category">${escapar(article.category)}</span>` : ''}
                    <h1>${title}</h1>
                    ${article.excerpt ? `<p class="article-lead">${escapar(article.excerpt)}</p>` : ''}
                    ${renderMeta(article)}
                </div>

                ${article.image ? `
                <figure class="article-cover">
                    <img src="${escapar(article.image)}" alt="${escapar(article.imageAlt ?? '')}" width="1600" height="800" fetchpriority="high" decoding="async">
                </figure>
                ` : ''}
            </div>
        </header>
    `;
}

function renderToc(headings) {
    if (headings.length < MIN_HEADINGS_FOR_TOC) return '';

    return `
        <aside class="article-aside">
            <nav class="article-toc" aria-label="Contenido del artículo">
                <p class="article-toc-title">En este artículo</p>
                <ol>
                    ${headings.map((heading) => `<li><a href="#${escapar(heading.id)}">${escapar(heading.text)}</a></li>`).join('')}
                </ol>
            </nav>
        </aside>
    `;
}

export function renderArticle(article) {
    const blocks = prepareBlocks(article.content);
    const headings = blocks.filter((block) => block.type === 'heading');

    return `
        <article>
            ${renderHeader(article)}

            <div class="article-body container-max">
                <div class="article-layout">
                    ${renderToc(headings)}
                    <div class="article-content">${renderBlocks(blocks)}</div>
                </div>
            </div>
        </article>
    `;
}

export function renderArticleState(kind) {
    const state = STATES[kind] ?? STATES.error;
    const href = state.href || `${location.pathname}${location.search}`;

    return `
        <section class="article-state container-max">
            <div class="article-state-inner">
                <h1>${state.title}</h1>
                <p>${state.text}</p>
                <div class="container-btn">
                    <a class="btn-primary" href="${escapar(href)}">${state.label}</a>
                </div>
            </div>
        </section>
    `;
}