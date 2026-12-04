import { leerProductos, crearProducto, actualizarProducto, eliminarProducto } from '../../api/admin-productos.js';
import { ErrorApi } from '../../api/cliente.js';
import { recargar } from '../router.js';
import { montarTopbar } from './topbar.js';
import { renderImagenes, initImagenes } from './producto-imagenes.js';
import { renderPreview, actualizarPreview } from './producto-preview.js';
import { toast } from './toast.js';
import { icono } from './iconos.js';
import { esc } from './util.js';

const CATEGORIAS_BASE = ['Figuras articuladas', 'Decoración', 'Modelos a escala'];
const TEMAS_BASE = ['Terror', 'Anime', 'Videojuegos'];
const MAX_DESCRIPCION = 2000;
const LIMITES = { nombre: 120, tamano: 40, categoria: 60, tema: 60, coleccion: 40 };
const OPCION_NUEVA = '__nueva__';

const dosDigitos = (numero) => String(numero).padStart(2, '0');

function aInputLocal(valor) {
    const fecha = new Date(valor);
    if (!valor || Number.isNaN(fecha.getTime())) return '';
    return `${fecha.getFullYear()}-${dosDigitos(fecha.getMonth() + 1)}-${dosDigitos(fecha.getDate())}T${dosDigitos(fecha.getHours())}:${dosDigitos(fecha.getMinutes())}`;
}

function aIsoConZona(valorLocal) {
    const fecha = new Date(valorLocal);
    if (Number.isNaN(fecha.getTime())) return null;
    const minutos = -fecha.getTimezoneOffset();
    const absoluto = Math.abs(minutos);
    const zona = `${minutos >= 0 ? '+' : '-'}${dosDigitos(Math.floor(absoluto / 60))}:${dosDigitos(absoluto % 60)}`;
    return `${aInputLocal(fecha)}:00${zona}`;
}

const unicos = (lista) => [...new Set(lista.filter(Boolean))];

export async function montarProductoForm(contenedor, id, vigente) {
    const productos = await leerProductos();
    if (!vigente()) return;

    const existente = id == null ? null : productos.find((p) => p.id === id) || null;

    if (id != null && !existente) {
        montarTopbar({ volver: '#/productos', titulo: 'Producto no encontrado', subtitulo: 'Productos / Editar' });
        contenedor.innerHTML = `
            <section class="pn-card">
                <h2>No existe el producto ${esc(id)}</h2>
                <p class="pn-hint">Puede que lo hayas eliminado. <a href="#/productos">Volver a la lista</a></p>
            </section>`;
        return;
    }

    const categorias = unicos([...CATEGORIAS_BASE, ...productos.map((p) => p.category)]);
    const temas = unicos([...TEMAS_BASE, ...productos.map((p) => p.theme)]);
    const colecciones = unicos(productos.flatMap((p) => p.collections || []));

    montarTopbar(existente
        ? {
            volver: '#/productos',
            titulo: existente.name,
            subtitulo: `Productos / Editar · ID ${existente.id}`,
            acciones: [
                { texto: 'Ver en la tienda', href: `./producto.html?id=${existente.id}`, nuevaPestana: true },
                { texto: 'Guardar cambios', tipo: 'primario', submit: true, form: 'pf-form' },
            ],
        }
        : {
            volver: '#/productos',
            titulo: 'Nuevo producto',
            subtitulo: 'Productos / Agregar',
            acciones: [{ texto: 'Guardar producto', tipo: 'primario', submit: true, form: 'pf-form' }],
        });

    contenedor.innerHTML = renderProductoForm({ existente, categorias, temas });
    initProductoForm(contenedor, { existente, colecciones });
}

function renderSelectConNueva({ id, nombre, etiqueta, opciones, valor, vacio, nueva, nuevaEtiqueta, error, maximo }) {
    const items = opciones
        .map((opcion) => `<option value="${esc(opcion)}"${valor === opcion ? ' selected' : ''}>${esc(opcion)}</option>`)
        .join('');

    return `
    <div class="pn-campo">
        <label for="${id}">${etiqueta}</label>
        <select class="pn-input" id="${id}" name="${nombre}">
            <option value="" disabled${valor ? '' : ' selected'}>${vacio}</option>
            ${items}
            <option value="${OPCION_NUEVA}">${nueva}</option>
        </select>
        <input class="pn-input" name="${nombre}Nueva" type="text" maxlength="${maximo}" placeholder="${nuevaEtiqueta}" aria-label="${nuevaEtiqueta}" hidden>
        <small class="pn-error" data-error="${error}"></small>
    </div>`;
}

