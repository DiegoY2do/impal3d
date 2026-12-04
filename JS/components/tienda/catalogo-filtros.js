export const PAGE_SIZE = 9;
export const PRICE_STEP = 10;
export const RATING_OPTIONS = [4, 3];

export const SORT_OPTIONS = [
    { id: 'relevance', label: 'Relevancia' },
    { id: 'price-asc', label: 'Precio: menor a mayor' },
    { id: 'price-desc', label: 'Precio: mayor a menor' },
    { id: 'rating', label: 'Mejor calificados' },
    { id: 'newest', label: 'Más nuevos' },
];

export const SIZES = [
    { id: 'small', label: 'Chico', upTo: 10 },
    { id: 'medium', label: 'Mediano', upTo: 20 },
    { id: 'large', label: 'Grande', upTo: Infinity },
];

export const COLLECTION_LABELS = {
    destacados: 'Destacados',
    ofertas: 'Ofertas',
    vendidos: 'Más vendidos',
};

export const normalize = (text) =>
    (text == null ? '' : String(text)).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

export const finalPrice = (product) =>
    Number(product.discount) > 0
        ? Math.round(product.price * (100 - Number(product.discount)) / 100)
        : product.price;

const toList = (value) => (value == null ? [] : Array.isArray(value) ? value : [value]);

export const materialsOf = (product) => toList(product.material).map(normalize).filter(Boolean);
export const colorsOf = (product) => toList(product.colors).map(normalize).filter(Boolean);
export const themesOf = (product) => toList(product.theme).map(normalize).filter(Boolean);

export function sizeOf(product) {
    const cm = parseFloat(product.size);
    if (Number.isNaN(cm)) return null;
    return SIZES.find((size) => cm < size.upTo).id;
}

export const searchTextOf = (product) => normalize([
    product.name,
    product.description,
    product.shortDescription,
    product.category,
    ...toList(product.theme),
    ...toList(product.material),
].filter(Boolean).join(' '));

const unique = (list) => [...new Set(list)];

export function initialState() {
    return {
        categories: [],
        themes: [],
        priceMin: null,
        priceMax: null,
        materials: [],
        colors: [],
        sizes: [],
        rating: 0,
        inStockOnly: false,
        collection: '',
        query: '',
        sort: 'relevance',
        view: 'grid',
        page: 1,
    };
}

export function buildUniverse(products) {
    const distinct = (valuesOf) => {
        const map = new Map();
        products.forEach((product) => {
            valuesOf(product).forEach((value) => {
                if (value === null || value === undefined) return;
                const name = String(value).trim();
                if (name && !map.has(normalize(name))) map.set(normalize(name), name);
            });
        });
        return [...map.values()];
    };

    const prices = products.map(finalPrice).filter(Number.isFinite);
    const highest = prices.length ? Math.max(...prices) : 0;

    return {
        categories: distinct((product) => [product.category]),
        themes: distinct((product) => toList(product.theme)),
        materials: distinct((product) => toList(product.material)),
        colors: distinct((product) => toList(product.colors)),
        collections: distinct((product) => toList(product.collections)),
        hasSizes: products.some((product) => sizeOf(product)),
        priceCap: Math.max(50, Math.ceil(highest / 50) * 50),
    };
}

export function filterProducts(products, state, skip = null) {
    const categories = state.categories.map(normalize);
    const themes = state.themes.map(normalize);
    const materials = state.materials.map(normalize);
    const colors = state.colors.map(normalize);

    return products.filter((product) => {
        if (skip !== 'categories' && categories.length && !categories.includes(normalize(product.category))) return false;
        if (skip !== 'themes' && themes.length && !themesOf(product).some((theme) => themes.includes(theme))) return false;
        if (skip !== 'materials' && materials.length && !materialsOf(product).some((material) => materials.includes(material))) return false;
        if (skip !== 'colors' && colors.length && !colorsOf(product).some((color) => colors.includes(color))) return false;
        if (skip !== 'sizes' && state.sizes.length && !state.sizes.includes(sizeOf(product))) return false;

        const price = finalPrice(product);
        if (state.priceMin != null && price < state.priceMin) return false;
        if (state.priceMax != null && price > state.priceMax) return false;

        if (state.rating && !(Number(product.rating) >= state.rating)) return false;
        if (state.inStockOnly && product.soldOut) return false;

        if (state.collection && !toList(product.collections).map(normalize).includes(normalize(state.collection))) return false;

        if (state.query) {
            const haystack = searchTextOf(product);
            if (!normalize(state.query).split(/\s+/).every((term) => haystack.includes(term))) return false;
        }

        return true;
    });
}

