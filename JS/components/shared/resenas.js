import { escapar } from '../../core/util.js';

const iconoEstrella = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>`;
const iconoCita = `<svg viewBox="0 0 32 24" fill="currentColor" aria-hidden="true"><path d="M0 24V14.4C0 6.4 4.4 1.2 12 0l1.6 3.2C9.6 4.4 7.6 7.2 7.2 10.4H13V24H0Zm18.4 0V14.4C18.4 6.4 22.8 1.2 30.4 0L32 3.2c-4 1.2-6 4-6.4 7.2h5.8V24H18.4Z"/></svg>`;

const MAXIMO_RESENAS = 7;
const INTERVALO_MS = 6000;

const formatoMes = new Intl.DateTimeFormat('es-MX', { month: 'long', year: 'numeric' });
const formatoPromedio = new Intl.NumberFormat('es-MX', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function estrellas(calificacion) {
    const llenas = Math.max(0, Math.min(5, Math.round(Number(calificacion) || 0)));
    return Array.from({ length: 5 }, (_, i) => `<span class="${i < llenas ? 'resenas-estrella' : 'resenas-estrella is-vacia'}">${iconoEstrella}</span>`).join('');
}

function fechaLegible(valor) {
    if (!valor) return '';
    const fecha = new Date(valor);
    return isNaN(fecha) ? '' : formatoMes.format(fecha);
}

function plantillaResena(resena) {
    const fecha = fechaLegible(resena.createdAt);
    const detalle = [resena.productName ? escapar(resena.productName) : '', fecha].filter(Boolean).join(' · ');

    return `
        <figure class="resenas-cita">
            <div class="resenas-cita-estrellas" role="img" aria-label="Calificación: ${Number(resena.rating)} de 5">${estrellas(resena.rating)}</div>
            <blockquote class="resenas-cita-texto">
                <p>${escapar(resena.comment)}</p>
            </blockquote>
            <figcaption class="resenas-cita-autor">
                <strong>${escapar(resena.author)}</strong>
                ${resena.verifiedPurchase ? '<span class="resenas-verificada">Compra verificada</span>' : ''}
                ${detalle ? `<small>${detalle}</small>` : ''}
            </figcaption>
        </figure>
    `;
}

export function renderResenas(resenas = [], { average, total } = {}) {
    const lista = (resenas ?? []).filter((r) => r && r.comment && Number(r.rating) > 0).slice(0, MAXIMO_RESENAS);
    if (!lista.length) return '';

    const cantidad = Number(total) > 0 ? Number(total) : lista.length;
    const promedio = Number(average) > 0
        ? Number(average)
        : lista.reduce((suma, r) => suma + Number(r.rating), 0) / lista.length;

    return `
        <section class="resenas-container" aria-labelledby="resenas-titulo">
            <div class="container-max">
                <div class="resenas-layout">

                    <div class="resenas-resumen">
                        <h2 id="resenas-titulo">Lo que dicen nuestros clientes</h2>

                        <div class="resenas-promedio">
                            <strong>${formatoPromedio.format(promedio)}</strong>
                            <div>
                                <div class="resenas-promedio-estrellas" role="img" aria-label="Promedio: ${formatoPromedio.format(promedio)} de 5">${estrellas(promedio)}</div>
                                <p>${cantidad} ${cantidad === 1 ? 'reseña' : 'reseñas'} de clientes</p>
                            </div>
                        </div>

                        <div class="resenas-controles">
                            <div class="resenas-puntos" role="group" aria-label="Elegir reseña"></div>
                        </div>
                    </div>

                    <div class="resenas-carrusel">
                        <span class="resenas-comillas">${iconoCita}</span>
                        <div class="resenas-lista" role="group" aria-roledescription="carrusel" aria-label="Reseñas de clientes" tabindex="0">
                            ${lista.map(plantillaResena).join('')}
                        </div>
                    </div>

                </div>
            </div>
        </section>
    `;
}

export function initResenas(raiz = document) {
    const carrusel = raiz.querySelector('.resenas-carrusel');
    const lista = raiz.querySelector('.resenas-lista');
    const puntos = raiz.querySelector('.resenas-puntos');
    if (!carrusel || !lista || !puntos) return;

    const controles = puntos.parentElement;
    const reducir = window.matchMedia('(prefers-reduced-motion: reduce)');
    const comportamiento = () => (reducir.matches ? 'auto' : 'smooth');

    let temporizador = null;
    let enPantalla = false;
    let pausado = false;

    const paso = () => {
        const cita = lista.querySelector('.resenas-cita');
        if (!cita) return 0;
        const gap = parseFloat(getComputedStyle(lista).columnGap) || 0;
        return cita.offsetWidth + gap;
    };

    const maximo = () => lista.scrollWidth - lista.clientWidth;

    const totalPuntos = () => {
        const unidad = paso();
        return unidad ? Math.round(maximo() / unidad) + 1 : 1;
    };

    const dibujarPuntos = () => {
        const total = totalPuntos();
        if (puntos.children.length === total) return;
        puntos.innerHTML = Array.from({ length: total }, (_, i) =>
            `<button class="resenas-punto" type="button" data-indice="${i}" aria-label="Ver reseña ${i + 1} de ${total}" aria-pressed="false"></button>`
        ).join('');
    };

    const actualizar = () => {
        dibujarPuntos();

        const unidad = paso();
        const alFinal = lista.scrollLeft >= maximo() - 1;
        const activo = alFinal ? puntos.children.length - 1 : Math.round(lista.scrollLeft / (unidad || 1));

        [...puntos.children].forEach((punto, i) => {
            const esActivo = i === activo;
            punto.classList.toggle('is-activo', esActivo);
            punto.setAttribute('aria-pressed', String(esActivo));
        });

        controles.hidden = maximo() <= 1;
    };

    const avanzar = () => {
        if (maximo() <= 1) return;
        const alFinal = lista.scrollLeft >= maximo() - 1;
        lista.scrollTo({ left: alFinal ? 0 : lista.scrollLeft + paso(), behavior: comportamiento() });
    };

    const detener = () => {
        window.clearInterval(temporizador);
        temporizador = null;
    };

    const iniciar = () => {
        detener();
        if (reducir.matches || pausado || !enPantalla || document.hidden) return;
        temporizador = window.setInterval(avanzar, INTERVALO_MS);
    };

    puntos.addEventListener('click', (evento) => {
        const punto = evento.target.closest('.resenas-punto');
        if (!punto) return;
        lista.scrollTo({ left: Number(punto.dataset.indice) * paso(), behavior: comportamiento() });
        iniciar();
    });

    carrusel.addEventListener('pointerenter', () => { pausado = true; iniciar(); });
    carrusel.addEventListener('pointerleave', () => { pausado = false; iniciar(); });
    carrusel.addEventListener('focusin', () => { pausado = true; iniciar(); });
    carrusel.addEventListener('focusout', () => { pausado = false; iniciar(); });
    controles.addEventListener('focusin', () => { pausado = true; iniciar(); });
    controles.addEventListener('focusout', () => { pausado = false; iniciar(); });
    lista.addEventListener('touchstart', iniciar, { passive: true });

    lista.addEventListener('scroll', actualizar, { passive: true });
    window.addEventListener('resize', actualizar);
    document.addEventListener('visibilitychange', iniciar);
    reducir.addEventListener('change', iniciar);

    new IntersectionObserver(([entrada]) => {
        enPantalla = entrada.isIntersecting;
        iniciar();
    }, { threshold: 0.4 }).observe(carrusel);

    actualizar();
}
