import { iniciarPagina, montar } from '../core/pagina.js';
import { renderPreguntas, initPreguntas } from '../components/preguntas/preguntas.js';

iniciarPagina(() => {
    montar('#preguntas-frecuentes', renderPreguntas, initPreguntas);
});
