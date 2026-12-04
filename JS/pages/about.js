import { iniciarPagina, montar } from '../core/pagina.js';
import { renderAboutHero } from '../components/nosotros/about-hero.js';
import { renderStatics, initStatics } from '../components/nosotros/statistics.js';
import { renderAboutValues } from '../components/nosotros/about-values.js';
import { renderTimeline } from '../components/nosotros/timeline.js';
import { renderTeam } from '../components/nosotros/team.js';
import { renderCompromiso } from '../components/nosotros/compromiso.js';
import { renderBrands } from '../components/shared/brands.js';
import { renderPromoBanner } from '../components/shared/promo-banner.js';

iniciarPagina(() => {
    montar('#abouthero', renderAboutHero);
    montar('#statistics', renderStatics, initStatics);
    montar('#aboutvalues', renderAboutValues);
    montar('#timeline', renderTimeline);
    montar('#team', renderTeam);
    montar('#brands', renderBrands);
    montar('#compromiso', renderCompromiso);
    montar('#promo-banner', renderPromoBanner);
});
