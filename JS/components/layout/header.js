import { cargarProductos } from '../../api/productos.js';
import { cargarTienda } from '../../api/tienda.js';
import { escapar as escapeHTML } from '../../core/util.js';
import { initHeaderScroll } from './header-scroll.js';
import { initMenuUsuario, renderMenuUsuario } from './menu-usuario.js';

const CACHE_KEY = 'impal3d:header-data';
const COPY_FEEDBACK_MS = 1600;

const SECTION_BY_PAGE = {
    'index.html': 'home',
    'productos.html': 'products',
    'producto.html': 'products',
    'about.html': 'about',
    'contacto.html': 'contact',
    'desarrolladores.html': 'team',
};

const DEFAULTS = {
    announcement: {
        active: true,
        text: 'Impreso en CDMX · Envío gratis desde $999 MXN',
        code: 'BIENVENIDO10',
    },
};

const ICON_CLOSE = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
const ICON_COPY = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"></rect><path d="M5 15V6a2 2 0 0 1 2-2h9"></path></svg>';
const ICON_ARROW = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>';

let copyTimer = 0;

function normalize(text) {
    return String(text ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
}

function readStorage(key) {
    try {
        return window.localStorage.getItem(key);
    } catch {
        return null;
    }
}

function writeStorage(key, value) {
    try {
        window.localStorage.setItem(key, value);
    } catch {
        return;
    }
}

function currentPage() {
    return window.location.pathname.split('/').pop() || 'index.html';
}

function mergeData(data) {
    return {
        announcement: { ...DEFAULTS.announcement, ...(data?.announcement ?? {}) },
    };
}

function readCachedData() {
    let cached = null;

    try {
        cached = JSON.parse(readStorage(CACHE_KEY));
    } catch {
        cached = null;
    }

    return {
        ...mergeData(cached),
        categories: Array.isArray(cached?.categories) ? cached.categories : [],
        themes: Array.isArray(cached?.themes) ? cached.themes : [],
    };
}

function countBy(products, field) {
    const map = new Map();

    (Array.isArray(products) ? products : []).forEach((product) => {
        const value = product?.[field];

        (Array.isArray(value) ? value : [value]).forEach((item) => {
            const name = String(item ?? '').trim();
            if (!name) return;

            const key = normalize(name);
            const current = map.get(key);

            if (current) current.total += 1;
            else map.set(key, { name, total: 1 });
        });
    });

    return [...map.values()].sort((a, b) => b.total - a.total);
}

function isAnnouncementHidden(announcement) {
    return announcement.active === false || !announcement.text;
}

function codeHTML(announcement) {
    if (!announcement.code) return '';

    return `
          <span class="announcement-sep" aria-hidden="true">·</span>
          <span class="announcement-label">Usa el código</span>
          <button type="button" class="announcement-code" data-code="${escapeHTML(announcement.code)}" aria-label="Copiar código ${escapeHTML(announcement.code)}">
            <span data-label>${escapeHTML(announcement.code)}</span>
            ${ICON_COPY}
          </button>`;
}

function itemHTML(param, option) {
    return `
                    <li>
                      <a href="productos.html?${param}=${encodeURIComponent(option.name)}">
                        <span class="store-submenu__name">${escapeHTML(option.name)}</span>
                        <span class="store-submenu__total">${option.total}</span>
                      </a>
                    </li>`;
}

function columnHTML(title, param, options) {
    if (!options.length) return '';

    return `
                  <div class="store-panel__column">
                    <p class="store-panel__title">${title}</p>
                    <ul class="store-panel__list">${options.map((option) => itemHTML(param, option)).join('')}
                    </ul>
                  </div>`;
}

function productsPanelHTML(data) {
    const columns = columnHTML('Por categoría', 'category', data.categories)
        + columnHTML('Por temática', 'theme', data.themes);

    return `${columns ? `
                <div class="store-panel__columns">${columns}
                </div>` : ''}
                <div class="store-panel__footer">
                  <a href="productos.html"><span class="store-submenu__name">Ver todos los productos</span></a>
                </div>`;
}

function paintData(header, data) {
    const bar = header.querySelector('.announcement-bar');

    if (bar) {
        bar.querySelector('[data-announcement-text]').textContent = data.announcement.text;
        bar.querySelector('[data-announcement-code]').innerHTML = codeHTML(data.announcement);
        bar.hidden = header.dataset.announcementClosed === 'true' || isAnnouncementHidden(data.announcement);
    }

    const products = header.querySelector('[data-submenu="products"]');
    if (products) products.innerHTML = productsPanelHTML(data);
}

async function loadData() {
    const [store, products] = await Promise.all([
        cargarTienda(),
        cargarProductos().catch(() => null),
    ]);

    if (!store && !products) return null;

    const previous = readCachedData();
    const base = store ? mergeData(store) : previous;
    const categories = products ? countBy(products, 'category') : previous.categories;
    const themes = products ? countBy(products, 'theme') : previous.themes;
    const data = { ...base, categories, themes };

    writeStorage(CACHE_KEY, JSON.stringify(data));

    return data;
}

function closeAnnouncement(header) {
    const bar = header.querySelector('.announcement-bar');
    if (!bar) return;

    bar.hidden = true;
    header.dataset.announcementClosed = 'true';
}

async function copyCode(button) {
    try {
        await navigator.clipboard.writeText(button.dataset.code);
    } catch {
        return;
    }

    const label = button.querySelector('[data-label]');
    const original = button.dataset.code;

    label.textContent = '¡Copiado!';
    button.classList.add('copied');

    window.clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => {
        label.textContent = original;
        button.classList.remove('copied');
    }, COPY_FEEDBACK_MS);
}

