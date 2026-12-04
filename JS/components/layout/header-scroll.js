const THRESHOLD = 6;
const TOP_MARGIN = 10;

export function initHeaderScroll(header) {
    const wrapper = header.parentElement;
    const bar = header.querySelector('.announcement-bar');
    const menuToggle = header.querySelector('#menu-toggle');

    if (!wrapper) return;

    wrapper.classList.add('header-sticky');

    let barHeight = 0;
    let lastY = Math.max(window.scrollY, 0);
    let pending = false;

    const show = () => wrapper.classList.remove('header-hidden');
    const hide = () => wrapper.classList.add('header-hidden');

    const measureBar = () => {
        barHeight = bar ? bar.offsetHeight : 0;
        wrapper.style.setProperty('--bar-height', `${barHeight}px`);
    };

    const measureProgress = () => {
        const total = document.documentElement.scrollHeight - window.innerHeight;
        const value = total > 0 ? Math.min(Math.max(window.scrollY / total, 0), 1) : 0;
        header.style.setProperty('--progress', value.toFixed(4));
    };

    const update = () => {
        pending = false;

        const y = Math.max(window.scrollY, 0);

        measureProgress();
        wrapper.classList.toggle('header-shadow', y > barHeight);

        if (menuToggle && menuToggle.checked) {
            show();
            lastY = y;
            return;
        }

        if (y <= barHeight + TOP_MARGIN) {
            show();
            lastY = y;
            return;
        }

        const delta = y - lastY;

        if (Math.abs(delta) < THRESHOLD) return;

        if (delta > 0) hide();
        else show();

        lastY = y;
    };

    const requestUpdate = () => {
        if (pending) return;
        pending = true;
        window.requestAnimationFrame(update);
    };

    measureBar();
    update();

    window.addEventListener('scroll', requestUpdate, { passive: true });

    window.addEventListener('resize', () => {
        measureBar();
        requestUpdate();
    });

    if (bar && 'ResizeObserver' in window) {
        new ResizeObserver(() => {
            measureBar();
            requestUpdate();
        }).observe(bar);
    }

    if (menuToggle) menuToggle.addEventListener('change', requestUpdate);

    header.addEventListener('focusin', show);
}
