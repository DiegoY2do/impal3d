import { renderCard, initCards } from './developer-card.js';
import { renderModal, initModal } from './developer-modal.js';
import { escapar, registerPlugins, watchBrokenImages } from './developer-shared.js';

function renderIntro(total) {
    const lead = total > 1
        ? `Somos ${total} en el equipo de desarrollo de IMP AL3D. Abre la ficha de cada integrante para ver sus enlaces y visitar su GitHub.`
        : 'Este es el equipo de desarrollo de IMP AL3D. Abre la ficha para ver sus enlaces y visitar su GitHub.';

    return `
        <div class="dev-intro">
            <div>
                <span class="badge-morado">Equipo de desarrollo</span>
                <h1 id="dev-title" class="dev-title">Las personas que <span class="dev-highlight">construyeron</span> esta tienda.</h1>
            </div>
            <p class="dev-lead">${escapar(lead)}</p>
        </div>`;
}

function renderEmpty() {
    return `
        <section class="dev-section" aria-labelledby="dev-title">
            <div class="container-max">
                <div class="dev-intro">
                    <div>
                        <span class="badge-morado">Equipo de desarrollo</span>
                        <h1 id="dev-title" class="dev-title">Estamos preparando esta sección.</h1>
                    </div>
                    <p class="dev-lead">Muy pronto podrás conocer a las personas que construyeron esta tienda.</p>
                </div>
            </div>
        </section>`;
}

function renderStructuredData(team) {
    const absolute = (path) => {
        try {
            return new URL(path, document.baseURI).href;
        } catch {
            return undefined;
        }
    };

    const data = {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Equipo de desarrollo de IMP AL3D',
        itemListElement: team.map((dev) => ({
            '@type': 'ListItem',
            position: dev.index + 1,
            item: {
                '@type': 'Person',
                name: dev.name,
                ...(dev.role && { jobTitle: dev.role }),
                ...(dev.image && { image: absolute(dev.image) }),
                ...(dev.links.length && { sameAs: dev.links.map((link) => link.url) })
            }
        }))
    };

    return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

export function renderDevelopers(team) {
    if (!team.length) return renderEmpty();

    return `
        <section class="dev-section" aria-labelledby="dev-title">
            <div class="container-max">
                ${renderIntro(team.length)}
                <ul class="dev-grid" aria-label="Integrantes del equipo de desarrollo">${team.map(renderCard).join('')}</ul>
            </div>
        </section>
        ${renderModal(team)}
        ${renderStructuredData(team)}`;
}

export function initDevelopers(team) {
    const root = document.querySelector('#developers');
    if (!root || !team.length) return;

    registerPlugins();
    watchBrokenImages(root);

    const modal = initModal(root, team);
    initCards(root, modal.open);
}