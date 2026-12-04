const SITE_NAME = 'IMP AL3D';

function setMeta(name, content) {
    let element = document.head.querySelector(`meta[name="${name}"]`);
    if (!element) {
        element = document.createElement('meta');
        element.name = name;
        document.head.append(element);
    }
    element.content = content;
}

function setCanonical(href) {
    let element = document.head.querySelector('link[rel="canonical"]');
    if (!href) {
        element?.remove();
        return;
    }
    if (!element) {
        element = document.createElement('link');
        element.rel = 'canonical';
        document.head.append(element);
    }
    element.href = href;
}

function setJsonLd(data) {
    let element = document.head.querySelector('script[data-article-jsonld]');
    if (!data) {
        element?.remove();
        return;
    }
    if (!element) {
        element = document.createElement('script');
        element.type = 'application/ld+json';
        element.dataset.articleJsonld = '';
        document.head.append(element);
    }
    element.textContent = JSON.stringify(data);
}

function buildJsonLd(article, url) {
    const origin = location.origin;
    const minutes = Number(article.readingTime);

    return {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'BlogPosting',
                '@id': `${url}#article`,
                mainEntityOfPage: { '@type': 'WebPage', '@id': url },
                headline: article.title,
                description: article.excerpt || undefined,
                image: article.image ? new URL(article.image, location.href).href : undefined,
                datePublished: article.publishedAt || undefined,
                articleSection: article.category || undefined,
                timeRequired: minutes > 0 ? `PT${minutes}M` : undefined,
                inLanguage: 'es-MX',
                author: { '@type': 'Organization', name: SITE_NAME, url: `${origin}/` },
                publisher: {
                    '@type': 'Organization',
                    name: SITE_NAME,
                    url: `${origin}/`,
                    logo: { '@type': 'ImageObject', url: `${origin}/apple-touch-icon.png` }
                }
            },
            {
                '@type': 'BreadcrumbList',
                itemListElement: [
                    { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${origin}/` },
                    { '@type': 'ListItem', position: 2, name: 'Novedades del taller', item: `${origin}/#novedades` },
                    { '@type': 'ListItem', position: 3, name: article.title, item: url }
                ]
            }
        ]
    };
}

export function applyArticleSeo(article) {
    const url = `${location.origin}${location.pathname}?slug=${encodeURIComponent(article.slug)}`;

    document.title = `${article.title} | ${SITE_NAME}`;
    if (article.excerpt) setMeta('description', article.excerpt);
    setMeta('robots', 'index, follow, max-image-preview:large');
    setCanonical(url);
    setJsonLd(buildJsonLd(article, url));
}

export function applyNotFoundSeo() {
    document.title = `Artículo no encontrado | ${SITE_NAME}`;
    setMeta('robots', 'noindex, follow');
    setCanonical('');
    setJsonLd(null);
}