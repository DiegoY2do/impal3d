import { validarCodigo } from '../../api/checkout.js';
import { cargarTienda } from '../../api/tienda.js';
import {
    calcularResumen,
    etiquetaVariante,
    fijarCodigo,
    nombreVariante,
    obtenerItems,
    obtenerLineas,
    quitarCodigo,
    vaciar,
} from '../../core/carrito-store.js';
import { ICONOS, anunciar, atributoVariante, enlazarLineas, htmlCantidad, nombreLinea, plural, recordarFoco, restaurarFoco } from '../../core/carrito-ui.js';
import { escapar, moneda } from '../../core/util.js';

function renderLinea(linea) {
    const { producto, variante } = linea;
    const nombre = escapar(producto.name);
    const etiqueta = escapar(nombreLinea(linea));
    const imagen = producto.images?.[0] ?? '';
    const detalle = [producto.category, producto.size].filter(Boolean).map(escapar).join(' · ');
    const opcion = variante ? `${etiquetaVariante(variante)}: ${escapar(nombreVariante(variante))}` : '';

    return `
        <li class="carrito-linea">
            <div class="carrito-producto">
                <a class="carrito-imagen" href="producto.html?id=${linea.id}" tabindex="-1" aria-hidden="true">
                    <img src="${imagen}" alt="" width="96" height="96" loading="lazy" decoding="async">
                </a>
                <div class="carrito-info">
                    <a class="carrito-nombre" href="producto.html?id=${linea.id}">${nombre}</a>
                    ${detalle ? `<p class="carrito-detalle">${detalle}</p>` : ''}
                    ${opcion ? `<p class="carrito-detalle">${opcion}</p>` : ''}
                    <p class="carrito-precio-movil">${moneda(linea.precioUnitario)}${linea.precioAnterior ? ` <s>${moneda(linea.precioAnterior)}</s>` : ''}</p>
                    <button type="button" class="carrito-quitar" data-accion="quitar" data-id="${linea.id}"${atributoVariante(linea)} data-nombre="${etiqueta}" aria-label="Eliminar ${etiqueta}">Eliminar</button>
                </div>
            </div>
            <p class="carrito-precio">
                <span>${moneda(linea.precioUnitario)}</span>
                ${linea.precioAnterior ? `<s>${moneda(linea.precioAnterior)}</s>` : ''}
            </p>
            ${htmlCantidad(linea)}
            <p class="carrito-total-linea">${moneda(linea.subtotal)}</p>
        </li>`;
}

function renderEnvio(resumen) {
    if (!resumen.envioGratisDesde) return '';

    return `
        <div class="carrito-envio">
            <span class="carrito-envio-icono">${ICONOS.camion}</span>
            <div class="carrito-envio-texto">
                <p>${resumen.envioGratis
                    ? '<strong>¡Ya tienes envío gratis en este pedido!</strong>'
                    : `Te faltan <strong>${moneda(resumen.faltante)}</strong> para tener envío gratis`}</p>
                <div class="carrito-barra" role="progressbar" aria-label="Progreso hacia el envío gratis" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(resumen.progreso)}">
                    <span style="width:${resumen.progreso}%"></span>
                </div>
            </div>
            <p class="carrito-envio-nota">Envío gratis desde ${moneda(resumen.envioGratisDesde)} MXN</p>
        </div>`;
}

