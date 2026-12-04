import { iniciarPagina, montar, montarSlider } from '../core/pagina.js';
import { renderCarrito, initCarrito } from '../components/carrito/carrito-lista.js';
import { renderSliderDestacados } from '../components/tienda/slider-destacados.js';

iniciarPagina(() => {
    montar('#carrito', renderCarrito, initCarrito);
    montarSlider('#slider-destacados', renderSliderDestacados, 'destacados');
});
