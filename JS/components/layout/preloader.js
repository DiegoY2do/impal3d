const STORAGE_KEY = 'impal3d:preloader-visto';
const LOGO_SRC = './assets/img/brand/logo-imp-al3d-blanco.svg';
const LAYERS = 24;
const BUILD_MS = 2400;
const MIN_MS = 2600;
const MAX_WAIT_MS = 6000;
const EXIT_MS = 700;

const STYLES = `
@property --print {
    syntax: '<number>';
    inherits: true;
    initial-value: 0;
}

html.is-preloading {
    overflow: hidden;
}

.preloader {
    position: fixed;
    inset: 0;
    z-index: 10000;
    display: grid;
    place-content: center;
    justify-items: center;
    gap: clamp(22px, 4vw, 34px);
    background: #0b0b12;
    transition: transform ${EXIT_MS}ms cubic-bezier(0.76, 0, 0.24, 1);
}

.preloader.is-leaving {
    transform: translateY(-100%);
}

.preloader__stage {
    position: relative;
    width: clamp(200px, 34vw, 380px);
    padding-bottom: 16px;
}

.preloader__logo {
    position: relative;
    aspect-ratio: 3200 / 1826;
}

.preloader__layer {
    position: absolute;
    inset: 0;
    -webkit-mask: url("${LOGO_SRC}") center / contain no-repeat;
    mask: url("${LOGO_SRC}") center / contain no-repeat;
}

.preloader__base {
    background: rgba(255, 255, 255, 0.12);
}

.preloader__fill {
    background: #ffffff;
    clip-path: inset(calc((1 - var(--print)) * 100%) 0 0 0);
}

.preloader__hot {
    background: #7b61ff;
    clip-path: inset(
        calc((1 - var(--print)) * 100%) 0 max(0%, calc(var(--print) * 100% - 9%)) 0
    );
}

.preloader__plate {
    position: absolute;
    left: -8%;
    right: -8%;
    bottom: 0;
    height: 10px;
    border-radius: 6px;
    background: #26233a;
}

.preloader__nozzle {
    position: absolute;
    left: 0;
    bottom: calc(16px + var(--print) * (100% - 16px));
    width: 20px;
    height: 30px;
    margin-bottom: -2px;
    background: #7b61ff;
    clip-path: polygon(0 0, 100% 0, 100% 52%, 50% 100%, 0 52%);
}

.preloader__count {
    min-width: 4ch;
    font-family: var(--font-heading, 'Sora', sans-serif);
    font-size: clamp(22px, 3.4vw, 30px);
    font-weight: 700;
    letter-spacing: 0.02em;
    text-align: center;
    color: #ffffff;
    font-variant-numeric: tabular-nums;
}

.preloader__label {
    margin-top: -10px;
    font-family: var(--font-body, 'DM Sans', sans-serif);
    font-size: 14px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #a99cff;
}

.preloader.is-building .preloader__stage {
    animation: preloader-print ${BUILD_MS}ms steps(${LAYERS}, end) forwards;
}

.preloader.is-building .preloader__nozzle {
    animation: preloader-sweep ${Math.round(BUILD_MS / LAYERS) * 2}ms ease-in-out infinite alternate;
}

.preloader.is-done .preloader__nozzle {
    animation: none;
    opacity: 0;
    transition: opacity 200ms ease;
}

@keyframes preloader-print {
    to {
        --print: 1;
    }
}

@keyframes preloader-sweep {
    from {
        left: -2%;
    }
    to {
        left: calc(100% - 18px);
    }
}

@media (prefers-reduced-motion: reduce) {
    .preloader {
        display: none;
    }
}
`;

function readSeen() {
    try {
        return window.sessionStorage.getItem(STORAGE_KEY) === '1';
    } catch {
        return false;
    }
}

function writeSeen() {
    try {
        window.sessionStorage.setItem(STORAGE_KEY, '1');
    } catch {
        return;
    }
}

function loaded() {
    if (document.readyState === 'complete') return Promise.resolve();
    return new Promise((resolve) => window.addEventListener('load', resolve, { once: true }));
}

function preloadLogo() {
    const image = new Image();
    image.src = LOGO_SRC;
    return typeof image.decode === 'function' ? image.decode().catch(() => {}) : Promise.resolve();
}

export function initPreloader() {
    if (document.querySelector('.preloader')) return;
    if (readSeen()) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const style = document.createElement('style');
    style.textContent = STYLES;
    document.head.appendChild(style);

    const root = document.createElement('div');
    root.className = 'preloader';
    root.setAttribute('role', 'status');
    root.setAttribute('aria-live', 'polite');
    root.innerHTML = `
        <span class="visually-hidden">Cargando IMP AL3D</span>
        <div class="preloader__stage" aria-hidden="true">
            <div class="preloader__logo">
                <div class="preloader__layer preloader__base"></div>
                <div class="preloader__layer preloader__fill"></div>
                <div class="preloader__layer preloader__hot"></div>
            </div>
            <div class="preloader__plate"></div>
            <div class="preloader__nozzle"></div>
        </div>
        <div class="preloader__count" aria-hidden="true">0%</div>
        <div class="preloader__label" aria-hidden="true">Imprimiendo</div>`;

    document.documentElement.classList.add('is-preloading');
    document.body.appendChild(root);

    const count = root.querySelector('.preloader__count');
    let started = 0;
    let frame = 0;

    const tick = () => {
        const elapsed = performance.now() - started;
        const layer = Math.min(LAYERS, Math.floor(elapsed / (BUILD_MS / LAYERS)));
        count.textContent = `${Math.round((layer / LAYERS) * 100)}%`;
        if (layer < LAYERS) frame = window.requestAnimationFrame(tick);
        else root.classList.add('is-done');
    };

    const begin = preloadLogo().then(() => {
        started = performance.now();
        root.classList.add('is-building');
        frame = window.requestAnimationFrame(tick);
    });

    const limit = new Promise((resolve) => window.setTimeout(resolve, MAX_WAIT_MS));

    Promise.race([Promise.all([begin, loaded()]), limit])
        .then(() => begin)
        .then(() => {
            const elapsed = performance.now() - started;
            return new Promise((resolve) => window.setTimeout(resolve, Math.max(0, MIN_MS - elapsed)));
        })
        .then(() => {
            window.cancelAnimationFrame(frame);
            count.textContent = '100%';
            root.classList.add('is-done', 'is-leaving');
            window.setTimeout(() => {
                root.remove();
                style.remove();
                document.documentElement.classList.remove('is-preloading');
                writeSeen();
            }, EXIT_MS + 50);
        });
}