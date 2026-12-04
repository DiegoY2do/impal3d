import { cargarProductos } from '../../api/productos.js';
import { renderCard } from './cards.js';

const iconoPrev = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>`;
const iconoNext = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>`;

const formatoFecha = new Intl.DateTimeFormat('es-MX', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: 'numeric',
    minute: '2-digit',
});

function fechaDeProducto(producto) {
    const valor = producto.offerEndsAt ?? null;
    if (!valor) return null;
    const fecha = new Date(valor);
    return isNaN(fecha) ? null : fecha;
}

function fechaValida(valor) {
    if (!valor) return null;
    const fecha = new Date(valor);
    return isNaN(fecha) ? null : fecha;
}

function textoFin(fecha) {
    return `Termina el ${formatoFecha.format(fecha)}`;
}

function bloqueCuenta(fin) {
    if (!fin) return '';
    return `
        <div class="ofertas-cuenta-bloque">
            <div class="ofertas-cuenta" role="timer" aria-label="Tiempo restante de la oferta">
                <div class="ofertas-cuenta-item">
                    <span class="ofertas-cuenta-valor" data-unidad="dias">00</span>
                    <span class="ofertas-cuenta-label">Días</span>
                </div>
                <div class="ofertas-cuenta-item">
                    <span class="ofertas-cuenta-valor" data-unidad="horas">00</span>
                    <span class="ofertas-cuenta-label">Horas</span>
                </div>
                <div class="ofertas-cuenta-item">
                    <span class="ofertas-cuenta-valor" data-unidad="min">00</span>
                    <span class="ofertas-cuenta-label">Min</span>
                </div>
                <div class="ofertas-cuenta-item">
                    <span class="ofertas-cuenta-valor" data-unidad="seg">00</span>
                    <span class="ofertas-cuenta-label">Seg</span>
                </div>
            </div>
            <p class="ofertas-fin">${textoFin(fin)}</p>
        </div>
    `;
}

function plantilla(productos, fin, { titulo, texto, enlace }) {
    return `
        <section class="slider-ofertas" aria-labelledby="ofertas-titulo">
            <div class="container-max">
                <div class="container-ofertas">

                    <div class="ofertas-banner">
                        <span class="ofertas-badge">Ofertas</span>
                        <h2 class="ofertas-titulo" id="ofertas-titulo">${titulo}</h2>
                        <p class="ofertas-texto">${texto}</p>
                        ${bloqueCuenta(fin)}
                        <a class="ofertas-boton" href="${enlace}">Ver todas las ofertas</a>
                    </div>

                    <div class="ofertas-slider">
                        <div class="ofertas-controles">
                            <button class="ofertas-flecha ofertas-flecha-prev" type="button" aria-label="Anterior">${iconoPrev}</button>
                            <button class="ofertas-flecha ofertas-flecha-next" type="button" aria-label="Siguiente">${iconoNext}</button>
                        </div>
                        <div class="ofertas-track" role="group" aria-roledescription="carrusel" aria-label="Productos en oferta">
                            ${productos.map(renderCard).join('')}
                        </div>
                    </div>

                </div>
            </div>
        </section>
    `;
}

function initCuenta(contenedor, fin) {
    const cuenta = contenedor.querySelector('.ofertas-cuenta');
    if (!cuenta || !fin) return;

    const valores = {
        dias: cuenta.querySelector('[data-unidad="dias"]'),
        horas: cuenta.querySelector('[data-unidad="horas"]'),
        min: cuenta.querySelector('[data-unidad="min"]'),
        seg: cuenta.querySelector('[data-unidad="seg"]'),
    };

    const dosDigitos = (n) => String(n).padStart(2, '0');

    const actualizar = () => {
        if (!cuenta.isConnected) {
            clearInterval(reloj);
            return;
        }

        const total = Math.floor(Math.max(0, fin - new Date()) / 1000);

        valores.dias.textContent = dosDigitos(Math.floor(total / 86400));
        valores.horas.textContent = dosDigitos(Math.floor((total % 86400) / 3600));
        valores.min.textContent = dosDigitos(Math.floor((total % 3600) / 60));
        valores.seg.textContent = dosDigitos(total % 60);

        if (total === 0) {
            clearInterval(reloj);
            contenedor.innerHTML = '';
        }
    };

    const reloj = setInterval(actualizar, 1000);
    actualizar();
}

