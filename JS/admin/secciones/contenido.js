import { IMAGENES_SITIO, guardarContenido, leerContenido } from '../../api/admin-demo.js';
import { estadoCupon, leerCupones } from '../../api/cupones.js';
import { abrirCajon } from '../components/cajon.js';
import { icono } from '../components/iconos.js';
import { montarTopbar } from '../components/topbar.js';
import { toast } from '../components/toast.js';
import { esc } from '../components/util.js';
import { ESTADOS_CUPON_UI, avisoDemo, campoError, limpiarError, mostrarErrores, pillSimple, pintarConFoco } from './kit.js';

const FORMATO_CODIGO = /^[A-Z0-9_-]{3,20}$/;
const FORMATO_ENLACE = /^(?:https?:\/\/\S+|(?!\/\/)[\w./-][\w./%?=&#-]*)$/i;
const MAX_ANUNCIO = 120;
const MAX_COLECCIONES = 8;
const CATEGORIAS = ['Guías', 'Ideas', 'Taller', 'Novedades'];

function vistaAnuncio({ active, text, code }) {
    return `<div class="ct-anuncio${active ? '' : ' is-apagado'}"><span>${esc(text || 'Escribe el mensaje de la barra')}</span>${code ? `<b>${esc(code)}</b>` : ''}</div>`;
}

function tarjetaAnuncio(anuncio) {
    return `
        <section class="pn-card">
            <div class="pn-card__cab"><h2>Barra de anuncio</h2><span class="pk-subtitulo">Se ve arriba en toda la tienda</span></div>
            <div data-vista-anuncio>${vistaAnuncio(anuncio)}</div>
            <form class="pk-form" data-form="anuncio" novalidate>
                <div class="pn-toggles">
                    <label class="pn-toggle">
                        <span>Mostrar la barra</span>
                        <input type="checkbox" name="active" ${anuncio.active ? 'checked' : ''}>
                        <i></i>
                    </label>
                </div>
                <div class="pn-campo">
                    <label for="ct-texto">Mensaje</label>
                    <input class="pn-input" id="ct-texto" name="text" maxlength="${MAX_ANUNCIO}" autocomplete="off" value="${esc(anuncio.text)}">
                    ${campoError('text')}
                </div>
                <div class="pn-campo pn-campo--corto">
                    <label for="ct-codigo">Código de descuento <span class="pn-hint">(opcional)</span></label>
                    <input class="pn-input pk-mono" id="ct-codigo" name="code" maxlength="20" autocomplete="off" spellcheck="false" value="${esc(anuncio.code)}">
                    ${campoError('code')}
                </div>
                <p class="pk-nota" data-aviso-codigo hidden></p>
                <div class="cf-pie">
                    <button type="submit" class="pn-btn pn-btn--primario">Guardar anuncio</button>
                </div>
            </form>
        </section>`;
}

function filaColeccion(coleccion, indice) {
    return `
        <div class="ct-fila" data-fila>
            <div class="pn-campo">
                <input class="pn-input" name="nombre-${indice}" maxlength="60" autocomplete="off" placeholder="Nombre en el menú" aria-label="Nombre de la colección ${indice + 1}" value="${esc(coleccion.name)}">
                ${campoError(`nombre-${indice}`)}
            </div>
            <div class="pn-campo">
                <input class="pn-input" name="enlace-${indice}" maxlength="200" autocomplete="off" spellcheck="false" placeholder="productos.html" aria-label="Enlace de la colección ${indice + 1}" value="${esc(coleccion.url)}">
                ${campoError(`enlace-${indice}`)}
            </div>
            <button type="button" class="pk-icono-btn pk-icono-btn--peligro" data-quitar aria-label="Quitar la colección ${indice + 1}">${icono('papelera', 16)}</button>
        </div>`;
}

const filasColeccion = (lista) => (lista.length
    ? lista.map(filaColeccion).join('')
    : '<p class="pn-hint">Sin colecciones: el menú no mostrará ninguna.</p>');

function tarjetaColecciones(colecciones) {
    return `
        <section class="pn-card">
            <div class="pn-card__cab"><h2>Colecciones del menú</h2><span class="pk-subtitulo">Hasta ${MAX_COLECCIONES}</span></div>
            <form class="pk-form" data-form="colecciones" novalidate>
                <div class="ct-filas" data-filas>${filasColeccion(colecciones)}</div>
                <div>
                    <button type="button" class="pn-btn pn-btn--secundario pn-btn--sm" data-agregar>${icono('plus', 16)} Agregar colección</button>
                </div>
                <div class="cf-pie">
                    <button type="submit" class="pn-btn pn-btn--primario">Guardar colecciones</button>
                </div>
            </form>
        </section>`;
}

function tarjetaNovedad(novedad) {
    return `
        <article class="ct-novedad" data-id="${novedad.id}">
            <img class="ct-novedad__img" src="${esc(novedad.image)}" alt="" loading="lazy">
            <div class="ct-novedad__cuerpo">
                <div>${pillSimple('acento', novedad.category)}</div>
                <h3>${esc(novedad.title)}</h3>
                <p>${esc(novedad.excerpt)}</p>
                <div class="ct-novedad__pie">
                    <label class="pn-toggle">
                        <span>${novedad.published ? 'Publicada' : 'Oculta'}</span>
                        <input type="checkbox" data-publicar ${novedad.published ? 'checked' : ''} aria-label="Publicar «${esc(novedad.title)}»">
                        <i></i>
                    </label>
                    <button type="button" class="pn-btn pn-btn--secundario pn-btn--sm" data-editar>${icono('lapiz', 16)} Editar</button>
                </div>
            </div>
        </article>`;
}

function formularioNovedad(novedad) {
    return `
        <form class="pk-form" id="nv-form" novalidate>
            <div class="pn-campo">
                <label for="nv-category">Categoría</label>
                <input class="pn-input" id="nv-category" name="category" list="nv-categorias" maxlength="30" autocomplete="off" value="${esc(novedad.category)}">
                <datalist id="nv-categorias">${CATEGORIAS.map((categoria) => `<option value="${esc(categoria)}"></option>`).join('')}</datalist>
                ${campoError('category')}
            </div>
            <div class="pn-campo">
                <label for="nv-title">Título</label>
                <input class="pn-input" id="nv-title" name="title" maxlength="90" autocomplete="off" value="${esc(novedad.title)}">
                ${campoError('title')}
            </div>
            <div class="pn-campo">
                <label for="nv-excerpt">Resumen</label>
                <textarea class="pn-input" id="nv-excerpt" name="excerpt" maxlength="200">${esc(novedad.excerpt)}</textarea>
                ${campoError('excerpt')}
            </div>
            <div class="pn-campo pn-campo--corto">
                <label for="nv-readingTime">Minutos de lectura</label>
                <input class="pn-input" id="nv-readingTime" name="readingTime" inputmode="numeric" autocomplete="off" value="${esc(novedad.readingTime)}">
                ${campoError('readingTime')}
            </div>
        </form>`;
}

function tarjetaImagenes() {
    return `
        <section class="pn-card">
            <div class="pn-card__cab"><h2>Imágenes del sitio</h2><span class="pk-subtitulo">Solo lectura</span></div>
            <p class="pn-hint">Para cambiar una imagen, reemplaza el archivo con el mismo nombre en la ruta que ves debajo y la tienda lo mostrará al recargar.</p>
            <div class="ct-imagenes">
                ${IMAGENES_SITIO.map((imagen) => `
                <figure class="ct-imagen">
                    <img src="${esc(imagen.archivo)}" alt="${esc(imagen.alt)}" loading="lazy">
                    <figcaption>
                        <strong>${esc(imagen.nombre)}</strong>
                        <small>${esc(imagen.lugar)}</small>
                        <small class="pk-mono">${esc(imagen.archivo)}</small>
                    </figcaption>
                </figure>`).join('')}
            </div>
        </section>`;
}

function validarAnuncio({ active, text, code }) {
    const errores = {};
    if (active && !text) errores.text = 'Escribe el mensaje de la barra.';
    if (text.length > MAX_ANUNCIO) errores.text = `Máximo ${MAX_ANUNCIO} caracteres.`;
    if (code && !FORMATO_CODIGO.test(code)) errores.code = 'Usa de 3 a 20 letras, números, guion o guion bajo.';
    return Object.keys(errores).length ? errores : null;
}

function validarColecciones(lista) {
    const errores = {};
    lista.forEach((coleccion, indice) => {
        if (!coleccion.name) errores[`nombre-${indice}`] = 'Escribe el nombre.';
        if (!coleccion.url) errores[`enlace-${indice}`] = 'Escribe el enlace.';
        else if (!FORMATO_ENLACE.test(coleccion.url)) errores[`enlace-${indice}`] = 'Usa una página de la tienda (productos.html) o una URL que empiece con https://.';
    });
    return Object.keys(errores).length ? errores : null;
}

function validarNovedad({ category, title, excerpt, readingTime }) {
    const errores = {};
    if (!category) errores.category = 'Escribe la categoría.';
    if (!title) errores.title = 'Escribe el título.';
    if (!excerpt) errores.excerpt = 'Escribe un resumen corto.';
    const minutos = /^\d{1,2}$/.test(String(readingTime).trim()) ? Number(readingTime) : Number.NaN;
    if (!(minutos >= 1 && minutos <= 60)) errores.readingTime = 'Escribe un número de minutos entre 1 y 60.';
    return Object.keys(errores).length ? { errores } : { valor: { category, title, excerpt, readingTime: minutos } };
}

export async function montar(contenedor, vigente) {
    const [contenido, cupones] = await Promise.all([leerContenido(), leerCupones()]);
    if (!vigente()) return;

    montarTopbar({ titulo: 'Contenido', subtitulo: 'Anuncio, menú y novedades de la tienda' });

    contenedor.innerHTML = `
        <div class="pk-pila">
            ${avisoDemo('Lo que guardes aquí se queda en este navegador y todavía no cambia la tienda. Con el back conectado, estos cambios se publicarán en el sitio.')}
            <div class="pk-dos-col">
                ${tarjetaAnuncio(contenido.anuncio)}
                ${tarjetaColecciones(contenido.colecciones)}
            </div>
            <section class="pn-card">
                <div class="pn-card__cab"><h2>Novedades</h2><span class="pk-subtitulo">Notas que se muestran en Inicio</span></div>
                <div class="ct-novedades" data-novedades></div>
            </section>
            ${tarjetaImagenes()}
        </div>`;

    const raiz = contenedor.firstElementChild;
    const formAnuncio = raiz.querySelector('[data-form="anuncio"]');
    const formColecciones = raiz.querySelector('[data-form="colecciones"]');
    const cajaNovedades = raiz.querySelector('[data-novedades]');

    const leerAnuncio = () => ({
        active: formAnuncio.elements.active.checked,
        text: formAnuncio.elements.text.value.trim(),
        code: formAnuncio.elements.code.value.trim().toUpperCase(),
    });

    const leerColecciones = () => [...formColecciones.querySelectorAll('[data-fila]')].map((fila) => ({
        name: fila.querySelector('[name^="nombre-"]').value.trim(),
        url: fila.querySelector('[name^="enlace-"]').value.trim(),
    }));

    function pintarAnuncio() {
        const valores = leerAnuncio();
        raiz.querySelector('[data-vista-anuncio]').innerHTML = vistaAnuncio(valores);

        const aviso = formAnuncio.querySelector('[data-aviso-codigo]');
        const cupon = valores.code ? cupones.find((candidato) => candidato.code.toLowerCase() === valores.code.toLowerCase()) : null;
        let mensaje = '';
        if (valores.code && FORMATO_CODIGO.test(valores.code)) {
            if (!cupon) mensaje = 'Ese código no existe en Cupones: la barra lo mostrará, pero no dará descuento.';
            else if (estadoCupon(cupon) !== 'activo') mensaje = `El cupón ${cupon.code} está ${ESTADOS_CUPON_UI[estadoCupon(cupon)].texto.toLowerCase()}: la barra lo mostrará, pero no dará descuento.`;
        }
        aviso.textContent = mensaje;
        aviso.hidden = !mensaje;
    }

    function pintarNovedades() {
        pintarConFoco(cajaNovedades, contenido.novedades.length
            ? contenido.novedades.map(tarjetaNovedad).join('')
            : '<p class="pn-hint">Todavía no hay novedades.</p>');
    }

    async function persistir(mensajeExito) {
        try {
            await guardarContenido(contenido);
            toast(mensajeExito);
            return true;
        } catch (error) {
            toast(error.message, 'error');
            return false;
        }
    }

    function editarNovedad(novedad) {
        const cajon = abrirCajon({
            titulo: 'Editar novedad',
            subtitulo: novedad.title,
            contenido: formularioNovedad(novedad),
            pie: `<button type="button" class="pn-btn pn-btn--secundario" data-cajon-cerrar>Cancelar</button>
                  <button type="submit" form="nv-form" class="pn-btn pn-btn--primario">Guardar cambios</button>`,
            volverA: () => cajaNovedades.querySelector(`[data-id="${novedad.id}"] [data-editar]`),
        });
        const form = cajon.cuerpo.querySelector('#nv-form');

        form.addEventListener('input', (evento) => limpiarError(evento.target));
        form.addEventListener('submit', async (evento) => {
            evento.preventDefault();
            const { errores, valor } = validarNovedad({
                category: form.elements.category.value.trim(),
                title: form.elements.title.value.trim(),
                excerpt: form.elements.excerpt.value.trim(),
                readingTime: form.elements.readingTime.value,
            });
            mostrarErrores(form, errores ?? {});
            if (errores) {
                toast('Revisa los campos marcados.', 'error');
                return;
            }

            Object.assign(novedad, valor);
            if (await persistir('Novedad guardada.')) {
                cajon.cerrar();
                pintarNovedades();
            }
        });
    }

    raiz.addEventListener('input', (evento) => {
        if (evento.target.closest('[data-form="anuncio"]')) {
            limpiarError(evento.target);
            if (evento.target.name === 'code') evento.target.value = evento.target.value.toUpperCase().replace(/\s+/g, '');
            pintarAnuncio();
        } else if (evento.target.closest('[data-form="colecciones"]')) {
            limpiarError(evento.target);
        }
    });

    raiz.addEventListener('change', async (evento) => {
        if (evento.target.closest('[data-form="anuncio"]')) {
            pintarAnuncio();
            return;
        }

        if (!evento.target.matches('[data-publicar]')) return;
        const novedad = contenido.novedades.find((candidata) => candidata.id === Number(evento.target.closest('[data-id]').dataset.id));
        if (!novedad) return;
        novedad.published = evento.target.checked;
        if (await persistir(novedad.published ? 'Novedad publicada.' : 'Novedad oculta.')) pintarNovedades();
        else {
            novedad.published = !novedad.published;
            pintarNovedades();
        }
    });

    raiz.addEventListener('click', (evento) => {
        if (evento.target.closest('[data-agregar]')) {
            const lista = leerColecciones();
            if (lista.length >= MAX_COLECCIONES) {
                toast(`El menú admite hasta ${MAX_COLECCIONES} colecciones.`, 'aviso');
                return;
            }
            lista.push({ name: '', url: '' });
            formColecciones.querySelector('[data-filas]').innerHTML = filasColeccion(lista);
            formColecciones.querySelector(`[name="nombre-${lista.length - 1}"]`).focus();
            return;
        }

        const quitar = evento.target.closest('[data-quitar]');
        if (quitar) {
            const lista = leerColecciones();
            const indice = [...formColecciones.querySelectorAll('[data-fila]')].indexOf(quitar.closest('[data-fila]'));
            lista.splice(indice, 1);
            formColecciones.querySelector('[data-filas]').innerHTML = filasColeccion(lista);
            (formColecciones.querySelector('[data-quitar]') ?? formColecciones.querySelector('[data-agregar]')).focus();
            return;
        }

        const editar = evento.target.closest('[data-editar]');
        if (editar) {
            const novedad = contenido.novedades.find((candidata) => candidata.id === Number(editar.closest('[data-id]').dataset.id));
            if (novedad) editarNovedad(novedad);
        }
    });

    formAnuncio.addEventListener('submit', async (evento) => {
        evento.preventDefault();
        const valores = leerAnuncio();
        const errores = validarAnuncio(valores);
        mostrarErrores(formAnuncio, errores ?? {});
        if (errores) {
            toast('Revisa los campos marcados.', 'error');
            return;
        }
        contenido.anuncio = valores;
        await persistir('Anuncio guardado.');
    });

    formColecciones.addEventListener('submit', async (evento) => {
        evento.preventDefault();
        const lista = leerColecciones();
        const errores = validarColecciones(lista);
        mostrarErrores(formColecciones, errores ?? {});
        if (errores) {
            toast('Revisa los campos marcados.', 'error');
            return;
        }
        contenido.colecciones = lista;
        await persistir('Colecciones guardadas.');
    });

    pintarAnuncio();
    pintarNovedades();
}