function renderCodigo(resumen, mensaje) {
    const aplicado = resumen.codigo
        ? `<p class="carrito-codigo-aplicado">
               <span><strong>${resumen.codigo}</strong> aplicado · ${resumen.porcentaje > 0 ? `${resumen.porcentaje}%` : moneda(resumen.monto)} de descuento</span>
               <button type="button" data-accion="quitar-codigo">Quitar</button>
           </p>`
        : '';

    return `
        <form class="carrito-codigo" data-formulario="codigo" novalidate>
            <h2 class="carrito-codigo-titulo">¿Tienes un código de descuento?</h2>
            <div class="carrito-codigo-campo">
                <label class="carrito-solo-lectura" for="carrito-codigo-input">Código de descuento</label>
                <input id="carrito-codigo-input" name="codigo" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Escribe tu código" ${mensaje && !mensaje.ok ? 'aria-invalid="true" aria-describedby="carrito-codigo-mensaje"' : ''}>
                <button type="submit">Aplicar</button>
            </div>
            ${mensaje && !mensaje.ok ? `<p id="carrito-codigo-mensaje" class="carrito-codigo-error" role="alert">${mensaje.mensaje}</p>` : ''}
            ${aplicado}
        </form>`;
}

function renderResumen(resumen) {
    return `
        <aside class="carrito-resumen" aria-labelledby="carrito-resumen-titulo">
            <h2 id="carrito-resumen-titulo" class="carrito-resumen-titulo">Resumen del pedido</h2>
            <dl class="carrito-resumen-lista">
                <div><dt>Subtotal (${plural(resumen.unidades, 'producto', 'productos')})</dt><dd>${moneda(resumen.subtotal)}</dd></div>
                ${resumen.descuento ? `<div class="carrito-resumen-descuento"><dt>Descuento ${resumen.codigo}</dt><dd>-${moneda(resumen.descuento)}</dd></div>` : ''}
                <div><dt>Envío</dt><dd>${resumen.envioGratis ? 'Gratis' : 'Se calcula al pagar'}</dd></div>
            </dl>
            <div class="carrito-resumen-total">
                <span>Total</span>
                <strong>${moneda(resumen.total)}</strong>
                <small>Precios en MXN</small>
            </div>
            <a class="carrito-pagar" href="checkout.html">Ir a pagar</a>
        </aside>`;
}

function renderLleno(lineas, resumen, mensajeCodigo) {
    return `
        ${renderEnvio(resumen)}
        <div class="carrito-grid">
            <div class="carrito-principal">
                <div class="carrito-tabla">
                    <div class="carrito-columnas" aria-hidden="true">
                        <span>Producto</span><span>Precio</span><span>Cantidad</span><span>Total</span>
                    </div>
                    <ul class="carrito-lista">${lineas.map(renderLinea).join('')}</ul>
                </div>
                <div class="carrito-acciones">
                    <a class="carrito-volver" href="productos.html"><span aria-hidden="true">←</span> Seguir comprando</a>
                    <button type="button" class="carrito-vaciar" data-accion="vaciar">Vaciar carrito</button>
                </div>
                ${renderCodigo(resumen, mensajeCodigo)}
            </div>
            ${renderResumen(resumen)}
        </div>`;
}

function renderVacio() {
    return `
        <div class="carrito-vacio">
            <span class="carrito-vacio-icono">${ICONOS.bolsa}</span>
            <h2>Tu carrito está vacío</h2>
            <p>Agrega piezas desde el catálogo y aquí verás tu pedido, con el envío y tu código de descuento.</p>
            <a class="carrito-pagar carrito-vacio-boton" href="productos.html">Ver productos</a>
        </div>`;
}

function renderError() {
    return `
        <div class="carrito-vacio">
            <h2>No pudimos cargar tu carrito</h2>
            <p>Revisa tu conexión e inténtalo de nuevo.</p>
            <button type="button" class="carrito-pagar carrito-vacio-boton" data-accion="reintentar">Reintentar</button>
        </div>`;
}

export function renderCarrito() {
    return `
        <section class="carrito" aria-labelledby="carrito-titulo">
            <div class="container-max">
                <nav class="carrito-breadcrumb" aria-label="Ruta de navegación">
                    <a href="index.html">Inicio</a>
                    <span aria-hidden="true">/</span>
                    <span aria-current="page">Carrito</span>
                </nav>

                <header class="carrito-cabecera">
                    <h1 id="carrito-titulo" class="carrito-titulo">Tu carrito</h1>
                    <p class="carrito-conteo" data-conteo></p>
                </header>

                <div class="carrito-contenido" data-contenido aria-busy="true"></div>
            </div>
        </section>
    `;
}

