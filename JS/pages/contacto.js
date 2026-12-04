import { iniciarPagina, montar } from '../core/pagina.js';
import { renderContactForm } from '../components/contacto/contact-form.js';
import { initContactForm } from '../components/contacto/contact-validation.js';
import { renderUbicacion } from '../components/contacto/ubicacion.js';
import { renderPreguntasRapidas } from '../components/shared/preguntas-rapidas.js';

iniciarPagina(() => {
    montar('#contactform', renderContactForm, initContactForm);
    montar('#preguntas-rapidas', renderPreguntasRapidas);
    montar('#ubicacion', renderUbicacion);
});
