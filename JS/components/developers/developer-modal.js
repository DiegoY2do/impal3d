import { escapar, canAnimate, renderFigure } from './developer-shared.js';

const SWIPE_DISTANCE = 56;
const FINE_POINTER = '(hover: hover) and (pointer: fine)';
const TILT = { rotationY: 16, rotationX: 10, numberX: 28, numberY: 18, shadowX: 14 };

export function renderModal(team) {
    const numbers = team.map((dev) => `<div class="dev-number-item">${escapar(dev.initials)}</div>`).join('');
    const pager = team.length > 1 ? `
        <div class="dev-pager">
            <button type="button" class="dev-pager-btn" data-step="-1" aria-label="Integrante anterior">Anterior</button>
            <div class="dev-pager-count" data-slot="counter"></div>
            <button type="button" class="dev-pager-btn" data-step="1" aria-label="Integrante siguiente">Siguiente</button>
        </div>` : '';

    return `
        <dialog class="dev-modal" aria-labelledby="dev-modal-name" aria-describedby="dev-modal-role">
            <div class="dev-sheet dev-tone-1">
                <button type="button" class="dev-close" aria-label="Cerrar ficha" autofocus><i class="bi bi-x-lg" aria-hidden="true"></i></button>
                <div class="dev-stage">
                    <div class="dev-wipe" aria-hidden="true"></div>
                    <div class="dev-number dev-tone-1" aria-hidden="true">
                        <div class="dev-number-mask"><div class="dev-number-track" style="--n:${team.length}">${numbers}</div></div>
                    </div>
                    <div class="dev-spot">
                        <div class="dev-spot-shadow" aria-hidden="true"></div>
                        <div class="dev-spot-tilt"><div class="dev-spot-float"></div></div>
                    </div>
                </div>
                <div class="dev-info dev-tone-1">
                    <div class="dev-panel">
                        <div class="dev-eyebrow" data-slot="eyebrow">Equipo de desarrollo</div>
                        <div id="dev-modal-name" class="dev-modal-name" role="heading" aria-level="2" data-slot="name"></div>
                        <div id="dev-modal-role" class="dev-modal-role" data-slot="role"></div>
                        <div class="dev-modal-bio" data-slot="bio"></div>
                        <dl class="dev-specs" data-slot="specs"></dl>
                        <div class="dev-actions" data-slot="actions"></div>
                    </div>
                    ${pager}
                </div>
                <div class="dev-live visually-hidden" role="status" aria-live="polite"></div>
            </div>
        </dialog>`;
}

const radiusOf = (element) => parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0;
const circle = (point, radius) => `circle(${radius}px at ${point.x}px ${point.y}px)`;

function insetPath(target, container, radius) {
    const side = (value) => Math.max(0, Math.round(value * 10) / 10);
    return `inset(${side(target.top - container.top)}px ${side(container.right - target.right)}px ${side(container.bottom - target.bottom)}px ${side(target.left - container.left)}px round ${radius}px)`;
}

function renderSpecs(dev) {
    const github = dev.links.find((link) => link.key === 'github');
    const rows = [];

    if (dev.stack.length) {
        rows.push(`<div class="dev-spec"><dt>Tecnologías</dt><dd><ul class="dev-chips">${dev.stack.map((tag) => `<li>${escapar(tag)}</li>`).join('')}</ul></dd></div>`);
    }

    if (github) {
        rows.push(`<div class="dev-spec"><dt>GitHub</dt><dd><a class="dev-spec-link" href="${escapar(github.url)}" target="_blank" rel="noopener noreferrer">@${escapar(github.handle)}<span class="visually-hidden"> (se abre en una pestaña nueva)</span></a></dd></div>`);
    }

    return rows.join('');
}

function renderActions(dev) {
    return dev.links.map((link, position) => `
        <a class="dev-btn ${position === 0 ? 'dev-btn-primary' : 'dev-btn-dark'}" href="${escapar(link.url)}" target="_blank" rel="noopener noreferrer">
            <i class="bi ${link.icon}" aria-hidden="true"></i>${escapar(link.action)}<span class="visually-hidden"> de ${escapar(dev.name)} (se abre en una pestaña nueva)</span>
        </a>`).join('');
}

