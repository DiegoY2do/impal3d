import { escapar, canAnimate, renderFigure, scrollStart } from './developer-shared.js';

const EAGER_CARDS = 2;
const TILT = { rotationY: 14, rotationX: 10, shiftX: 12, shiftY: 8 };

export function renderCard(dev) {
    const name = escapar(dev.name);
    const github = dev.links.find((link) => link.key === 'github');

    return `
        <li class="dev-item">
            <article class="dev-card dev-tone-${dev.tone}" aria-labelledby="dev-card-name-${dev.index}">
                <div class="dev-card-bg" aria-hidden="true">
                    <div class="dev-card-number">${escapar(dev.initials)}</div>
                </div>
                <div class="dev-card-stage">
                    <div class="dev-card-figure">
                        <div class="dev-card-tilt">${renderFigure(dev, { eager: dev.index < EAGER_CARDS })}</div>
                    </div>
                </div>
                <div class="dev-card-body">
                    <div id="dev-card-name-${dev.index}" class="dev-card-name" role="heading" aria-level="2">${name}</div>
                    ${dev.role ? `<div class="dev-card-role">${escapar(dev.role)}</div>` : ''}
                    <div class="dev-card-actions">
                        <button type="button" class="dev-card-open" data-index="${dev.index}" aria-label="Ver ficha de ${name}">Ver ficha</button>
                        ${github ? `<a class="dev-card-github" href="${escapar(github.url)}" target="_blank" rel="noopener noreferrer" aria-label="GitHub de ${name} (se abre en una pestaña nueva)"><i class="bi bi-github" aria-hidden="true"></i></a>` : ''}
                    </div>
                </div>
            </article>
        </li>`;
}

function introduce(cards) {
    const { gsap, ScrollTrigger } = window;
    const part = (list, selector) => list.map((card) => card.querySelector(selector));
    const everything = (list) => [...list, ...part(list, '.dev-card-figure'), ...part(list, '.dev-card-number')];

    gsap.set(cards, { autoAlpha: 0, y: 64, transition: 'none' });
    gsap.set(part(cards, '.dev-card-figure'), { autoAlpha: 0, yPercent: -16, rotation: -6, transformOrigin: '50% 100%' });
    gsap.set(part(cards, '.dev-card-number'), { autoAlpha: 0, xPercent: 14 });

    const reveal = (batch) => {
        gsap.timeline({ onComplete: () => gsap.set(everything(batch), { clearProps: 'opacity,visibility,transform,transition' }) })
            .to(batch, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.1 })
            .to(part(batch, '.dev-card-number'), { autoAlpha: 1, xPercent: 0, duration: 0.9, ease: 'power3.out', stagger: 0.1 }, 0.1)
            .to(part(batch, '.dev-card-figure'), { autoAlpha: 1, yPercent: 0, rotation: 0, duration: 1.05, ease: 'back.out(1.7)', stagger: 0.1 }, 0.2);
    };

    if (!ScrollTrigger) return reveal(cards);

    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.batch(cards, { start: scrollStart(0.92), once: true, batchMax: 4, onEnter: reveal });
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
}

function enableTilt(cards) {
    const { gsap } = window;
    const ease = { duration: 0.6, ease: 'power3' };

    cards.forEach((card) => {
        const tilt = card.querySelector('.dev-card-tilt');
        gsap.set(tilt, { transformPerspective: 900, transformOrigin: '50% 100%' });

        const move = {
            rotationY: gsap.quickTo(tilt, 'rotationY', ease),
            rotationX: gsap.quickTo(tilt, 'rotationX', ease),
            x: gsap.quickTo(tilt, 'x', ease),
            y: gsap.quickTo(tilt, 'y', ease)
        };

        const aim = (fromLeft, fromTop) => {
            move.rotationY(fromLeft * TILT.rotationY);
            move.rotationX(-fromTop * TILT.rotationX);
            move.x(fromLeft * TILT.shiftX);
            move.y(fromTop * TILT.shiftY);
        };

        card.addEventListener('pointermove', (event) => {
            if (event.pointerType !== 'mouse') return;
            const box = card.getBoundingClientRect();
            aim((event.clientX - box.left) / box.width - 0.5, (event.clientY - box.top) / box.height - 0.5);
        });

        card.addEventListener('pointerleave', () => aim(0, 0));
    });
}

export function initCards(root, open) {
    const cards = [...root.querySelectorAll('.dev-card')];

    root.addEventListener('click', (event) => {
        const button = event.target.closest('.dev-card-open');
        if (button) open(Number(button.dataset.index));
    });

    if (!canAnimate() || !cards.length) return;

    introduce(cards);
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) enableTilt(cards);
}