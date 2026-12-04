import { renderNavbar } from '../components/layout/header.js';
import { renderFooter } from '../components/layout/footer.js';
import { initCarritoGlobal } from '../core/carrito-store.js';
import { initCarritoMini } from '../components/carrito/carrito-mini.js';
import { getArticle, loadArticles } from '../api/blog.js';
import { renderArticle, renderArticleState } from '../components/blog/article.js';
import { renderArticleCta } from '../components/blog/article-cta.js';
import { renderRelatedArticles } from '../components/blog/article-related.js';
import { applyArticleSeo, applyNotFoundSeo } from '../components/blog/article-seo.js';

function mount(selector, renderFn) {
    const el = document.querySelector(selector);
    if (!el) return;
    el.innerHTML = renderFn();
}

function scrollToHash() {
    try {
        document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
    } catch {}
}

async function showArticle() {
    const slug = new URLSearchParams(location.search).get('slug');

    try {
        const article = slug ? await getArticle(slug) : null;

        if (!article?.title || !article.content?.length) {
            applyNotFoundSeo();
            mount('#article', () => renderArticleState('not-found'));
            return;
        }

        const articles = await loadArticles().catch(() => []);

        mount('#article', () => renderArticle(article));
        mount('#article-cta', renderArticleCta);
        mount('#article-related', () => renderRelatedArticles(articles, article.slug));
        applyArticleSeo(article);

        if (location.hash) scrollToHash();
    } catch {
        mount('#article', () => renderArticleState('error'));
    } finally {
        document.querySelector('#contenido')?.removeAttribute('aria-busy');
    }
}

mount('#header', renderNavbar);
mount('#footer', renderFooter);

initCarritoGlobal();
initCarritoMini();

showArticle();