async function initHeader(attempt = 0) {
    const header = document.querySelector('.site-header');

    if (!header) {
        if (attempt < 20) window.setTimeout(() => initHeader(attempt + 1), 50);
        return;
    }

    if (header.dataset.ready) return;
    header.dataset.ready = 'true';
    initMenuUsuario(header);

    header.addEventListener('click', (event) => {
        if (event.target.closest('[data-action="close-announcement"]')) {
            closeAnnouncement(header);
            return;
        }

        const button = event.target.closest('[data-code]');
        if (button) copyCode(button);
    });

    initHeaderScroll(header);

    const data = await loadData();
    if (data) paintData(header, data);
}

export function renderNavbar() {
    const data = readCachedData();
    const section = SECTION_BY_PAGE[currentPage()];

    const link = (key, href, text) => `<a class="store-link${section === key ? ' active' : ''}" href="${href}"${section === key ? ' aria-current="page"' : ''}>${text}</a>`;

    window.setTimeout(() => initHeader(), 0);

    return `
    <div class="site-header">
      <input type="checkbox" id="menu-toggle" class="css-toggle" aria-label="Mostrar menú">

      <div class="announcement-bar"${isAnnouncementHidden(data.announcement) ? ' hidden' : ''}>
        <p class="announcement-text">
          <span data-announcement-text>${escapeHTML(data.announcement.text)}</span>
          <span class="announcement-code-box" data-announcement-code>${codeHTML(data.announcement)}</span>
        </p>
        <button type="button" class="announcement-close" data-action="close-announcement" aria-label="Cerrar anuncio">${ICON_CLOSE}</button>
      </div>

      <label for="menu-toggle" class="mobile-nav-overlay" aria-hidden="true"></label>

      <nav class="store-navbar" aria-label="Navegación principal">
        <a class="store-logo" href="index.html" aria-label="Inicio">
          <img src="./assets/img/brand/logo-imp-al3d-negro.svg" alt="Logo de Impal3D" width="72" height="48">
        </a>

        <div class="store-menu">
          <div class="mobile-menu-header">
            <span>Menú</span>
            <label for="menu-toggle" class="mobile-menu-close">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </label>
          </div>

          <div class="store-links">
            ${link('home', 'index.html', 'Inicio')}

            <div class="store-dropdown">
              <input type="checkbox" id="dropdown-products" class="css-toggle store-dropdown__check" aria-label="Mostrar opciones de Productos">
              ${link('products', 'productos.html', 'Productos')}
              <label for="dropdown-products" class="store-dropdown__arrow">${ICON_ARROW}</label>
              <div class="store-submenu store-submenu--products" data-submenu="products">${productsPanelHTML(data)}
              </div>
            </div>

            ${link('about', 'about.html', 'Nosotros')}
            ${link('contact', 'contacto.html', 'Contacto')}
            ${link('team', 'desarrolladores.html', 'Equipo')}
          </div>

          <div class="store-actions">
            ${renderMenuUsuario()}

            <a class="store-action" href="./cuenta.html#favoritos" aria-label="Favoritos">
              <svg viewBox="0 0 24 24" fill="none"
                   stroke="currentColor" stroke-width="1.6"
                   stroke-linecap="round" stroke-linejoin="round"
                   aria-hidden="true">
                <path d="M20.8 8.7c0 5.1-8.8 11-8.8 11s-8.8-5.9-8.8-11A4.7 4.7 0 0 1 12 6.1a4.7 4.7 0 0 1 8.8 2.6Z"></path>
              </svg>
            </a>

            <button id="btn-abrir-carrito" class="store-action btn-carrito" type="button" aria-label="Carrito">
              <svg viewBox="0 0 24 24" fill="none"
                   stroke="currentColor" stroke-width="1.6"
                   stroke-linecap="round" stroke-linejoin="round"
                   aria-hidden="true">
                <rect x="4.5" y="8" width="15" height="12.5" rx="2"></rect>
                <path d="M9 8V6a3 3 0 0 1 6 0v2"></path>
              </svg>
            </button>
          </div>
        </div>

        <label for="menu-toggle" class="mobile-menu-toggle">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
        </label>
      </nav>
    </div>
  `;
}