export function renderProductoForm({ existente, categorias, temas }) {
    const v = existente || {};
    const destacado = (v.collections || []).includes('destacados');

    return `
    <form id="pf-form" class="pf-layout" novalidate autocomplete="off">

        <div class="pf-col-principal">
            <section class="pn-card">
                <h2>Información general</h2>
                <div class="pn-campo">
                    <label for="pf-nombre">Nombre del producto</label>
                    <input class="pn-input" id="pf-nombre" name="name" type="text" maxlength="${LIMITES.nombre}" value="${esc(v.name)}" placeholder="Ej. Pennywise">
                    <small class="pn-error" data-error="name"></small>
                </div>
                <div class="pn-campo">
                    <label for="pf-descripcion">Descripción</label>
                    <textarea class="pn-input" id="pf-descripcion" name="description" rows="4" maxlength="${MAX_DESCRIPCION}" placeholder="Texto que se verá en la tienda">${esc(v.description)}</textarea>
                    <div class="pn-pie-campo">
                        <small class="pn-error" data-error="description"></small>
                        <span class="pn-contador" data-contador></span>
                    </div>
                </div>
                <div class="pn-campo pn-campo--corto">
                    <label for="pf-tamano">Tamaño (opcional)</label>
                    <input class="pn-input" id="pf-tamano" name="size" type="text" maxlength="${LIMITES.tamano}" value="${esc(v.size)}" placeholder="5 cm">
                    <small class="pn-error" data-error="size"></small>
                </div>
            </section>

            ${renderImagenes()}

            <section class="pn-card">
                <h2>Precio y oferta</h2>
                <div class="pn-grid-2">
                    <div class="pn-campo">
                        <label for="pf-precio">Precio (MXN)</label>
                        <input class="pn-input" id="pf-precio" name="price" type="number" min="0" step="any" value="${esc(v.price)}" placeholder="50">
                        <small class="pn-error" data-error="price"></small>
                    </div>
                    <div class="pn-campo">
                        <label for="pf-descuento">Descuento (%)</label>
                        <input class="pn-input" id="pf-descuento" name="discount" type="number" min="0" max="99" step="1" value="${esc(v.discount)}" placeholder="Sin descuento">
                        <small class="pn-error" data-error="discount"></small>
                    </div>
                </div>
                <div class="pn-campo">
                    <label for="pf-fin-oferta">Fin de la oferta (opcional)</label>
                    <input class="pn-input" id="pf-fin-oferta" name="offerEndsAt" type="datetime-local" value="${esc(aInputLocal(v.offerEndsAt))}">
                    <small class="pn-error" data-error="offerEndsAt"></small>
                </div>
                <p class="pn-hint">Si pones descuento, el producto se agrega solo a la colección «ofertas». Al llegar la fecha de fin, sale de la sección de ofertas.</p>
            </section>
        </div>

        <aside class="pf-col-lateral">
            <section class="pn-card">
                <h2>Estado</h2>
                <div class="pn-select-estado">
                    <i class="pn-punto" data-punto></i>
                    <select class="pn-input" name="estado" aria-label="Estado">
                        <option value="activo"${v.soldOut ? '' : ' selected'}>Activo</option>
                        <option value="agotado"${v.soldOut ? ' selected' : ''}>Agotado</option>
                    </select>
                </div>
                <p class="pn-hint" data-estado-hint></p>
            </section>

            <section class="pn-card">
                <h2>Organización</h2>
                ${renderSelectConNueva({
                    id: 'pf-categoria',
                    nombre: 'category',
                    etiqueta: 'Categoría',
                    opciones: categorias,
                    valor: v.category,
                    vacio: 'Selecciona una categoría',
                    nueva: '+ Nueva categoría…',
                    nuevaEtiqueta: 'Nombre de la nueva categoría',
                    error: 'category',
                    maximo: LIMITES.categoria,
                })}
                ${renderSelectConNueva({
                    id: 'pf-tema',
                    nombre: 'theme',
                    etiqueta: 'Tema',
                    opciones: temas,
                    valor: v.theme,
                    vacio: 'Selecciona un tema',
                    nueva: '+ Nuevo tema…',
                    nuevaEtiqueta: 'Nombre del nuevo tema',
                    error: 'theme',
                    maximo: LIMITES.tema,
                })}
                <div class="pn-campo">
                    <span class="pn-etiqueta">Colecciones y etiquetas</span>
                    <div class="pn-chips" data-chips></div>
                    <datalist id="pf-colecciones-lista"></datalist>
                    <small class="pn-error" data-error="collections"></small>
                    <small class="pn-hint">«Destacar en inicio» y las ofertas con descuento se agregan solas a las colecciones.</small>
                </div>
                <div class="pn-toggles">
                    <label class="pn-toggle">
                        <span>Mostrar insignia «Nuevo»</span>
                        <input type="checkbox" name="isNew" role="switch"${v.isNew ? ' checked' : ''}><i></i>
                    </label>
                    <label class="pn-toggle">
                        <span>Destacar en inicio</span>
                        <input type="checkbox" name="featured" role="switch"${destacado ? ' checked' : ''}><i></i>
                    </label>
                </div>
            </section>

            ${renderPreview()}

            ${existente ? '<button type="button" class="pf-eliminar" data-eliminar>Eliminar producto</button>' : ''}
        </aside>
    </form>`;
}

