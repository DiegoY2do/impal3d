import { escapar } from '../../core/util.js';

const MAX_RELATED = 2;

function renderCard(article) {
    const minutes = Number(article.readingTime) > 0 ? Number(article.readingTime) : 0;

    return `
        <article class="article-card">
            <div class="article-card-media">
                <img src="${escapar(article.image)}" alt="${escapar(article.imageAlt ?? '')}" width="480" height="480" loading="lazy" decoding="async">
            </div>
            <div class="article-card-body">
                <span class="article-card-category">${escapar(article.category)}</span>
                <h3 class="article-card-title"><a class="article-card-link" href="${escapar(article.url)}">${escapar(article.title)}</a></h3>
                <p class="article-card-excerpt">${escapar(article.excerpt)}</p>
                ${minutes ? `<p class="article-card-meta">${minutes} min de lectura</p>` : ''}
            </div>
        </article>
    `;
}

export function renderRelatedArticles(articles = [], currentSlug = '') {
    const related = articles
        .filter((article) => article && article.slug !== currentSlug && article.url && article.title && article.image)
        .slice(0, MAX_RELATED);

    if (!related.length) return '';

    return `
        <section class="article-related container-max" aria-labelledby="article-related-title">
            <div class="article-related-inner">
                <h2 id="article-related-title">Más novedades del taller</h2>
                <div class="article-related-grid">
                    ${related.map(renderCard).join('')}
                </div>
            </div>
        </section>
    `;
}