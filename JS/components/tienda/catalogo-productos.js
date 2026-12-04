import { cargarProductos } from '../../api/productos.js';
import { escapar, formatoPrecio } from '../../core/util.js';
import { renderCard } from './cards.js';
import {
    PAGE_SIZE, PRICE_STEP, RATING_OPTIONS, SORT_OPTIONS, SIZES,
    normalize, buildUniverse, filterProducts, countOptions, sortProducts,
    paginate, visiblePages, stateFromURL, stateToURL, COLLECTION_LABELS,
} from './catalogo-filtros.js';

const COLOR_SWATCHES = {
    morado: 'var(--morado-500)',
    turquesa: 'var(--turquesa-500)',
    negro: 'var(--neutro-950)',
    blanco: 'var(--neutro-0)',
    gris: 'var(--neutro-400)',
    rojo: 'var(--error)',
    verde: 'var(--exito)',
    azul: 'var(--info)',
    amarillo: 'var(--alerta)',
    naranja: '#F28C28',
    rosa: '#F27BB0',
    dorado: '#D4AF37',
    cafe: '#8B5A2B',
};

const icons = {
    grid: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>`,
    list: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>`,
    close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
    previous: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>`,
    next: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>`,
    filters: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>`,
};

const MOBILE_QUERY = '(max-width: 1024px)';

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

function template(universe) {
    const price = universe.priceCap > 0 ? `
        <div class="catalogo-grupo" role="group" aria-labelledby="catalogo-t-precio">
            <h2 class="catalogo-grupo-titulo" id="catalogo-t-precio">Precio</h2>
            <div class="catalogo-rango" data-zone="range">
                <div class="catalogo-rango-barra"></div>
                <input class="catalogo-rango-input" type="range" data-range="min" min="0" max="${universe.priceCap}" step="${PRICE_STEP}" value="0" aria-label="Precio mínimo">
                <input class="catalogo-rango-input" type="range" data-range="max" min="0" max="${universe.priceCap}" step="${PRICE_STEP}" value="${universe.priceCap}" aria-label="Precio máximo">
            </div>
            <div class="catalogo-rango-valores">
                <span data-value="min">${formatoPrecio.format(0)}</span>
                <span data-value="max">${formatoPrecio.format(universe.priceCap)}</span>
            </div>
        </div>` : '';

    const rating = `
        <div class="catalogo-grupo" role="group" aria-labelledby="catalogo-t-calificacion">
            <h2 class="catalogo-grupo-titulo" id="catalogo-t-calificacion">Calificación</h2>
            ${RATING_OPTIONS.map((n) => `
            <label class="catalogo-opcion">
                <input type="radio" name="catalogo-calificacion" value="${n}" data-control="rating">
                <span class="catalogo-estrellas" aria-hidden="true">${'★'.repeat(n)}<span>${'★'.repeat(5 - n)}</span></span>
                <span class="catalogo-opcion-texto"><span class="catalogo-sr">${n} estrellas </span>o más</span>
            </label>`).join('')}
        </div>`;

    const stock = `
        <label class="catalogo-switch">
            <span class="catalogo-switch-texto">Solo productos en stock</span>
            <input type="checkbox" role="switch" data-control="stock">
            <span class="catalogo-switch-pista" aria-hidden="true"></span>
        </label>`;

    return `
    <section class="catalogo">
        <div class="container-max">
            <div class="container-catalogo">

                <nav class="catalogo-migas" aria-label="Ruta de navegación">
                    <a href="index.html">Inicio</a>
                    <span aria-hidden="true">/</span>
                    <span aria-current="page">Productos</span>
                </nav>

                <div class="catalogo-header">
                    <div class="catalogo-text">
                        <h1>Todos los productos</h1>
                        <p class="catalogo-conteo" data-zone="count" aria-live="polite"></p>
                    </div>

                    <div class="catalogo-herramientas">
                        <label class="catalogo-orden">
                            <span>Ordenar por</span>
                            <select class="catalogo-select" data-control="sort">
                                ${SORT_OPTIONS.map((option) => `<option value="${option.id}">${option.label}</option>`).join('')}
                            </select>
                        </label>
                        <div class="catalogo-vistas" role="group" aria-label="Tipo de vista">
                            <button class="catalogo-vista" type="button" data-action="view" data-value="grid" aria-label="Vista de cuadrícula">${icons.grid}</button>
                            <button class="catalogo-vista" type="button" data-action="view" data-value="list" aria-label="Vista de lista">${icons.list}</button>
                        </div>
                    </div>
                </div>

                <div class="catalogo-chips" data-zone="chips"></div>

                <button class="catalogo-filtros-boton" type="button" data-action="filters" aria-expanded="false" aria-controls="catalogo-filtros">
                    ${icons.filters} Filtros <span class="catalogo-filtros-total" data-zone="filters-total"></span>
                </button>

                <div class="catalogo-layout">
                    <aside class="catalogo-filtros" id="catalogo-filtros" aria-label="Filtros">
                        <div class="catalogo-filtros-cabecera">
                            <p class="catalogo-filtros-titulo">Filtros</p>
                            <button class="catalogo-filtros-cerrar" type="button" data-action="close-filters" aria-label="Cerrar filtros">${icons.close}</button>
                        </div>

                        <div class="catalogo-filtros-cuerpo">
                            <div data-zone="categories"></div>
                            <div data-zone="themes"></div>
                            ${price}
                            <div data-zone="materials"></div>
                            <div data-zone="colors"></div>
                            <div data-zone="sizes"></div>
                            ${rating}
                            ${stock}
                        </div>

                        <div class="catalogo-filtros-pie">
                            <button class="catalogo-aplicar" type="button" data-action="close-filters">Ver <span data-zone="apply-label">productos</span></button>
                        </div>
                    </aside>

                    <div class="catalogo-resultados">
                        <div class="catalogo-grid" data-zone="grid"></div>
                        <nav class="catalogo-paginacion" data-zone="pagination" aria-label="Paginación"></nav>
                    </div>
                </div>

            </div>
        </div>
        <div class="catalogo-fondo" data-action="close-filters" aria-hidden="true"></div>
    </section>
    `;
}

function errorTemplate() {
    return `
    <section class="catalogo">
        <div class="container-max">
            <div class="catalogo-vacio">
                <p class="catalogo-vacio-titulo">No pudimos cargar los productos</p>
                <p class="catalogo-vacio-texto">Revisa tu conexión e intenta de nuevo en unos minutos.</p>
            </div>
        </div>
    </section>
    `;
}

function checkboxGroup(title, type, names, counts, selected) {
    if (!names.length) return '';

    const checked = selected.map(normalize);

    return `
    <div class="catalogo-grupo" role="group" aria-labelledby="catalogo-t-${type}">
        <h2 class="catalogo-grupo-titulo" id="catalogo-t-${type}">${title}</h2>
        ${names.map((name) => {
            const total = counts.get(normalize(name)) || 0;
            const isChecked = checked.includes(normalize(name));
            return `
        <label class="catalogo-opcion${total === 0 && !isChecked ? ' sin-resultados' : ''}">
            <input type="checkbox" data-control="${type}" value="${escapar(name)}"${isChecked ? ' checked' : ''}>
            <span class="catalogo-opcion-texto">${escapar(name)}</span>
            <span class="catalogo-opcion-total">${total}</span>
        </label>`;
        }).join('')}
    </div>`;
}

function colorGroup(names, counts, selected) {
    if (!names.length) return '';

    const checked = selected.map(normalize);

    return `
    <div class="catalogo-grupo" role="group" aria-labelledby="catalogo-t-colores">
        <h2 class="catalogo-grupo-titulo" id="catalogo-t-colores">Color</h2>
        <div class="catalogo-colores">
            ${names.map((name) => {
                const total = counts.get(normalize(name)) || 0;
                const isChecked = checked.includes(normalize(name));
                const color = COLOR_SWATCHES[normalize(name)] ?? 'var(--neutro-200)';
                return `<button class="catalogo-color${total === 0 && !isChecked ? ' sin-resultados' : ''}" type="button" data-action="color" data-value="${escapar(name)}" style="--color: ${color}" aria-pressed="${isChecked}" aria-label="${escapar(capitalize(name))}" title="${escapar(capitalize(name))}"></button>`;
            }).join('')}
        </div>
    </div>`;
}

function sizeGroup(counts, selected) {
    return `
    <div class="catalogo-grupo" role="group" aria-labelledby="catalogo-t-tamanos">
        <h2 class="catalogo-grupo-titulo" id="catalogo-t-tamanos">Tamaño</h2>
        <div class="catalogo-tamanos">
            ${SIZES.map((size) => {
                const total = counts.get(size.id) || 0;
                const isSelected = selected.includes(size.id);
                return `<button class="catalogo-tamano${total === 0 && !isSelected ? ' sin-resultados' : ''}" type="button" data-action="size" data-value="${size.id}" aria-pressed="${isSelected}">${size.label}</button>`;
            }).join('')}
        </div>
    </div>`;
}

function chipsHTML(chips) {
    if (!chips.length) return '';

    return chips.map((chip) => `
        <span class="catalogo-chip">
            ${escapar(chip.text)}
            <button class="catalogo-chip-quitar" type="button" data-action="remove" data-type="${chip.type}" data-value="${escapar(chip.value)}" aria-label="Quitar filtro: ${escapar(chip.text)}">${icons.close}</button>
        </span>`).join('')
        + `<button class="catalogo-limpiar-todo" type="button" data-action="clear">Limpiar todo</button>`;
}

function paginationHTML(pageInfo) {
    if (pageInfo.totalPages <= 1) return '';

    const numbers = visiblePages(pageInfo.page, pageInfo.totalPages).map((n) => (n === '…'
        ? '<span class="catalogo-pagina-puntos" aria-hidden="true">…</span>'
        : `<button class="catalogo-pagina${n === pageInfo.page ? ' activa' : ''}" type="button" data-action="page" data-value="${n}" aria-label="Página ${n}"${n === pageInfo.page ? ' aria-current="page"' : ''}>${n}</button>`
    )).join('');

    return `
        <button class="catalogo-pagina" type="button" data-action="page" data-value="previous" aria-label="Página anterior"${pageInfo.page === 1 ? ' disabled' : ''}>${icons.previous}</button>
        ${numbers}
        <button class="catalogo-pagina" type="button" data-action="page" data-value="next" aria-label="Página siguiente"${pageInfo.page === pageInfo.totalPages ? ' disabled' : ''}>${icons.next}</button>
    `;
}

const emptyHTML = `
    <div class="catalogo-vacio">
        <p class="catalogo-vacio-titulo">No encontramos productos con esos filtros</p>
        <p class="catalogo-vacio-texto">Prueba quitando alguno o limpia todos para ver el catálogo completo.</p>
        <button class="catalogo-limpiar" type="button" data-action="clear">Limpiar filtros</button>
    </div>
`;

export async function renderCatalogo(selector) {
    const root = document.querySelector(selector);
    if (!root) return;

    let products;
    try {
        products = await cargarProductos();
    } catch (error) {
        console.error('Catálogo:', error);
        root.innerHTML = errorTemplate();
        return;
    }

    const universe = buildUniverse(products);
    const state = stateFromURL(window.location.search, universe);

    root.innerHTML = template(universe);

    const zone = (name) => root.querySelector(`[data-zone="${name}"]`);
    const sortSelect = root.querySelector('[data-control="sort"]');
    const stockSwitch = root.querySelector('[data-control="stock"]');
    const rangeBox = zone('range');
    const minInput = root.querySelector('[data-range="min"]');
    const maxInput = root.querySelector('[data-range="max"]');

    const activeChips = () => {
        const chips = [];
        state.categories.forEach((value) => chips.push({ type: 'categories', value, text: value }));
        state.themes.forEach((value) => chips.push({ type: 'themes', value, text: value }));

        if (state.priceMin != null || state.priceMax != null) {
            const text = state.priceMin != null && state.priceMax != null
                ? `${formatoPrecio.format(state.priceMin)} – ${formatoPrecio.format(state.priceMax)}`
                : state.priceMax != null
                    ? `Hasta ${formatoPrecio.format(state.priceMax)}`
                    : `Desde ${formatoPrecio.format(state.priceMin)}`;
            chips.push({ type: 'price', value: '', text });
        }

        state.materials.forEach((value) => chips.push({ type: 'materials', value, text: value }));
        state.colors.forEach((value) => chips.push({ type: 'colors', value, text: capitalize(value) }));
        state.sizes.forEach((id) => chips.push({ type: 'sizes', value: id, text: SIZES.find((size) => size.id === id).label }));
        if (state.rating) chips.push({ type: 'rating', value: '', text: `${state.rating}★ o más` });
        if (state.inStockOnly) chips.push({ type: 'stock', value: '', text: 'En stock' });
        if (state.collection) chips.push({ type: 'collection', value: '', text: COLLECTION_LABELS[state.collection] ?? capitalize(state.collection) });
        if (state.query) chips.push({ type: 'query', value: '', text: `Búsqueda: ${state.query}` });
        return chips;
    };

    const syncControls = (filterCount) => {
        sortSelect.value = state.sort;
        stockSwitch.checked = state.inStockOnly;

        root.querySelectorAll('[data-action="view"]').forEach((button) => {
            const isActive = button.dataset.value === state.view;
            button.classList.toggle('activa', isActive);
            button.setAttribute('aria-pressed', isActive);
        });

        root.querySelectorAll('[data-control="rating"]').forEach((radio) => {
            radio.checked = Number(radio.value) === state.rating;
        });

        if (minInput) {
            const min = state.priceMin ?? 0;
            const max = state.priceMax ?? universe.priceCap;
            minInput.value = min;
            maxInput.value = max;
            minInput.style.zIndex = min >= universe.priceCap / 2 ? 3 : 1;
            maxInput.style.zIndex = 2;
            rangeBox.style.setProperty('--min', `${(min / universe.priceCap) * 100}%`);
            rangeBox.style.setProperty('--max', `${(max / universe.priceCap) * 100}%`);
            root.querySelector('[data-value="min"]').textContent = formatoPrecio.format(min);
            root.querySelector('[data-value="max"]').textContent = formatoPrecio.format(max);
        }

        zone('filters-total').textContent = filterCount ? `(${filterCount})` : '';
    };

    const filtersPanel = root.querySelector('#catalogo-filtros');
    const filtersButton = root.querySelector('[data-action="filters"]');
    const mobile = window.matchMedia(MOBILE_QUERY);

    const setFilters = (open) => {
        const isOpen = open && mobile.matches;
        filtersPanel.classList.toggle('abierto', isOpen);
        filtersButton.setAttribute('aria-expanded', String(isOpen));
        root.classList.toggle('filtros-abiertos', isOpen);
        document.body.classList.toggle('catalogo-bloqueado', isOpen);

        if (isOpen) {
            filtersPanel.setAttribute('role', 'dialog');
            filtersPanel.setAttribute('aria-modal', 'true');
            filtersPanel.querySelector('.catalogo-filtros-cerrar').focus();
        } else {
            filtersPanel.removeAttribute('role');
            filtersPanel.removeAttribute('aria-modal');
        }
    };

    const closeFilters = () => {
        if (!filtersPanel.classList.contains('abierto')) return;
        setFilters(false);
        filtersButton.focus();
    };

    const updateSEO = () => {
        const hasQuery = window.location.search.length > 1;

        let robots = document.head.querySelector('meta[name="robots"][data-catalogo]');
        if (hasQuery) {
            if (!robots) {
                robots = document.createElement('meta');
                robots.name = 'robots';
                robots.dataset.catalogo = 'true';
                document.head.appendChild(robots);
            }
            robots.content = 'noindex, follow';
        } else if (robots) {
            robots.remove();
        }

        let canonical = document.head.querySelector('link[rel="canonical"]');
        if (!canonical) {
            canonical = document.createElement('link');
            canonical.rel = 'canonical';
            document.head.appendChild(canonical);
        }
        canonical.href = `${window.location.origin}${window.location.pathname}`;
    };

    const idOf = (el) => `${el.dataset.control || ''}|${el.dataset.action || ''}|${el.dataset.type || ''}|${el.value || el.dataset.value || ''}`;
    const rememberFocus = () => {
        const active = document.activeElement;
        return active && root.contains(active) && (active.dataset.control || active.dataset.action) ? idOf(active) : null;
    };
    const restoreFocus = (id) => {
        if (!id) return;
        const target = [...root.querySelectorAll('[data-control],[data-action]')].find((el) => idOf(el) === id);
        if (target && document.activeElement !== target) target.focus();
    };

    let urlTimer;
    const saveURL = () => {
        clearTimeout(urlTimer);
        urlTimer = setTimeout(() => {
            try {
                const query = stateToURL(state);
                window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`);
                updateSEO();
            } catch (error) {
                return;
            }
        }, 200);
    };

    function paint({ url = true } = {}) {
        const filtered = sortProducts(filterProducts(products, state), state.sort);
        const pageInfo = paginate(filtered, state.page, PAGE_SIZE);
        state.page = pageInfo.page;

        const focus = rememberFocus();
        const chips = activeChips();
        const counts = countOptions(products, state);

        zone('count').textContent = pageInfo.total === 0
            ? 'No hay productos con estos filtros'
            : `Mostrando ${pageInfo.items.length} de ${pageInfo.total} ${pageInfo.total === 1 ? 'producto' : 'productos'}`;

        zone('chips').innerHTML = chipsHTML(chips);

        zone('categories').innerHTML = checkboxGroup('Categoría', 'categories', universe.categories, counts.categories, state.categories);
        zone('themes').innerHTML = checkboxGroup('Temática', 'themes', universe.themes, counts.themes, state.themes);
        zone('materials').innerHTML = checkboxGroup('Material', 'materials', universe.materials, counts.materials, state.materials);
        zone('colors').innerHTML = colorGroup(universe.colors, counts.colors, state.colors);
        zone('sizes').innerHTML = universe.hasSizes ? sizeGroup(counts.sizes, state.sizes) : '';

        const grid = zone('grid');
        grid.classList.toggle('vista-lista', state.view === 'list');
        grid.innerHTML = pageInfo.items.length ? pageInfo.items.map(renderCard).join('') : emptyHTML;

        zone('pagination').innerHTML = paginationHTML(pageInfo);

        zone('apply-label').textContent = pageInfo.total === 0
            ? 'productos'
            : `${pageInfo.total} ${pageInfo.total === 1 ? 'producto' : 'productos'}`;

        syncControls(chips.length);
        restoreFocus(focus);
        if (url) saveURL();
    }

    const change = (changes) => {
        Object.assign(state, changes, { page: 1 });
        paint();
    };

    const toggle = (list, value) => (list.some((item) => normalize(item) === normalize(value))
        ? list.filter((item) => normalize(item) !== normalize(value))
        : [...list, value]);

    const remove = (type, value) => {
        if (['categories', 'themes', 'materials', 'colors', 'sizes'].includes(type)) {
            change({ [type]: state[type].filter((item) => normalize(item) !== normalize(value)) });
        } else if (type === 'price') {
            change({ priceMin: null, priceMax: null });
        } else if (type === 'rating') {
            change({ rating: 0 });
        } else if (type === 'stock') {
            change({ inStockOnly: false });
        } else if (type === 'collection') {
            change({ collection: '' });
        } else if (type === 'query') {
            change({ query: '' });
        }
    };

    const clear = () => change({
        categories: [], themes: [], materials: [], colors: [], sizes: [],
        priceMin: null, priceMax: null, rating: 0, inStockOnly: false,
        collection: '', query: '',
    });

    const goToPage = (value) => {
        state.page = value === 'previous' ? state.page - 1 : value === 'next' ? state.page + 1 : Number(value);
        paint();
        zone('grid').closest('.catalogo-layout').scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    };

    root.addEventListener('click', (event) => {
        const el = event.target.closest('[data-action]');
        if (!el || !root.contains(el)) return;

        const { action, type, value } = el.dataset;

        if (action === 'remove') remove(type, value);
        else if (action === 'clear') clear();
        else if (action === 'page') goToPage(value);
        else if (action === 'color') change({ colors: toggle(state.colors, value) });
        else if (action === 'size') change({ sizes: toggle(state.sizes, value) });
        else if (action === 'view') { state.view = value; paint(); }
        else if (action === 'filters') setFilters(!filtersPanel.classList.contains('abierto'));
        else if (action === 'close-filters') closeFilters();
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') closeFilters();
    });

    mobile.addEventListener('change', () => setFilters(false));

    root.addEventListener('change', (event) => {
        const control = event.target.dataset.control;
        if (!control) return;

        if (control === 'categories' || control === 'themes' || control === 'materials') {
            const checked = [...root.querySelectorAll(`[data-control="${control}"]:checked`)].map((input) => input.value);
            change({ [control]: checked });
        } else if (control === 'rating') {
            change({ rating: Number(event.target.value) });
        } else if (control === 'stock') {
            change({ inStockOnly: event.target.checked });
        } else if (control === 'sort') {
            change({ sort: event.target.value });
        }
    });

    root.addEventListener('input', (event) => {
        const input = event.target;
        if (!input.matches('[data-range]')) return;

        let min = Number(minInput.value);
        let max = Number(maxInput.value);

        if (input === minInput && min > max) min = max;
        if (input === maxInput && max < min) max = min;

        change({
            priceMin: min > 0 ? min : null,
            priceMax: max < universe.priceCap ? max : null,
        });
    });

    paint({ url: false });
    updateSEO();
}
