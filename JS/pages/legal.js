import { renderNavbar } from '../components/layout/header.js';
import { renderFooter } from '../components/layout/footer.js';
import { initCarritoGlobal } from '../core/carrito-store.js';
import { initCarritoMini } from '../components/carrito/carrito-mini.js';

function mount(selector, renderFn) {
    const el = document.querySelector(selector);
    if (!el) return;
    el.innerHTML = renderFn();
}

mount('#header', renderNavbar);
mount('#footer', renderFooter);

initCarritoGlobal();
initCarritoMini();