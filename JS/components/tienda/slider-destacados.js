import { cargarProductos } from '../../api/productos.js';
import { renderCard } from './cards.js';

const iconoPrev = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>`;
const iconoNext = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>`;

function plantillaFiltros(temas, tag) {
    if (temas.length < 2) return '';

    const botones = ['Todos', ...temas].map((tema, indice) => `
        <button class="destacados-filtro${indice === 0 ? ' is-activo' : ''}" type="button" data-tema="${indice === 0 ? '' : tema}" aria-pressed="${indice === 0}">${tema}</button>
    `).join('');

    return `
        <div class="destacados-filtros" role="group" aria-label="Filtrar por tema" id="destacados-filtros-${tag}">
            ${botones}
        </div>
        <p class="destacados-estado" role="status" aria-live="polite"></p>
    `;
}

function plantilla(productos, temas, { titulo, subtitulo, enlace }, tag) {
    const idTitulo = `destacados-titulo-${tag}`;

    return `
    <section class="slider-destacados" aria-labelledby="${idTitulo}">
        <div class="container-max">
            <div class="container-destacados">

                <div class="destacados-header">
                    <div class="destacados-text">
                        <h2 id="${idTitulo}">${titulo}</h2>
                        <p>${subtitulo}</p>
                    </div>

                    <div class="destacados-controles">
                        <a class="destacados-ver-todos" href="${enlace}">Ver todos</a>
                        <button class="destacados-flecha destacados-flecha-prev" type="button" aria-label="Anterior">${iconoPrev}</button>
                        <button class="destacados-flecha destacados-flecha-next" type="button" aria-label="Siguiente">${iconoNext}</button>
                    </div>
                </div>

                ${plantillaFiltros(temas, tag)}

                <div class="destacados-track" role="group" aria-roledescription="carrusel" aria-label="${titulo}">
                    ${productos.map(renderCard).join('')}
                </div>

            </div>
        </div>
    </section>
    `;
}

function initFlechas(track, prev, next) {
    const reducir = window.matchMedia('(prefers-reduced-motion: reduce)');

    const paso = () => {
        const primeraCard = track.querySelector('.card');
        if (!primeraCard) return 0;
        const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
        return primeraCard.offsetWidth + gap;
    };

    const actualizar = () => {
        const max = track.scrollWidth - track.clientWidth;
        prev.disabled = track.scrollLeft <= 1;
        next.disabled = track.scrollLeft >= max - 1;
    };

    const mover = (direccion) => {
        track.scrollBy({ left: direccion * paso(), behavior: reducir.matches ? 'auto' : 'smooth' });
    };

    prev.addEventListener('click', () => mover(-1));
    next.addEventListener('click', () => mover(1));
    track.addEventListener('scroll', actualizar, { passive: true });
    window.addEventListener('resize', actualizar);

    actualizar();

    return actualizar;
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

function initEntrada(contenedor) {
    const { gsap, ScrollTrigger } = window;
    if (!gsap || !ScrollTrigger) return;

    gsap.registerPlugin(ScrollTrigger);
    const cards = contenedor.querySelectorAll('.destacados-track .card');
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.set(cards, { opacity: 0, y: 40 });
        gsap.to(cards, {
            opacity: 1,
            y: 0,
            duration: 0.8,
            ease: 'power3.out',
            stagger: 0.08,
            clearProps: 'opacity,transform',
            scrollTrigger: { trigger: contenedor.querySelector('.destacados-track'), start: 'top 88%', once: true },
        });
    });
}

function initFiltros(contenedor, productos, actualizarFlechas) {
    const filtros = contenedor.querySelector('.destacados-filtros');
    if (!filtros) return;

    const track = contenedor.querySelector('.destacados-track');
    const estado = contenedor.querySelector('.destacados-estado');
    const botones = [...filtros.querySelectorAll('.destacados-filtro')];

    filtros.addEventListener('click', (evento) => {
        const boton = evento.target.closest('.destacados-filtro');
        if (!boton || boton.getAttribute('aria-pressed') === 'true') return;

        const tema = boton.dataset.tema;
        const lista = tema ? productos.filter((p) => p.theme === tema) : productos;

        botones.forEach((b) => {
            const activo = b === boton;
            b.classList.toggle('is-activo', activo);
            b.setAttribute('aria-pressed', String(activo));
        });

        track.innerHTML = lista.map(renderCard).join('');
        track.scrollTo({ left: 0, behavior: 'auto' });
        actualizarFlechas();

        if (estado) estado.textContent = `${lista.length} ${lista.length === 1 ? 'producto' : 'productos'}${tema ? ` de ${tema}` : ''}`;
    });
}

function initSliderDestacados(contenedor, productos) {
    const track = contenedor.querySelector('.destacados-track');
    const prev = contenedor.querySelector('.destacados-flecha-prev');
    const next = contenedor.querySelector('.destacados-flecha-next');

    if (!track.querySelector('.card')) return;

    const actualizarFlechas = initFlechas(track, prev, next);
    initArrastre(track);
    initEntrada(contenedor);
    initFiltros(contenedor, productos, actualizarFlechas);
}

function obtenerTemas(productos, temas, maxTemas) {
    const conteo = new Map();

    productos.forEach((p) => {
        if (p.theme) conteo.set(p.theme, (conteo.get(p.theme) ?? 0) + 1);
    });

    if (temas) return temas.filter((tema) => conteo.has(tema));

    return [...conteo.keys()]
        .sort((a, b) => conteo.get(b) - conteo.get(a))
        .slice(0, maxTemas);
}

export async function renderSliderDestacados(selector, tag = 'destacados', {
    titulo = 'Productos destacados',
    subtitulo = 'Lo nuevo y lo que más nos piden esta temporada.',
    enlace = 'productos.html',
    tambien = ['vendidos'],
    temas = null,
    maxTemas = 5,
} = {}) {
    const contenedor = document.querySelector(selector);
    if (!contenedor) return;

    const etiquetas = [tag, ...tambien];
    const productos = await cargarProductos();
    const filtrados = productos.filter((p) => etiquetas.some((etiqueta) => p.collections?.includes(etiqueta)));
    const temasConProductos = obtenerTemas(filtrados, temas, maxTemas);

    if (!filtrados.length) {
        contenedor.innerHTML = '';
        return;
    }

    contenedor.innerHTML = plantilla(filtrados, temasConProductos, { titulo, subtitulo, enlace }, tag);
    initSliderDestacados(contenedor, filtrados);
}