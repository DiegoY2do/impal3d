import { renderNavbar } from './components/header.js';
import { renderFooter } from './components/footer.js';
import { renderCarritoEncabezado } from './components/carritoencabezado.js';
import { renderCarritoContenido } from './components/carritocontenido.js';

const header = document.querySelector('#header');
header.innerHTML = renderNavbar();

const carritoencabezado = document.querySelector('#carritoencabezado');
carritoencabezado.innerHTML = renderCarritoEncabezado();

const carritocontenido = document.querySelector('#carritocontenido');
carritocontenido.innerHTML = renderCarritoContenido();

const footer = document.querySelector('#footer');
footer.innerHTML = renderFooter();
