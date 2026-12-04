const PERSON = {
    src: 'assets/img/banners/persona.webp',
    alt: 'Persona sentada revisando su celular',
    width: 800,
    height: 956,
};

const FLOATS = [
    { name: 'gatos', alt: 'Llaveros de gato articulados impresos en 3D', pos: [25, -1, 15], mobile: [0, 0, 30], depth: 0.8, spin: -4 },
    { name: 'corazones', alt: 'Corazones con patitas impresos en 3D', pos: [56, -3, 17], mobile: [50, -1, 32], depth: 1, spin: 5 },
    { name: 'hada', alt: 'Lámpara de hada impresa en 3D', pos: [9, 62, 11], mobile: [0, 58, 20], depth: 1.2, spin: 4 },
    { name: 'maceta', alt: 'Maceta con forma de figura impresa en 3D', pos: [72, 45, 19], mobile: [62, 58, 38], depth: 0.9, spin: -3 },
];

const TILES = [
    { icon: 'bi-upload', label: 'Sube tu archivo', pos: [0, 6], mobile: [0, 38] },
    { icon: 'bi-palette', label: 'Elige el color', pos: [66, 8], mobile: [58, 22] },
    { icon: 'bi-box-seam', label: 'Material y acabado', pos: [6, 24], mobile: null },
    { icon: 'bi-chat-dots', label: 'Te cotizamos', pos: [74, 27], mobile: null },
    { icon: 'bi-printer', label: 'La imprimimos', pos: [0, 43], mobile: null },
    { icon: 'bi-truck', label: 'Te la enviamos', pos: [83, 76], mobile: null },
];

export function renderPromoBanner() {
    const floats = FLOATS.map((item) => `
        <div class="promo__float" data-depth="${item.depth}" style="--l:${item.pos[0]}%;--t:${item.pos[1]}%;--w:${item.pos[2]}%;--ml:${item.mobile[0]}%;--mt:${item.mobile[1]}%;--mw:${item.mobile[2]}%">
            <img class="promo__float-img" src="assets/img/banners/${item.name}.webp" alt="${item.alt}" loading="lazy" decoding="async" style="--spin:${item.spin}deg">
        </div>
    `).join('');

    const tiles = TILES.map((tile) => `
        <div class="promo__tile${tile.mobile ? '' : ' promo__tile--desktop'}" data-depth="0.5" style="--l:${tile.pos[0]}%;--t:${tile.pos[1]}%;--ml:${tile.mobile ? tile.mobile[0] : 0}%;--mt:${tile.mobile ? tile.mobile[1] : 0}%">
            <span class="promo__tile-icon"><i class="bi ${tile.icon}" aria-hidden="true"></i></span>
            <strong class="promo__tile-label">${tile.label}</strong>
        </div>
    `).join('');

    return `
        <section class="promo" aria-labelledby="promo-title">
            <div class="promo__inner container-max">
                <div class="promo__copy">
                    <strong class="promo__eyebrow">Piezas personalizadas</strong>
                    <h2 class="promo__title" id="promo-title">Tu diseño, impreso en 3D.</h2>
                    <p class="promo__lead">Sube tu archivo o cuéntanos tu idea y la hacemos realidad con el material y acabado que prefieras.</p>
                    <div class="promo__actions">
                        <a class="promo__btn" href="contacto.html">Cotizar mi pieza</a>
                    </div>
                </div>
                <div class="promo__stage" style="--ratio:${(PERSON.width / PERSON.height).toFixed(3)}">
                    <span class="promo__orb" aria-hidden="true"></span>
                    <figure class="promo__person" data-depth="0.3">
                        <img class="promo__img" src="${PERSON.src}" alt="${PERSON.alt}" width="${PERSON.width}" height="${PERSON.height}" decoding="async">
                    </figure>
                    ${floats}
                    ${tiles}
                </div>
            </div>
        </section>
    `;
}

function startParallax(section) {
    const stage = section.querySelector('.promo__stage');
    const layers = Array.from(stage.querySelectorAll('[data-depth]')).map((element) => ({
        depth: Number(element.dataset.depth),
        x: gsap.quickTo(element, 'x', { duration: 0.8, ease: 'power3.out' }),
        y: gsap.quickTo(element, 'y', { duration: 0.8, ease: 'power3.out' }),
    }));

    stage.addEventListener('pointermove', (event) => {
        if (event.pointerType === 'touch') return;
        const box = stage.getBoundingClientRect();
        const nx = ((event.clientX - box.left) / box.width - 0.5) * 2;
        const ny = ((event.clientY - box.top) / box.height - 0.5) * 2;
        layers.forEach((layer) => {
            layer.x(nx * layer.depth * 16);
            layer.y(ny * layer.depth * 12);
        });
    });

    stage.addEventListener('pointerleave', () => {
        layers.forEach((layer) => {
            layer.x(0);
            layer.y(0);
        });
    });
}

function startPromo(section) {
    if (section.dataset.ready) return;
    section.dataset.ready = 'true';

    if (!window.gsap) return;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
        const copy = gsap.utils.toArray('.promo__copy > *', section);
        const orb = section.querySelector('.promo__orb');
        const person = section.querySelector('.promo__img');
        const tiles = gsap.utils.toArray('.promo__tile', section);
        const floats = gsap.utils.toArray('.promo__float-img', section);

        const flotadores = floats.map((image, index) => {
            const spin = parseFloat(image.style.getPropertyValue('--spin')) || 4;
            return gsap.to(image, {
                y: index % 2 ? 12 : -12,
                rotation: spin,
                duration: 3 + index * 0.45,
                ease: 'sine.inOut',
                yoyo: true,
                repeat: -1,
            });
        });

        if (window.ScrollTrigger) {
            gsap.registerPlugin(ScrollTrigger);
            flotadores.forEach((tween) => tween.pause());

            ScrollTrigger.create({
                trigger: section,
                start: 'top bottom',
                end: 'bottom top',
                onToggle: (self) => flotadores.forEach((tween) => (self.isActive ? tween.resume() : tween.pause())),
            });
        }

        if (window.ScrollTrigger) {
            gsap.registerPlugin(ScrollTrigger);

            gsap.set(copy, { opacity: 0, y: 22 });
            gsap.set(orb, { opacity: 0, scale: 0.7 });
            gsap.set(person, { opacity: 0, y: 50 });
            gsap.set(tiles, { opacity: 0, scale: 0.85 });
            gsap.set(floats, { opacity: 0, scale: 0.6 });

            gsap.timeline({ scrollTrigger: { trigger: section, start: 'top 70%', once: true } })
                .to(copy, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.1, clearProps: 'opacity,transform' })
                .to(orb, { opacity: 1, scale: 1, duration: 1.1, ease: 'power3.out', clearProps: 'opacity,transform' }, 0.2)
                .to(person, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', clearProps: 'opacity,transform' }, 0.3)
                .to(tiles, { opacity: 1, scale: 1, duration: 0.7, ease: 'back.out(1.6)', stagger: 0.09, clearProps: 'opacity,transform' }, 0.6)
                .to(floats, { opacity: 1, scale: 1, duration: 0.8, ease: 'back.out(1.8)', stagger: 0.08 }, 0.7);
        }

        startParallax(section);
    });
}

export function initPromoBanner() {
    const section = document.querySelector('.promo');

    if (section) {
        startPromo(section);
        return;
    }

    const observer = new MutationObserver(() => {
        const found = document.querySelector('.promo');
        if (!found) return;
        observer.disconnect();
        startPromo(found);
    });

    observer.observe(document.body, { childList: true, subtree: true });
}

initPromoBanner();