export function countOptions(products, state) {
    const count = (skip, keysOf) => {
        const counts = new Map();
        filterProducts(products, state, skip).forEach((product) => {
            keysOf(product).forEach((key) => counts.set(key, (counts.get(key) || 0) + 1));
        });
        return counts;
    };

    return {
        categories: count('categories', (product) => [normalize(product.category)]),
        themes: count('themes', themesOf),
        materials: count('materials', materialsOf),
        colors: count('colors', colorsOf),
        sizes: count('sizes', (product) => [sizeOf(product)].filter(Boolean)),
    };
}

export function sortProducts(products, sort) {
    const list = products.map((product, index) => ({ product, index }));
    const ratingOf = (product) => (Number.isFinite(Number(product.rating)) && product.rating != null ? Number(product.rating) : -1);

    const compare = {
        'price-asc': (a, b) => finalPrice(a.product) - finalPrice(b.product),
        'price-desc': (a, b) => finalPrice(b.product) - finalPrice(a.product),
        rating: (a, b) => ratingOf(b.product) - ratingOf(a.product) || (Number(b.product.reviewCount) || 0) - (Number(a.product.reviewCount) || 0),
        newest: (a, b) => Number(Boolean(b.product.isNew)) - Number(Boolean(a.product.isNew)),
    }[sort];

    if (compare) list.sort((a, b) => compare(a, b) || a.index - b.index);
    return list.map((item) => item.product);
}

export function paginate(products, page, pageSize = PAGE_SIZE) {
    const total = products.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const current = Math.min(Math.max(1, Math.trunc(page) || 1), totalPages);
    const start = (current - 1) * pageSize;
    return { items: products.slice(start, start + pageSize), page: current, totalPages, total };
}

export function visiblePages(current, total) {
    if (total <= 1) return [];

    const set = new Set([1, total, current - 1, current, current + 1]);
    if (current <= 3) { set.add(2); set.add(3); }
    if (current >= total - 2) { set.add(total - 1); set.add(total - 2); }

    const numbers = [...set].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
    const output = [];

    numbers.forEach((n, index) => {
        if (index > 0) {
            const gap = n - numbers[index - 1];
            if (gap === 2) output.push(n - 1);
            else if (gap > 2) output.push('…');
        }
        output.push(n);
    });

    return output;
}

export function stateFromURL(search, universe) {
    const query = new URLSearchParams(search);
    const state = initialState();

    const pick = (param, valid) => unique(
        query.getAll(param)
            .map((value) => valid.find((item) => normalize(item) === normalize(value)))
            .filter(Boolean)
    );

    state.categories = pick('category', universe.categories);
    state.themes = pick('theme', universe.themes);
    state.materials = pick('material', universe.materials);
    state.colors = pick('color', universe.colors);
    state.sizes = unique(query.getAll('size').filter((id) => SIZES.some((size) => size.id === id)));

    const toNumber = (value) => (value === null || value.trim() === '' || !Number.isFinite(Number(value)) ? null : Number(value));
    let min = toNumber(query.get('min'));
    let max = toNumber(query.get('max'));
    if (min != null && max != null && min > max) [min, max] = [max, min];
    state.priceMin = min != null && min > 0 ? Math.min(min, universe.priceCap) : null;
    state.priceMax = max != null && max < universe.priceCap ? Math.max(max, 0) : null;

    const rating = Number(query.get('rating'));
    state.rating = RATING_OPTIONS.includes(rating) ? rating : 0;

    state.inStockOnly = query.get('stock') === '1';

    state.collection = pick('collection', universe.collections)[0] ?? '';
    state.query = (query.get('q') ?? '').trim().slice(0, 80);

    const sort = query.get('sort');
    if (SORT_OPTIONS.some((option) => option.id === sort)) state.sort = sort;

    if (query.get('view') === 'list') state.view = 'list';

    const page = parseInt(query.get('page'), 10);
    if (page > 1) state.page = page;

    return state;
}

export function stateToURL(state) {
    const query = new URLSearchParams();

    state.categories.forEach((value) => query.append('category', value));
    state.themes.forEach((value) => query.append('theme', value));
    state.materials.forEach((value) => query.append('material', value));
    state.colors.forEach((value) => query.append('color', value));
    state.sizes.forEach((value) => query.append('size', value));
    if (state.priceMin != null) query.set('min', state.priceMin);
    if (state.priceMax != null) query.set('max', state.priceMax);
    if (state.rating) query.set('rating', state.rating);
    if (state.inStockOnly) query.set('stock', '1');
    if (state.collection) query.set('collection', state.collection);
    if (state.query) query.set('q', state.query);
    if (state.sort !== 'relevance') query.set('sort', state.sort);
    if (state.view === 'list') query.set('view', 'list');
    if (state.page > 1) query.set('page', state.page);

    return query.toString();
}
