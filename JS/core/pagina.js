import { renderNavbar } from '../components/layout/header.js';
import { renderFooter } from '../components/layout/footer.js';
import { initCarritoGlobal } from './carrito-store.js';
import { initCarritoMini } from '../components/carrito/carrito-mini.js';
import { initAnimaciones } from './animaciones.js';
import { initPreloader } from '../components/layout/preloader.js';


export function montar(selector, render, iniciar) {
    const contenedor = document.querySelector(selector);
    if (!contenedor) return null;
    contenedor.innerHTML = render();
    iniciar?.();
    return contenedor;
}

export function montarSlider(selector, renderizar, etiqueta) {
    if (document.querySelector(selector)) renderizar(selector, etiqueta);
}

export async function iniciarPagina(montarContenido) {
    initPreloader();
    montar('#header', renderNavbar);
    montar('#footer', renderFooter);
    initCarritoGlobal();
    initCarritoMini();

    try {
        await montarContenido?.();
    } catch (error) {
        console.error(error);
    }

    initAnimaciones();
}