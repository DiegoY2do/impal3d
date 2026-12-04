import { iniciarPagina, montar } from '../core/pagina.js';
import { renderCatalogo } from '../components/tienda/catalogo-productos.js';
import { renderPromoBanner } from '../components/shared/promo-banner.js';
import { renderResenas, initResenas } from '../components/shared/resenas.js';
import { cargarResenas } from '../api/resenas.js';

iniciarPagina(async () => {
    renderCatalogo('#catalogo');
    montar('#promo-banner', renderPromoBanner);

    const resenas = await cargarResenas();
    montar('#resenas', () => renderResenas(resenas), initResenas);
});
