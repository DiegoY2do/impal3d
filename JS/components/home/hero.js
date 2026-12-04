const PRINT_STEPS = 40;
const PRINT_DURATION = 1.8;
const TOTAL_LAYERS = 1500;

const FIGURE = {
    src: 'assets/img/hero/mario.webp',
    alt: 'Figura de Mario con armadura roja impresa en 3D por Impal3D',
    width: 587,
    height: 757,
};

function bedSVG() {
    const back = { y: 8, left: 70, right: 530 };
    const front = { y: 112, left: 0, right: 600 };
    const columns = 12;
    const rows = 7;
    let grid = '';

    for (let i = 1; i < columns; i++) {
        const t = i / columns;
        const x1 = back.left + (back.right - back.left) * t;
        const x2 = front.left + (front.right - front.left) * t;
        grid += `M${x1.toFixed(1)} ${back.y}L${x2.toFixed(1)} ${front.y}`;
    }

    for (let k = 1; k < rows; k++) {
        const t = Math.pow(k / rows, 1.7);
        const y = back.y + (front.y - back.y) * t;
        const x1 = back.left + (front.left - back.left) * t;
        const x2 = back.right + (front.right - back.right) * t;
        grid += `M${x1.toFixed(1)} ${y.toFixed(1)}L${x2.toFixed(1)} ${y.toFixed(1)}`;
    }

    return `
        <svg class="hero__bed" viewBox="0 0 600 130" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
            <defs>
                <linearGradient id="hero-bed-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stop-color="#F3F1FE"/>
                    <stop offset="1" stop-color="#E6E2FD"/>
                </linearGradient>
            </defs>
            <polygon points="${back.left},${back.y} ${back.right},${back.y} ${front.right},${front.y} ${front.left},${front.y}" fill="url(#hero-bed-fill)"/>
            <path d="${grid}" fill="none" stroke="#B3A7F7" stroke-width="1" vector-effect="non-scaling-stroke"/>
            <polygon points="${back.left},${back.y} ${back.right},${back.y} ${front.right},${front.y} ${front.left},${front.y}" fill="none" stroke="#9686F2" stroke-width="1" vector-effect="non-scaling-stroke"/>
            <rect x="0" y="${front.y}" width="600" height="14" fill="#5F4BD6"/>
        </svg>
    `;
}

export function renderHero() {
    return `
        <section class="hero container-max" aria-labelledby="hero-title">
            <div class="hero__copy">
                <p class="hero__eyebrow">IMPAL3D · Taller en CDMX</p>
                <h1 class="hero__title" id="hero-title">Impresión<br>3D en<br>México.</h1>

                <div class="hero__body">
                    <p class="hero__text">Imprimimos figuras de colección, decoración y piezas a tu medida. Elige del catálogo o mándanos tu idea y te la entregamos en días.</p>
                    <div class="hero__actions">
                        <a class="hero__btn" href="productos.html">Ver el catálogo</a>
                        <a class="hero__link" href="contacto.html">Pedir una pieza a medida</a>
                    </div>
                </div>
            </div>

            <figure class="hero__stage">
                ${bedSVG()}

                <div class="hero__figure">
                    <div class="hero__print">
                        <img class="hero__ghost" src="${FIGURE.src}" alt="" aria-hidden="true" width="${FIGURE.width}" height="${FIGURE.height}" decoding="async">
                        <img class="hero__solid" src="${FIGURE.src}" alt="${FIGURE.alt}" width="${FIGURE.width}" height="${FIGURE.height}" decoding="async" fetchpriority="high">
                        <span class="hero__scan" aria-hidden="true"><span class="hero__layer">Capa <b>0000</b></span></span>
                    </div>
                    <span class="hero__shadow" aria-hidden="true"></span>
                </div>

                <div class="hero__callout hero__callout--hand" aria-hidden="true">
                    <span class="hero__callout-label">Capas de 0.12 mm</span>
                    <span class="hero__callout-line"></span>
                </div>
                <div class="hero__callout hero__callout--helmet" aria-hidden="true">
                    <span class="hero__callout-label">PLA+ en colores a elegir</span>
                    <span class="hero__callout-line"></span>
                </div>

                <div class="hero__dim" aria-hidden="true">
                    <span class="hero__dim-line"></span>
                    <span class="hero__dim-label">18 cm</span>
                </div>

                <figcaption class="hero__plate">Mario, Iron Man</figcaption>
            </figure>

            <ul class="hero__facts">
                <li>Listo en días</li>
                <li>A tu medida</li>
                <li>Colores a elegir</li>
            </ul>
        </section>
    `;
}