function initProductoForm(root, { existente, colecciones }) {
    const form = root.querySelector('#pf-form');
    const campo = (nombre) => form.elements[nombre];
    const $ = (selector) => form.querySelector(selector);

    let chips = existente
        ? (existente.collections || []).filter((coleccion) => coleccion !== 'destacados')
        : [];

    $('#pf-colecciones-lista').innerHTML = colecciones
        .filter((coleccion) => coleccion !== 'destacados')
        .map((coleccion) => `<option value="${esc(coleccion)}"></option>`)
        .join('');

    const imgs = initImagenes(root, {
        iniciales: existente?.images || [],
        onCambio: () => {
            if (imgs.cantidad()) form.querySelector('[data-error="images"]').textContent = '';
            refrescar();
        },
        onAviso: (texto) => toast(texto, 'aviso'),
    });

    function valorElegido(nombre) {
        return campo(nombre).value === OPCION_NUEVA
            ? campo(`${nombre}Nueva`).value.trim()
            : campo(nombre).value;
    }

    function leerProducto() {
        const descuento = Number(campo('discount').value);
        const fin = campo('offerEndsAt').value;
        const tamano = campo('size').value.trim();

        const producto = {
            name: campo('name').value.trim(),
            description: campo('description').value.trim(),
            category: valorElegido('category'),
            theme: valorElegido('theme'),
            collections: unicos([...(campo('featured').checked ? ['destacados'] : []), ...chips]),
            price: Number(campo('price').value),
        };

        if (tamano) producto.size = tamano;
        if (descuento > 0) producto.discount = descuento;
        if (fin) producto.offerEndsAt = aIsoConZona(fin);
        if (campo('estado').value === 'agotado') producto.soldOut = true;
        if (campo('isNew').checked) producto.isNew = true;
        return producto;
    }

    function validar(producto) {
        const errores = {};
        const textoDescuento = campo('discount').value;
        const numeroDescuento = Number(textoDescuento);
        const fin = campo('offerEndsAt').value;

        if (!producto.name) errores.name = 'El nombre es obligatorio.';
        if (!producto.description) errores.description = 'La descripción es obligatoria.';
        if (!producto.category) errores.category = 'Elige o escribe una categoría.';
        if (!producto.theme) errores.theme = 'Elige o escribe un tema.';
        if (campo('price').value === '' || !(producto.price > 0)) errores.price = 'Escribe un precio mayor a 0.';

        if (textoDescuento !== '' && numeroDescuento !== 0 && !(Number.isInteger(numeroDescuento) && numeroDescuento >= 1 && numeroDescuento <= 99)) {
            errores.discount = 'Debe ser un número entero entre 1 y 99.';
        } else if (producto.collections.includes('ofertas') && !producto.discount) {
            errores.discount = 'Está en «ofertas»: pon un descuento o quita esa colección.';
        }

        if (fin) {
            const fecha = new Date(fin);
            if (Number.isNaN(fecha.getTime()) || fecha.getTime() <= Date.now()) {
                errores.offerEndsAt = 'Elige una fecha futura o déjala vacía.';
            } else if (!producto.discount) {
                errores.offerEndsAt = 'La fecha de fin solo aplica a productos con descuento.';
            }
        }

        if (!imgs.cantidad()) errores.images = 'Agrega al menos una imagen.';
        return errores;
    }

    function aplicarErrores(errores) {
        form.querySelectorAll('[data-error]').forEach((elemento) => {
            elemento.textContent = errores[elemento.dataset.error] || '';
        });

        const primero = form.querySelector('[data-error]:not(:empty)');
        primero?.closest('.pn-campo, .pn-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' });

        return Object.entries(errores)
            .filter(([clave]) => !form.querySelector(`[data-error="${clave}"]`))
            .map(([, mensaje]) => mensaje);
    }

    function pintarChips() {
        $('[data-chips]').innerHTML = chips.map((coleccion) => `
            <span class="pn-chip">${esc(coleccion)}
                <button type="button" data-quitar-col="${esc(coleccion)}" aria-label="Quitar ${esc(coleccion)}">${icono('x', 12)}</button>
            </span>`).join('')
            + `<button type="button" class="pn-chip pn-chip--add" data-agregar-col>${icono('plus', 12)} Agregar</button>`;
    }

    $('[data-chips]').addEventListener('click', (evento) => {
        const quitar = evento.target.closest('[data-quitar-col]');
        if (quitar) {
            chips = chips.filter((coleccion) => coleccion !== quitar.dataset.quitarCol);
            pintarChips();
            refrescar();
            return;
        }

        const agregar = evento.target.closest('[data-agregar-col]');
        if (!agregar) return;

        const entrada = document.createElement('input');
        entrada.className = 'pn-chip-input';
        entrada.maxLength = LIMITES.coleccion;
        entrada.setAttribute('list', 'pf-colecciones-lista');
        entrada.setAttribute('aria-label', 'Nueva colección');
        entrada.placeholder = 'Nueva colección';
        agregar.replaceWith(entrada);
        entrada.focus();

        let terminado = false;
        const terminar = (guardar) => {
            if (terminado) return;
            terminado = true;
            const valor = entrada.value.trim();
            if (guardar && valor && !chips.some((coleccion) => coleccion.toLowerCase() === valor.toLowerCase())) chips.push(valor);
            pintarChips();
            refrescar();
        };

        entrada.addEventListener('keydown', (tecla) => {
            if (tecla.key === 'Enter') {
                tecla.preventDefault();
                terminar(true);
            } else if (tecla.key === 'Escape') {
                tecla.preventDefault();
                terminar(false);
            }
        });
        entrada.addEventListener('blur', () => terminar(true));
    });

    campo('discount').addEventListener('input', () => {
        if (Number(campo('discount').value) > 0 && !chips.includes('ofertas')) {
            chips.push('ofertas');
            pintarChips();
        }
    });

    ['category', 'theme'].forEach((nombre) => {
        campo(nombre).addEventListener('change', () => {
            const nueva = campo(nombre).value === OPCION_NUEVA;
            campo(`${nombre}Nueva`).hidden = !nueva;
            if (nueva) campo(`${nombre}Nueva`).focus();
        });
    });

    function refrescar() {
        const producto = leerProducto();
        actualizarPreview(root, {
            ...producto,
            rating: existente?.rating ?? 0,
            reviewCount: existente?.reviewCount ?? 0,
            imagen: imgs.vistaPrincipal(),
        });

        $('[data-contador]').textContent = `${campo('description').value.length} / ${MAX_DESCRIPCION}`;

        const agotado = campo('estado').value === 'agotado';
        $('[data-punto]').classList.toggle('pn-punto--agotado', agotado);
        $('[data-estado-hint]').textContent = agotado
            ? 'Se muestra en la tienda marcado como agotado.'
            : 'Disponible para comprar en la tienda.';
    }

    const limpiarError = (evento) => {
        const mensaje = evento.target.closest('.pn-campo')?.querySelector('[data-error]');
        if (mensaje) mensaje.textContent = '';
    };

    form.addEventListener('input', (evento) => {
        limpiarError(evento);
        refrescar();
    });
    form.addEventListener('change', (evento) => {
        limpiarError(evento);
        refrescar();
    });

    form.addEventListener('submit', async (evento) => {
        evento.preventDefault();
        const producto = leerProducto();
        const errores = validar(producto);
        aplicarErrores(errores);

        if (Object.keys(errores).length) {
            toast('Revisa los campos marcados.', 'error');
            return;
        }

        const botones = document.querySelectorAll('button[form="pf-form"]');
        botones.forEach((boton) => { boton.disabled = true; });

        try {
            producto.images = await imgs.obtenerRutas();

            if (existente) {
                await actualizarProducto(existente.id, producto);
                toast('Cambios guardados.');
                await recargar();
            } else {
                const creado = await crearProducto(producto);
                toast(`Producto creado con ID ${creado.id}.`);
                location.hash = `#/productos/${creado.id}`;
            }
        } catch (error) {
            const sinCampo = error instanceof ErrorApi && error.estado === 400 && error.datos?.errores
                ? aplicarErrores(error.datos.errores)
                : [];
            toast(sinCampo[0] ?? error.message, 'error');
        } finally {
            botones.forEach((boton) => { boton.disabled = false; });
        }
    });

    $('[data-eliminar]')?.addEventListener('click', async () => {
        if (!confirm(`¿Eliminar "${existente.name}"? Esta acción no se puede deshacer.`)) return;

        try {
            await eliminarProducto(existente.id);
            toast('Producto eliminado.');
            location.hash = '#/productos';
        } catch (error) {
            toast(error.message, 'error');
        }
    });

    pintarChips();
    refrescar();
}
