import { iniciarPagina, montar, montarSlider } from '../core/pagina.js';
import { renderHero } from '../components/home/hero.js';
import { renderBenefits } from '../components/home/benefits.js';
import { renderCategories } from '../components/home/categories.js';
import { renderNovedades } from '../components/home/novedades.js';
import { renderPromoBanner } from '../components/shared/promo-banner.js';
import { renderBrands } from '../components/shared/brands.js';
import { renderPreguntasRapidas } from '../components/shared/preguntas-rapidas.js';
import { renderResenas, initResenas } from '../components/shared/resenas.js';
import { renderSliderDestacados } from '../components/tienda/slider-destacados.js';
import { renderSliderOfertas } from '../components/tienda/slider-ofertas.js';
import { cargarResenas } from '../api/resenas.js';
import { cargarNovedades } from '../api/novedades.js';

iniciarPagina(async () => {
    montar('#hero', renderHero);
    montar('#benefits', renderBenefits);
    montar('#categories', renderCategories);
    montar('#promo-banner', renderPromoBanner);

    montarSlider('#slider-destacados', renderSliderDestacados, 'destacados');
    montarSlider('#slider-ofertas', renderSliderOfertas, 'ofertas');

    montar('#brands', renderBrands);
    montar('#preguntas-rapidas', renderPreguntasRapidas);

    const [resenas, novedades] = await Promise.all([cargarResenas(), cargarNovedades()]);
    montar('#resenas', () => renderResenas(resenas), initResenas);
    montar('#novedades', () => renderNovedades(novedades));
});