export function initModal(root, team) {
    const dialog = root.querySelector('.dev-modal');
    if (!dialog) return { open() {} };

    const find = (selector) => dialog.querySelector(selector);
    const sheet = find('.dev-sheet');
    const stage = find('.dev-stage');
    const wipe = find('.dev-wipe');
    const number = find('.dev-number');
    const track = find('.dev-number-track');
    const tilt = find('.dev-spot-tilt');
    const float = find('.dev-spot-float');
    const shadow = find('.dev-spot-shadow');
    const info = find('.dev-info');
    const panel = find('.dev-panel');
    const pager = find('.dev-pager');
    const closeButton = find('.dev-close');
    const live = find('.dev-live');
    const slots = Object.fromEntries([...dialog.querySelectorAll('[data-slot]')].map((element) => [element.dataset.slot, element]));
    const blocks = [slots.eyebrow, slots.name, slots.role, slots.bio, slots.specs, slots.actions];
    const cards = [...root.querySelectorAll('.dev-card')];
    const active = new Set();

    let current = -1;
    let closing = false;
    let turn = 0;
    let flyer = null;
    let idle = null;
    let aim = null;
    let splitName = null;
    let swipe = null;

    const run = (timeline) => {
        active.add(timeline);
        return new Promise((resolve) => {
            timeline.eventCallback('onComplete', () => {
                active.delete(timeline);
                resolve();
            });
        });
    };

    const stopActive = () => {
        active.forEach((timeline) => timeline.kill());
        active.clear();
    };

    const setAway = (index) => cards.forEach((card, position) => card.classList.toggle('is-away', position === index));

    const clearFlyer = () => {
        flyer?.remove();
        flyer = null;
    };

    const releaseName = () => {
        splitName?.revert();
        splitName = null;
    };

    function createLayer(dev) {
        const layer = document.createElement('div');
        layer.className = 'dev-layer';
        layer.innerHTML = renderFigure(dev, { eager: true });
        return layer;
    }

    function createFlyer(source, box) {
        const clone = source.cloneNode(true);
        clone.classList.add('dev-flyer');
        Object.assign(clone.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
        dialog.append(clone);
        return clone;
    }

    function setText(slot, value) {
        slot.textContent = value;
        slot.hidden = !value;
    }

    function fillPanel(dev) {
        releaseName();
        info.className = `dev-info dev-tone-${dev.tone}`;
        slots.name.textContent = dev.name;
        slots.name.classList.toggle('is-long', dev.name.length > 24);
        setText(slots.role, dev.role);
        setText(slots.bio, dev.bio);

        const specs = renderSpecs(dev);
        slots.specs.innerHTML = specs;
        slots.specs.hidden = !specs;

        const actions = renderActions(dev);
        slots.actions.innerHTML = actions;
        slots.actions.hidden = !actions;

        if (slots.counter) slots.counter.textContent = `${dev.number} de ${String(dev.total).padStart(2, '0')}`;
        panel.scrollTop = 0;
    }

    function snapNumber(index) {
        track.style.transition = 'none';
        track.style.setProperty('--i', index);
        void track.offsetWidth;
        track.style.transition = '';
    }

    function showMember(dev) {
        sheet.className = `dev-sheet dev-tone-${dev.tone}`;
        number.className = `dev-number dev-tone-${dev.tone}`;
        snapNumber(dev.index);
        fillPanel(dev);
        float.replaceChildren(createLayer(dev));
    }

    function splitNameChars() {
        if (!window.SplitText) return null;
        splitName = window.SplitText.create(slots.name, { type: 'words,chars', mask: 'chars' });
        return splitName.chars;
    }

    function announce(dev) {
        live.textContent = `${dev.name}${dev.role ? `, ${dev.role}` : ''}. Integrante ${dev.index + 1} de ${dev.total}.`;
    }

    function preload(index) {
        [index - 1, index + 1].forEach((position) => {
            const dev = team[(position + team.length) % team.length];
            if (dev.image) new Image().src = dev.image;
        });
    }

    function startIdle() {
        const { gsap } = window;

        if (!idle) {
            idle = gsap.timeline({ repeat: -1, yoyo: true, defaults: { duration: 3, ease: 'sine.inOut' } })
                .to(float, { y: -12 }, 0)
                .to(shadow, { scaleX: 0.88, opacity: 0.7 }, 0);
        }

        if (!aim && window.matchMedia(FINE_POINTER).matches) {
            const ease = { duration: 0.7, ease: 'power3' };
            gsap.set(tilt, { transformPerspective: 1000, transformOrigin: '50% 100%' });
            const move = {
                rotationY: gsap.quickTo(tilt, 'rotationY', ease),
                rotationX: gsap.quickTo(tilt, 'rotationX', ease),
                numberX: gsap.quickTo(number, 'x', ease),
                numberY: gsap.quickTo(number, 'y', ease),
                shadowX: gsap.quickTo(shadow, 'x', ease)
            };

            aim = (fromLeft, fromTop) => {
                move.rotationY(fromLeft * TILT.rotationY);
                move.rotationX(-fromTop * TILT.rotationX);
                move.numberX(-fromLeft * TILT.numberX);
                move.numberY(-fromTop * TILT.numberY);
                move.shadowX(-fromLeft * TILT.shadowX);
            };
        }
    }

    function stopIdle() {
        idle?.kill();
        idle = null;
        aim?.(0, 0);
        window.gsap?.set([float, shadow], { clearProps: 'transform,opacity' });
    }

    function settle() {
        stopActive();
        clearFlyer();
        if (!window.gsap || current < 0) return;

        const { gsap } = window;
        gsap.set([...blocks, info, closeButton, pager].filter(Boolean), { clearProps: 'opacity,visibility,transform' });
        gsap.set(number, { clearProps: 'opacity,visibility' });
        gsap.set(sheet, { clearProps: 'clipPath' });
        gsap.set(wipe, { clearProps: 'all' });
        showMember(team[current]);
    }

    function playOpen(index) {
        const { gsap } = window;
        const ticket = ++turn;
        const card = cards[index];
        const target = float.firstElementChild.querySelector('.dev-figure');
        const sheetBox = sheet.getBoundingClientRect();
        const from = card.querySelector('.dev-figure').getBoundingClientRect();
        const to = target.getBoundingClientRect();
        const fromPath = insetPath(card.getBoundingClientRect(), sheetBox, radiusOf(card));
        const toPath = insetPath(sheetBox, sheetBox, radiusOf(sheet));
        const chars = splitNameChars();
        const items = [slots.eyebrow, slots.role, slots.bio, slots.specs, slots.actions, pager].filter(Boolean);

        flyer = createFlyer(target, to);
        target.style.visibility = 'hidden';

        const timeline = gsap.timeline({ defaults: { ease: 'power3.out' } })
            .fromTo(sheet, { clipPath: fromPath }, { clipPath: toPath, duration: 0.9, ease: 'power3.inOut', clearProps: 'clipPath' }, 0)
            .fromTo(flyer, { x: from.left - to.left, y: from.top - to.top, scale: from.width / to.width }, { x: 0, y: 0, scale: 1, duration: 1, ease: 'power3.inOut' }, 0)
            .fromTo(info, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35, ease: 'none' }, 0.45)
            .from(number, { autoAlpha: 0, scale: 1.08, duration: 0.9 }, 0.25)
            .fromTo(shadow, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'none', clearProps: 'opacity' }, 0.6)
            .from(items, { y: 26, autoAlpha: 0, duration: 0.7, stagger: 0.07 }, 0.5)
            .fromTo(closeButton, { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.4, ease: 'back.out(2.2)' }, 0.75);

        if (chars) timeline.from(chars, { yPercent: 115, duration: 0.8, ease: 'power4.out', stagger: 0.025 }, 0.55);
        else timeline.from(slots.name, { y: 26, autoAlpha: 0, duration: 0.7 }, 0.5);

        run(timeline).then(() => {
            if (ticket !== turn) return;
            const layer = float.firstElementChild?.querySelector('.dev-figure');
            if (layer) layer.style.visibility = '';
            clearFlyer();
            releaseName();
            startIdle();
        });
    }

    function open(index) {
        if (dialog.open || !team[index]) return;

        closing = false;
        current = index;
        showMember(team[index]);
        setAway(index);
        preload(index);
        document.documentElement.classList.add('dev-modal-open');
        dialog.showModal();
        requestAnimationFrame(() => dialog.classList.add('is-open'));

        if (canAnimate()) playOpen(index);
    }

    async function step(delta, point) {
        if (!dialog.open || closing || team.length < 2) return;
        if (active.size) settle();

        const { gsap } = window;
        const next = (current + delta + team.length) % team.length;
        const dev = team[next];
        const direction = delta > 0 ? 1 : -1;

        current = next;
        setAway(next);
        announce(dev);
        preload(next);

        if (!canAnimate()) {
            showMember(dev);
            return;
        }

        const ticket = ++turn;
        const stageBox = stage.getBoundingClientRect();
        const origin = point ?? { x: direction > 0 ? stageBox.width : 0, y: stageBox.height / 2 };
        const reach = Math.hypot(Math.max(origin.x, stageBox.width - origin.x), Math.max(origin.y, stageBox.height - origin.y));
        const outgoing = float.firstElementChild;

        number.className = `dev-number dev-tone-${dev.tone}`;
        track.style.setProperty('--i', dev.index);
        wipe.className = `dev-wipe dev-tone-${dev.tone}`;

        const wipeDone = run(gsap.timeline()
            .set(wipe, { visibility: 'visible' })
            .fromTo(wipe, { clipPath: circle(origin, 0) }, { clipPath: circle(origin, reach), duration: 0.85, ease: 'power3.inOut' }));

        await run(gsap.timeline({ defaults: { ease: 'power2.in' } })
            .to(outgoing, { x: -direction * 80, rotation: -direction * 8, scale: 0.9, autoAlpha: 0, duration: 0.36 }, 0)
            .to(blocks, { y: -14, autoAlpha: 0, duration: 0.22, stagger: 0.025 }, 0));
        if (ticket !== turn) return;

        const incoming = createLayer(dev);
        fillPanel(dev);
        gsap.set(blocks, { clearProps: 'opacity,visibility,transform' });
        float.replaceChildren(incoming);

        const chars = splitNameChars();
        const items = [slots.eyebrow, slots.role, slots.bio, slots.specs, slots.actions];
        const reveal = gsap.timeline({ defaults: { ease: 'power3.out' } })
            .fromTo(incoming, { x: direction * 90, y: -80, rotation: direction * 9, scale: 0.9, autoAlpha: 0 }, { x: 0, y: 0, rotation: 0, scale: 1, autoAlpha: 1, duration: 0.95, ease: 'back.out(1.5)' }, 0)
            .fromTo(items, { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, stagger: 0.06 }, 0.1);

        if (chars) reveal.from(chars, { yPercent: 115, duration: 0.75, ease: 'power4.out', stagger: 0.025 }, 0.1);
        else reveal.fromTo(slots.name, { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6 }, 0.1);

        await run(reveal);
        if (ticket !== turn) return;
        releaseName();
        await wipeDone;
        if (ticket !== turn) return;

        sheet.className = `dev-sheet dev-tone-${dev.tone}`;
        gsap.set(wipe, { clearProps: 'all' });
    }

    function finishClose() {
        setAway(-1);
        if (dialog.open) dialog.close();
    }

    function requestClose() {
        if (!dialog.open || closing) return;
        closing = true;
        if (active.size || flyer) settle();
        stopIdle();

        if (!canAnimate()) {
            finishClose();
            return;
        }

        const { gsap } = window;
        const ticket = ++turn;
        const card = cards[current];
        const edge = card.getBoundingClientRect();
        if (edge.top < 0 || edge.bottom > window.innerHeight) card.scrollIntoView({ block: 'center', behavior: 'instant' });

        const sheetBox = sheet.getBoundingClientRect();
        const target = float.firstElementChild.querySelector('.dev-figure');
        const from = target.getBoundingClientRect();
        const to = card.querySelector('.dev-figure').getBoundingClientRect();
        const toPath = insetPath(card.getBoundingClientRect(), sheetBox, radiusOf(card));

        flyer = createFlyer(target, from);
        target.style.visibility = 'hidden';

        const timeline = gsap.timeline({ defaults: { ease: 'power3.inOut' } })
            .to(info, { autoAlpha: 0, duration: 0.25, ease: 'none' }, 0)
            .to(closeButton, { opacity: 0, scale: 0.6, duration: 0.2, ease: 'power2.in' }, 0)
            .to(number, { autoAlpha: 0, duration: 0.3, ease: 'none' }, 0)
            .to(shadow, { opacity: 0, duration: 0.2, ease: 'none' }, 0)
            .to(flyer, { x: to.left - from.left, y: to.top - from.top, scale: to.width / from.width, duration: 0.85 }, 0.05)
            .to(sheet, { clipPath: toPath, duration: 0.85 }, 0.1)
            .to(sheet, { autoAlpha: 0, duration: 0.3, ease: 'none' }, 0.65)
            .add(() => dialog.classList.remove('is-open'), 0.3);

        run(timeline).then(() => {
            if (ticket === turn) finishClose();
        });
    }

    function stagePoint(element, delta) {
        const box = stage.getBoundingClientRect();
        const rect = element.getBoundingClientRect();
        const middle = rect.top + rect.height / 2 - box.top;
        return { x: delta > 0 ? box.width : 0, y: Math.min(box.height, Math.max(0, middle)) };
    }

    dialog.addEventListener('click', (event) => {
        if (event.target === dialog || event.target.closest('.dev-close')) return requestClose();

        const button = event.target.closest('[data-step]');
        if (!button) return;
        const delta = Number(button.dataset.step);
        step(delta, stagePoint(button, delta));
    });

    dialog.addEventListener('cancel', (event) => {
        event.preventDefault();
        requestClose();
    });

    dialog.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowRight') step(1);
        if (event.key === 'ArrowLeft') step(-1);
    });

    dialog.addEventListener('close', () => {
        stopActive();
        stopIdle();
        clearFlyer();
        releaseName();
        setAway(-1);
        document.documentElement.classList.remove('dev-modal-open');
        dialog.classList.remove('is-open');

        if (window.gsap) {
            window.gsap.set([...blocks, info, closeButton, pager].filter(Boolean), { clearProps: 'opacity,visibility,transform' });
            window.gsap.set(number, { clearProps: 'opacity,visibility' });
            window.gsap.set([sheet, wipe], { clearProps: 'all' });
        }

        cards[current]?.querySelector('.dev-card-open')?.focus({ preventScroll: true });
        current = -1;
        closing = false;
    });

    stage.addEventListener('pointermove', (event) => {
        if (event.pointerType !== 'mouse' || !aim) return;
        const box = stage.getBoundingClientRect();
        aim((event.clientX - box.left) / box.width - 0.5, (event.clientY - box.top) / box.height - 0.5);
    });

    stage.addEventListener('pointerleave', () => aim?.(0, 0));

    stage.addEventListener('pointerdown', (event) => {
        if (event.pointerType !== 'mouse') swipe = { x: event.clientX, y: event.clientY };
    });

    stage.addEventListener('pointercancel', () => {
        swipe = null;
    });

    stage.addEventListener('pointerup', (event) => {
        if (!swipe) return;
        const dx = event.clientX - swipe.x;
        const dy = event.clientY - swipe.y;
        swipe = null;

        if (Math.abs(dx) < SWIPE_DISTANCE || Math.abs(dx) < Math.abs(dy) * 1.4) return;
        const box = stage.getBoundingClientRect();
        step(dx < 0 ? 1 : -1, { x: dx < 0 ? box.width : 0, y: box.height / 2 });
    });

    return { open };
}