function initCarrusel(contenedor) {
    const track = contenedor.querySelector('.ofertas-track');
    const prev = contenedor.querySelector('.ofertas-flecha-prev');
    const next = contenedor.querySelector('.ofertas-flecha-next');
    const primeraCard = track.querySelector('.card');

    if (!primeraCard) return;

    const paso = () => {
        const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
        return primeraCard.offsetWidth + gap;
    };

    const actualizarFlechas = () => {
        const max = track.scrollWidth - track.clientWidth;
        prev.disabled = track.scrollLeft <= 1;
        next.disabled = track.scrollLeft >= max - 1;
    };

    prev.addEventListener('click', () => track.scrollBy({ left: -paso(), behavior: 'smooth' }));
    next.addEventListener('click', () => track.scrollBy({ left: paso(), behavior: 'smooth' }));

    track.addEventListener('scroll', actualizarFlechas, { passive: true });
    window.addEventListener('resize', actualizarFlechas);

    actualizarFlechas();
}

function initArrastre(track) {
    const fino = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!fino.matches) return;

    let activo = false;
    let arrastrando = false;
    let inicioX = 0;
    let inicioScroll = 0;

    track.addEventListener('pointerdown', (evento) => {
        if (evento.pointerType !== 'mouse' || evento.button !== 0) return;
        if (evento.target.closest('button')) return;
        activo = true;
        arrastrando = false;
        inicioX = evento.clientX;
        inicioScroll = track.scrollLeft;
    });

    track.addEventListener('pointermove', (evento) => {
        if (!activo) return;
        const delta = evento.clientX - inicioX;

        if (!arrastrando && Math.abs(delta) > 6) {
            arrastrando = true;
            track.classList.add('is-arrastrando');
            track.setPointerCapture(evento.pointerId);
        }

        if (arrastrando) track.scrollLeft = inicioScroll - delta;
    });

    const soltar = (evento) => {
        if (!activo) return;
        activo = false;
        if (!arrastrando) return;

        track.classList.remove('is-arrastrando');
        if (track.hasPointerCapture(evento.pointerId)) track.releasePointerCapture(evento.pointerId);
        window.setTimeout(() => { arrastrando = false; }, 0);
    };

    track.addEventListener('pointerup', soltar);
    track.addEventListener('pointercancel', soltar);

    track.addEventListener('click', (evento) => {
        if (!arrastrando) return;
        evento.preventDefault();
        evento.stopPropagation();
    }, true);
}

export async function renderSliderOfertas(selector, tag = 'ofertas', {
    titulo = 'Ofertas en figuras y llaveros',
    texto = 'Descuentos por tiempo limitado en piezas seleccionadas.',
    enlace = 'productos.html?coleccion=ofertas',
    fechaFin = null,
} = {}) {
    const contenedor = document.querySelector(selector);
    if (!contenedor) return;

    const ahora = new Date();
    const productos = await cargarProductos();

    const vigentes = productos
        .filter((p) => p.collections?.includes(tag))
        .filter((p) => {
            const fecha = fechaDeProducto(p);
            return !fecha || fecha > ahora;
        });

    if (!vigentes.length) {
        contenedor.innerHTML = '';
        return;
    }

    const fechasProductos = vigentes.map(fechaDeProducto).filter(Boolean);
    const fechaManual = fechaValida(fechaFin);
    const candidatas = fechaManual ? [fechaManual, ...fechasProductos] : fechasProductos;
    const fin = candidatas.length ? new Date(Math.min(...candidatas)) : null;

    if (fin && fin <= ahora) {
        contenedor.innerHTML = '';
        return;
    }

    contenedor.innerHTML = plantilla(vigentes, fin, { titulo, texto, enlace });
    initCuenta(contenedor, fin);
    initCarrusel(contenedor);
    initArrastre(contenedor.querySelector('.ofertas-track'));
}
