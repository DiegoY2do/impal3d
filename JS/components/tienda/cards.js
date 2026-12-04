import { formatoPrecio } from '../../core/util.js';
import { alternarFavorito, esFavorito } from '../../core/favoritos.js';

const heartIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`;

const bagIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`;

const starIcon = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>`;

function etiquetaFavorito(nombre, activo) {
    return activo ? `Quitar ${nombre} de favoritos` : `Agregar ${nombre} a favoritos`;
}

function alternarBoton(boton) {
    const id = String(boton.dataset.id);
    const activo = alternarFavorito(id);

    document.querySelectorAll('.card-fav').forEach((otro) => {
        if (String(otro.dataset.id) !== id) return;
        const nombre = otro.dataset.nombre ?? '';
        otro.setAttribute('aria-pressed', String(activo));
        otro.setAttribute('aria-label', etiquetaFavorito(nombre, activo));
    });

    if (activo) {
        boton.classList.remove('is-pop');
        void boton.offsetWidth;
        boton.classList.add('is-pop');
        boton.addEventListener('animationend', () => boton.classList.remove('is-pop'), { once: true });
    }
}

if (typeof document !== 'undefined' && !window.__favoritosListo) {
    window.__favoritosListo = true;
    document.addEventListener('click', (evento) => {
        const boton = evento.target.closest('.card-fav');
        if (!boton) return;
        evento.preventDefault();
        alternarBoton(boton);
    });
}

function shorten(text, limit = 110) {
    const clean = (text ?? '').replace(/\s+/g, ' ').trim();
    if (clean.length <= limit) return clean;
    const cut = clean.slice(0, limit);
    return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[.,;:\s]+$/, '')}…`;
}

export function renderCard(product) {
    const images = product.images ?? (product.image ? [product.image] : []);
    const [mainImage, hoverImage] = images;
    const name = product.name.replaceAll('"', '&quot;');
    const alt = (product.alt ?? `${product.name}${product.category ? ` – ${product.category}` : ''}`).replaceAll('"', '&quot;');
    const marcado = esFavorito(product.id);
    const description = shorten(product.shortDescription ?? product.description);

    const discount = Number(product.discount) > 0 ? Number(product.discount) : 0;
    const finalPrice = discount
        ? Math.round(product.price * (100 - discount) / 100)
        : product.price;

    const badges = product.soldOut
        ? '<span class="card-etiqueta card-etiqueta-agotado">Agotado</span>'
        : [
            discount ? `<span class="card-etiqueta card-etiqueta-descuento">-${discount}%</span>` : '',
            product.isNew ? '<span class="card-etiqueta">Nuevo</span>' : '',
        ].join('');

    const rating = Number(product.rating) > 0
        ? `<p class="card-rating">
               ${starIcon}
               <span class="card-rating-valor">${Number(product.rating).toFixed(1)}</span>
               ${Number(product.reviewCount) > 0 ? `<span class="card-rating-total">(${product.reviewCount})</span>` : ''}
           </p>`
        : '';

    return `
        <article class="card">
            <div class="card-media">
                ${badges ? `<div class="card-etiquetas">${badges}</div>` : ''}
                <img class="card-imagen" src="${mainImage ?? ''}" alt="${alt}" width="600" height="600" loading="lazy" decoding="async" draggable="false">
                ${hoverImage ? `<img class="card-imagen card-imagen-hover" src="${hoverImage}" alt="" width="600" height="600" loading="lazy" decoding="async" draggable="false" aria-hidden="true">` : ''}
                <button class="card-fav" type="button" data-id="${product.id}" data-nombre="${name}" aria-pressed="${marcado}" aria-label="${etiquetaFavorito(name, marcado)}">
                    ${heartIcon}
                </button>
                ${product.category ? `<span class="card-categoria">${product.category}</span>` : ''}
            </div>

            <div class="card-info">
                <h3 class="card-nombre">
                    <a class="card-enlace" href="producto.html?id=${product.id}">${product.name}</a>
                </h3>
                ${description ? `<p class="card-descripcion">${description}</p>` : ''}
                <div class="card-pie">
                    <div class="card-precio-bloque">
                        <div class="card-precios">
                            <p class="card-precio">${formatoPrecio.format(finalPrice)}</p>
                            ${discount ? `<s class="card-precio-anterior">${formatoPrecio.format(product.price)}</s>` : ''}
                        </div>
                        ${rating}
                    </div>
                    <button class="card-carrito" type="button" data-id="${product.id}" aria-label="${product.soldOut ? 'Agotado' : 'Agregar a la bolsa'}: ${name}" ${product.soldOut ? 'disabled' : ''}>
                        ${bagIcon}
                        <span class="card-carrito-texto">${product.soldOut ? 'Agotado' : 'Agregar'}</span>
                    </button>
                </div>
            </div>
        </article>
    `;
}
