import { MAX_POR_PRODUCTO, cantidadDe, cambiarCantidad, nombreVariante, quitar } from './carrito-store.js';
import { escapar } from './util.js';

export const ICONOS = {
    bolsa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="8" width="15" height="12.5" rx="2"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
    camion: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6.5h11v9H3z"/><path d="M14 9.5h4l3 3.2v2.8h-7"/><circle cx="7.5" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/></svg>',
    cerrar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
};

export const plural = (n, singular, pluralTexto) => `${n} ${n === 1 ? singular : pluralTexto}`;

export function nombreLinea(linea) {
    const variante = linea.variante ? nombreVariante(linea.variante) : '';
    return variante ? `${linea.producto.name} · ${variante}` : linea.producto.name;
}

export const atributoVariante = (linea) => (linea.variantId === null || linea.variantId === undefined ? '' : ` data-variante="${linea.variantId}"`);

const varianteDe = (elemento) => (elemento.dataset.variante ? Number(elemento.dataset.variante) : null);

export function htmlCantidad(linea) {
    const nombre = escapar(nombreLinea(linea));
    const variante = atributoVariante(linea);
    return `
        <div class="cantidad">
            <button type="button" class="cantidad-btn" data-accion="menos" data-id="${linea.id}"${variante} data-nombre="${nombre}" aria-label="Disminuir cantidad de ${nombre}" ${linea.cantidad <= 1 ? 'disabled' : ''}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 12h12"/></svg>
            </button>
            <input class="cantidad-input" type="number" inputmode="numeric" min="1" max="${MAX_POR_PRODUCTO}" value="${linea.cantidad}" data-id="${linea.id}"${variante} data-nombre="${nombre}" aria-label="Cantidad de ${nombre}">
            <button type="button" class="cantidad-btn" data-accion="mas" data-id="${linea.id}"${variante} data-nombre="${nombre}" aria-label="Aumentar cantidad de ${nombre}" ${linea.cantidad >= MAX_POR_PRODUCTO ? 'disabled' : ''}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg>
            </button>
        </div>`;
}

let regionAnuncios;

export function anunciar(texto) {
    if (!regionAnuncios) {
        regionAnuncios = document.createElement('div');
        regionAnuncios.className = 'carrito-solo-lectura';
        regionAnuncios.setAttribute('role', 'status');
        regionAnuncios.setAttribute('aria-live', 'polite');
        document.body.append(regionAnuncios);
    }
    regionAnuncios.textContent = '';
    setTimeout(() => {
        regionAnuncios.textContent = texto;
    }, 50);
}

export function enlazarLineas(raiz) {
    raiz.addEventListener('click', (evento) => {
        const boton = evento.target.closest('[data-accion]');
        if (!boton || !raiz.contains(boton)) return;

        const id = Number(boton.dataset.id);
        const variantId = varianteDe(boton);
        const nombre = boton.dataset.nombre ?? '';

        if (boton.dataset.accion === 'mas') {
            cambiarCantidad(id, cantidadDe(id, variantId) + 1, variantId);
            anunciar(`${nombre}: ${cantidadDe(id, variantId)} en total`);
        }

        if (boton.dataset.accion === 'menos') {
            cambiarCantidad(id, cantidadDe(id, variantId) - 1, variantId);
            anunciar(`${nombre}: ${cantidadDe(id, variantId)} en total`);
        }

        if (boton.dataset.accion === 'quitar') {
            quitar(id, variantId);
            anunciar(`${nombre} eliminado`);
        }
    });

    raiz.addEventListener('change', (evento) => {
        const campo = evento.target.closest('.cantidad-input');
        if (!campo || !raiz.contains(campo)) return;

        const id = Number(campo.dataset.id);
        const variantId = varianteDe(campo);
        const valor = parseInt(campo.value, 10);

        if (Number.isNaN(valor)) {
            campo.value = cantidadDe(id, variantId);
            return;
        }

        cambiarCantidad(id, valor, variantId);
        anunciar(`${campo.dataset.nombre ?? ''}: ${cantidadDe(id, variantId)} en total`);
    });
}

export function recordarFoco() {
    const activo = document.activeElement;
    if (!activo || !activo.dataset || !activo.dataset.id) return null;
    return {
        id: activo.dataset.id,
        variante: activo.dataset.variante ?? null,
        accion: activo.dataset.accion ?? null,
        esCampo: activo.classList.contains('cantidad-input'),
    };
}

export function restaurarFoco(raiz, foco) {
    if (!foco) return;
    const linea = `[data-id="${foco.id}"]${foco.variante ? `[data-variante="${foco.variante}"]` : ':not([data-variante])'}`;
    const selector = foco.esCampo
        ? `.cantidad-input${linea}`
        : `[data-accion="${foco.accion}"]${linea}`;
    const objetivo = raiz.querySelector(selector);
    const disponible = objetivo && !objetivo.disabled ? objetivo : raiz.querySelector(`.cantidad-input${linea}`);
    disponible?.focus();
}