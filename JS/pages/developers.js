import { iniciarPagina, montar } from '../core/pagina.js';
import { loadDevelopers } from '../api/developers.js';
import { normalizeDevelopers } from '../components/developers/developer-model.js';
import { renderDevelopers, initDevelopers } from '../components/developers/developers.js';

iniciarPagina(async () => {
    const team = normalizeDevelopers(await loadDevelopers());
    montar('#developers', () => renderDevelopers(team), () => initDevelopers(team));
});