function playEntrance(hero) {
    const q = gsap.utils.selector(hero);
    const title = hero.querySelector('.hero__title');
    const solid = hero.querySelector('.hero__solid');
    const scan = hero.querySelector('.hero__scan');
    const counter = hero.querySelector('.hero__layer b');
    const printEase = `steps(${PRINT_STEPS})`;
    const printAt = 0.8;
    const done = printAt + PRINT_DURATION;
    const progress = { n: 0 };

    if (window.SplitText) {
        SplitText.create(title, {
            type: 'lines',
            mask: 'lines',
            autoSplit: true,
            onSplit: (self) => gsap.from(self.lines, {
                yPercent: 110,
                duration: 0.95,
                ease: 'power3.out',
                stagger: 0.1,
                delay: 0.2,
            }),
        });
    } else {
        gsap.from(title, { y: 30, opacity: 0, duration: 0.9, ease: 'power3.out', delay: 0.2 });
    }

    gsap.from(q('.hero__eyebrow, .hero__body, .hero__facts'), { opacity: 0, duration: 0.9, ease: 'power1.out', delay: 0.7 });

    const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });

    tl.fromTo(q('.hero__bed'), { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power3.inOut', clearProps: 'clipPath' }, 0)
        .from(q('.hero__shadow'), { opacity: 0, duration: 0.8 }, printAt)
        .from(q('.hero__ghost'), { opacity: 0, duration: 0.4 }, printAt)
        .fromTo(solid, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: PRINT_DURATION, ease: printEase, clearProps: 'clipPath' }, printAt)
        .set(scan, { opacity: 1 }, printAt)
        .fromTo(scan, { top: '100%' }, { top: '0%', duration: PRINT_DURATION, ease: printEase }, printAt)
        .to(progress, {
            n: TOTAL_LAYERS,
            duration: PRINT_DURATION,
            ease: printEase,
            onUpdate: () => { counter.textContent = String(Math.round(progress.n)).padStart(4, '0'); },
        }, printAt)
        .to(scan, { opacity: 0, duration: 0.35, ease: 'none' }, done + 0.1)
        .to(q('.hero__ghost'), { opacity: 0, duration: 0.4, ease: 'none' }, done)
        .from(q('.hero__callout-line'), { scaleX: 0, transformOrigin: 'left center', duration: 0.7, stagger: 0.15, clearProps: 'transform' }, done)
        .from(q('.hero__callout-label'), { opacity: 0, duration: 0.5, stagger: 0.15, clearProps: 'opacity' }, done + 0.2)
        .from(q('.hero__dim-line'), { scaleY: 0, transformOrigin: 'bottom center', duration: 0.8, clearProps: 'transform' }, done + 0.1)
        .from(q('.hero__dim-label'), { opacity: 0, duration: 0.5, clearProps: 'opacity' }, done + 0.5)
        .from(q('.hero__plate'), { opacity: 0, duration: 0.7, clearProps: 'opacity' }, done + 0.3);

    const stage = hero.querySelector('.hero__stage');
    const visible = stage.getBoundingClientRect().top < window.innerHeight * 0.85;

    if (visible || !window.ScrollTrigger) {
        tl.play();
    } else {
        ScrollTrigger.create({
            trigger: stage,
            start: 'top 85%',
            once: true,
            onEnter: () => tl.play(),
        });
    }

    return tl;
}

function startHero(hero) {
    if (hero.dataset.ready) return;
    hero.dataset.ready = 'true';

    if (!window.gsap) return;

    gsap.registerPlugin(...[window.ScrollTrigger, window.SplitText].filter(Boolean));

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
        playEntrance(hero);
    });
}

export function initHero() {
    const hero = document.querySelector('.hero');

    if (hero) {
        startHero(hero);
        return;
    }

    const observer = new MutationObserver(() => {
        const found = document.querySelector('.hero');
        if (!found) return;
        observer.disconnect();
        startHero(found);
    });

    observer.observe(document.body, { childList: true, subtree: true });
}

initHero();
