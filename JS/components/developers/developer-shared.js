const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const escapar = (text) => String(text ?? '').replace(/[&<>"']/g, (char) => ESCAPES[char]);

export const canAnimate = () => Boolean(window.gsap) && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function registerPlugins() {
    if (!window.gsap) return;
    window.gsap.registerPlugin(...[window.ScrollTrigger, window.SplitText].filter(Boolean));
}

export function scrollStart(fraction) {
    return (self) => {
        const top = self.trigger.getBoundingClientRect().top + window.scrollY;
        return Math.min(top - window.innerHeight * fraction, window.ScrollTrigger.maxScroll(window) - 2);
    };
}

export function renderFigure(dev, { eager = false } = {}) {
    const loading = eager ? 'fetchpriority="high"' : 'loading="lazy"';
    const image = dev.image
        ? `<img class="dev-figure-img" src="${escapar(dev.image)}" alt="${escapar(dev.imageAlt)}" width="720" height="900" decoding="async" ${loading} draggable="false">`
        : '';

    return `<div class="dev-figure${dev.image ? '' : ' is-broken'}" data-initials="${escapar(dev.initials)}">${image}</div>`;
}

const markBroken = (image) => image.closest('.dev-figure')?.classList.add('is-broken');

export function watchBrokenImages(root) {
    root.addEventListener('error', (event) => {
        if (event.target instanceof HTMLImageElement && event.target.classList.contains('dev-figure-img')) markBroken(event.target);
    }, true);

    root.querySelectorAll('.dev-figure-img').forEach((image) => {
        if (image.complete && image.naturalWidth === 0) markBroken(image);
    });
}