export function initCarrito() {
    const raiz = document.querySelector('.carrito');
    if (!raiz) return;

    const contenido = raiz.querySelector('[data-contenido]');
    const conteo = raiz.querySelector('[data-conteo]');

    let mensajeCodigo = null;
    let confirmandoVaciar = null;
    let turno = 0;

    async function pintar() {
        const actual = ++turno;
        const foco = contenido.contains(document.activeElement) ? recordarFoco() : null;
        const enCodigo = document.activeElement?.id === 'carrito-codigo-input';

        let lineas = [];
        let tienda = null;

        try {
            [lineas, tienda] = await Promise.all([obtenerLineas(), cargarTienda()]);
        } catch {
            if (actual !== turno) return;
            contenido.innerHTML = renderError();
            contenido.removeAttribute('aria-busy');
            conteo.textContent = '';
            return;
        }

        if (actual !== turno) return;

        const resumen = calcularResumen(lineas, { envioGratisDesde: Number(tienda?.freeShippingFrom) });
        conteo.textContent = resumen.unidades ? plural(resumen.unidades, 'producto', 'productos') : '';

        contenido.innerHTML = lineas.length ? renderLleno(lineas, resumen, mensajeCodigo) : renderVacio();
        contenido.removeAttribute('aria-busy');

        restaurarFoco(contenido, foco);
        if (enCodigo) contenido.querySelector('#carrito-codigo-input')?.focus();
    }

    enlazarLineas(contenido);

    contenido.addEventListener('click', (evento) => {
        const boton = evento.target.closest('[data-accion]');
        if (!boton) return;

        if (boton.dataset.accion === 'reintentar') {
            contenido.setAttribute('aria-busy', 'true');
            pintar();
        }

        if (boton.dataset.accion === 'quitar-codigo') {
            mensajeCodigo = null;
            quitarCodigo();
            anunciar('Código de descuento eliminado');
        }

        if (boton.dataset.accion === 'vaciar') {
            if (confirmandoVaciar) {
                clearTimeout(confirmandoVaciar);
                confirmandoVaciar = null;
                vaciar();
                anunciar('Carrito vacío');
                return;
            }
            boton.textContent = 'Confirmar: vaciar todo';
            boton.classList.add('confirmando');
            confirmandoVaciar = setTimeout(() => {
                confirmandoVaciar = null;
                boton.textContent = 'Vaciar carrito';
                boton.classList.remove('confirmando');
            }, 3500);
        }
    });

    contenido.addEventListener('submit', async (evento) => {
        const formulario = evento.target.closest('[data-formulario="codigo"]');
        if (!formulario) return;
        evento.preventDefault();

        const codigo = formulario.elements.codigo.value.trim().toUpperCase();
        if (!codigo) {
            mensajeCodigo = { ok: false, mensaje: 'Escribe tu código.' };
            pintar();
            return;
        }

        formulario.querySelector('button[type="submit"]').disabled = true;

        let resultado;
        try {
            resultado = await validarCodigo(codigo, obtenerItems());
        } catch {
            resultado = { ok: false, mensaje: 'No pudimos validar el código. Inténtalo de nuevo.' };
        }

        if (resultado.ok) {
            mensajeCodigo = { ok: true, mensaje: `Código ${resultado.codigo} aplicado.` };
            fijarCodigo(resultado.codigo, resultado.porcentaje, resultado.monto);
            anunciar(mensajeCodigo.mensaje);
        } else {
            mensajeCodigo = resultado;
            pintar();
        }
    });

    document.addEventListener('carrito:cambio', (evento) => {
        if (evento.detail?.tipo !== 'codigo') mensajeCodigo = null;
        pintar();
    });

    pintar();
}