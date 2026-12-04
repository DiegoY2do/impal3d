const AUTOPLAY_MS = 3500;
const RESUME_MS = 6000;

const BENEFITS = [
    { icon: 'bi-truck', title: 'Envío gratis', text: 'En compras desde $999 MXN' },
    { icon: 'bi-shield-check', title: 'Pago seguro', text: 'Tarjeta, OXXO, SPEI y PayPal' },
    { icon: 'bi-arrow-counterclockwise', title: 'Devoluciones', text: '30 días en piezas de catálogo' },
    { icon: 'bi-chat-dots', title: 'Soporte directo', text: 'Por WhatsApp, lun a sáb' },
];

export function renderBenefits() {
    const cards = BENEFITS.map((benefit) => `
        <li class="benefits__card">
            <span class="benefits__icon" aria-hidden="true"><i class="bi ${benefit.icon}"></i></span>
            <div class="benefits__info">
                <strong class="benefits__title">${benefit.title}</strong>
                <small class="benefits__text">${benefit.text}</small>
            </div>
        </li>
    `).join('');

    const dots = BENEFITS.map((benefit, index) => `
        <button class="benefits__dot" type="button" aria-label="Ver beneficio ${index + 1}: ${benefit.title}"></button>
    `).join('');

    return `
        <section class="benefits" aria-label="Beneficios de comprar en Impal3D">
            <div class="benefits__inner container-max">
                <ul class="benefits__list">${cards}</ul>
                <div class="benefits__dots">${dots}</div>
            </div>
        </section>
    `;
}

function startSlider(section) {
    const list = section.querySelector('.benefits__list');
    const cards = [...list.querySelectorAll('.benefits__card')];
    const dots = [...section.querySelectorAll('.benefits__dot')];
    const mobile = window.matchMedia('(max-width: 575.98px)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let current = 0;
    let timer = null;
    let resumeTimer = null;
    let visible = false;
    let frame = 0;

    const setActive = (index) => {
        current = index;
        dots.forEach((dot, i) => {
            dot.classList.toggle('is-active', i === index);
            dot.setAttribute('aria-current', i === index ? 'true' : 'false');
        });
    };

    const goTo = (index, smooth = true) => {
        const card = cards[index];
        if (!card) return;
        const left = card.offsetLeft - (list.clientWidth - card.offsetWidth) / 2;
        list.scrollTo({ left, behavior: smooth ? 'smooth' : 'auto' });
    };

    const nearest = () => {
        const center = list.scrollLeft + list.clientWidth / 2;
        let best = 0;
        let distance = Infinity;
        cards.forEach((card, i) => {
            const d = Math.abs(card.offsetLeft + card.offsetWidth / 2 - center);
            if (d < distance) {
                distance = d;
                best = i;
            }
        });
        return best;
    };

    const stop = () => {
        clearInterval(timer);
        timer = null;
    };

    const play = () => {
        stop();
        if (!mobile.matches || reduced.matches || !visible) return;
        timer = setInterval(() => goTo((current + 1) % cards.length), AUTOPLAY_MS);
    };

    const pause = () => {
        stop();
        clearTimeout(resumeTimer);
        resumeTimer = setTimeout(play, RESUME_MS);
    };

    list.addEventListener('scroll', () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => setActive(nearest()));
    }, { passive: true });

    ['pointerdown', 'touchstart', 'wheel'].forEach((name) => list.addEventListener(name, pause, { passive: true }));

    dots.forEach((dot, i) => dot.addEventListener('click', () => {
        goTo(i);
        pause();
    }));

    const syncMode = () => {
        if (mobile.matches) goTo(current, false);
        else list.scrollTo({ left: 0, behavior: 'auto' });
        play();
    };

    mobile.addEventListener('change', syncMode);
    reduced.addEventListener('change', play);

    if ('IntersectionObserver' in window) {
        new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            play();
        }, { threshold: 0.4 }).observe(section);
    } else {
        visible = true;
    }

    setActive(0);
    syncMode();
}

function startBenefits(section) {
    if (section.dataset.ready) return;
    section.dataset.ready = 'true';

    startSlider(section);

    if (!window.gsap || !window.ScrollTrigger) return;

    gsap.registerPlugin(ScrollTrigger);

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
        const cards = gsap.utils.toArray('.benefits__card', section);

        gsap.set(cards, { y: 24, opacity: 0 });

        ScrollTrigger.create({
            trigger: section,
            start: 'top 88%',
            once: true,
            onEnter: () => gsap.to(cards, {
                y: 0,
                opacity: 1,
                duration: 0.8,
                ease: 'power3.out',
                stagger: 0.09,
                clearProps: 'opacity,transform',
            }),
        });
    });
}

export function initBenefits() {
    const section = document.querySelector('.benefits');

    if (section) {
        startBenefits(section);
        return;
    }

    const observer = new MutationObserver(() => {
        const found = document.querySelector('.benefits');
        if (!found) return;
        observer.disconnect();
        startBenefits(found);
    });

    observer.observe(document.body, { childList: true, subtree: true });
}

initBenefits();
