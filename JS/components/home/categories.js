const CATEGORIES = [
    { name: 'Figuras articuladas', count: 86, image: './assets/img/categories/articulados.webp' },
    { name: 'Decoración', count: 124, image: './assets/img/categories/decoracion.webp' },
    { name: 'Mascotas', count: 58, image: './assets/img/categories/mascotas.webp' },
    { name: 'Modelos a escala', count: 73, image: './assets/img/categories/modeloescala.webp' },
    { name: 'Hogar', count: 31, image: './assets/img/categories/hogar.webp' },
    { name: 'Personalizados', count: 40, image: './assets/img/categories/personalizados.webp' },
];

export function renderCategories() {
    const tiles = CATEGORIES.map((category) => `
        <a class="categories__tile" href="productos.html?category=${encodeURIComponent(category.name)}">
            <span class="categories__media">
                <img src="${category.image}" alt="${category.name} impresos en 3D" width="1200" height="900" loading="lazy" decoding="async">
            </span>
            <span class="categories__caption">
                <strong class="categories__name">${category.name}</strong>
                <small class="categories__count">${category.count} productos</small>
            </span>
        </a>
    `).join('');

    return `
        <section class="categories" aria-labelledby="categories-title">
            <div class="categories__inner container-max">
                <div class="categories__header">
                    <div class="categories__heading">
                        <h2 class="categories__title" id="categories-title">Compra por categoría</h2>
                        <p class="categories__lead">Encuentra justo lo que buscas, de figuras articuladas a llaveros personalizados.</p>
                    </div>
                    <a class="categories__all" href="productos.html">Ver todo el catálogo</a>
                </div>
                <div class="categories__grid">${tiles}</div>
            </div>
        </section>
    `;
}

function startCategories(section) {
    if (section.dataset.ready) return;
    section.dataset.ready = 'true';

    if (!window.gsap || !window.ScrollTrigger) return;

    gsap.registerPlugin(ScrollTrigger);

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
        const media = gsap.utils.toArray('.categories__media', section);
        const captions = gsap.utils.toArray('.categories__caption', section);

        const images = gsap.utils.toArray('.categories__media img', section);

        gsap.set(media, { clipPath: 'inset(8% 8% 8% 8% round 14px)', opacity: 0 });
        gsap.set(images, { scale: 1.12 });
        gsap.set(captions, { opacity: 0, y: 8 });

        ScrollTrigger.batch(media, {
            start: 'top 88%',
            once: true,
            onEnter: (batch) => {
                const group = batch.map((element) => element.nextElementSibling);
                const pictures = batch.map((element) => element.querySelector('img'));

                gsap.to(batch, {
                    clipPath: 'inset(0% 0% 0% 0% round 14px)',
                    opacity: 1,
                    duration: 1,
                    ease: 'power3.out',
                    stagger: 0.09,
                    clearProps: 'clipPath,opacity',
                });

                gsap.to(pictures, {
                    scale: 1,
                    duration: 1.2,
                    ease: 'power3.out',
                    stagger: 0.09,
                    clearProps: 'transform',
                });

                gsap.to(group, {
                    opacity: 1,
                    y: 0,
                    duration: 0.6,
                    ease: 'power2.out',
                    stagger: 0.1,
                    delay: 0.35,
                    clearProps: 'opacity,transform',
                });
            },
        });
    });
}

export function initCategories() {
    const section = document.querySelector('.categories');

    if (section) {
        startCategories(section);
        return;
    }

    const observer = new MutationObserver(() => {
        const found = document.querySelector('.categories');
        if (!found) return;
        observer.disconnect();
        startCategories(found);
    });

    observer.observe(document.body, { childList: true, subtree: true });
}

initCategories();
