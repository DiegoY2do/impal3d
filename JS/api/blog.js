import { esLocal, leerJson, solicitar } from './cliente.js';

export const ARTICLES_FILE = 'data/novedades.json';

let request;

export function loadArticles() {
    request ??= (esLocal() ? leerJson(ARTICLES_FILE) : solicitar('GET', '/novedades'))
        .then((data) => (Array.isArray(data) ? data : data.novedades ?? []))
        .catch((error) => {
            request = undefined;
            throw error;
        });
    return request;
}

export async function getArticle(slug) {
    if (!esLocal()) {
        try {
            return await solicitar('GET', `/novedades/${encodeURIComponent(slug)}`);
        } catch (error) {
            if (error.estado === 404) return null;
            throw error;
        }
    }

    const articles = await loadArticles();
    return articles.find((article) => article.slug === slug) ?? null;
}