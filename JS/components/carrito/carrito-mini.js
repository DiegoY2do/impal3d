import { cargarTienda } from '../../api/tienda.js';
import { actualizarContador, calcularResumen, obtenerLineas } from '../../core/carrito-store.js';
import { ICONOS, atributoVariante, enlazarLineas, htmlCantidad, nombreLinea, plural, recordarFoco, restaurarFoco } from '../../core/carrito-ui.js';
import { escapar, moneda } from '../../core/util.js';

let dialogo;
let disparador;
let cuerpo;
let pie;
let conteo;
let pintando = 0;

function renderLinea(linea) {
    const { producto } = linea;
    const nombre = escapar(nombreLinea(linea));
    const imagen = producto.images?.[0] ?? '';

    return `
        <li class="mini-linea">
            <a class="mini-imagen" href="producto.html?id=${linea.id}" tabindex="-1" aria-hidden="true">
                <img src="${imagen}" alt="" width="80" height="80" loading="lazy" decoding="async">
            </a>
            <div class="mini-datos">
                <a class="mini-nombre" href="producto.html?id=${linea.id}">${nombre}</a>
                <p class="mini-precio">
                    <span>${moneda(linea.precioUnitario)}</span>
                    ${linea.precioAnterior ? `<s>${moneda(linea.precioAnterior)}</s>` : ''}
                </p>
                <div class="mini-control">
                    ${htmlCantidad(linea)}
                    <button type="button" class="mini-quitar" data-accion="quitar" data-id="${linea.id}"${atributoVariante(linea)} data-nombre="${nombre}" aria-label="Eliminar ${nombre}">Eliminar</button>
                </div>
            </div>
        </li>`;
}

function renderVacio() {
    return `
        <div class="mini-vacio">
            <span class="mini-vacio-icono">${ICONOS.bolsa}</span>
            <h3>Tu bolsa está vacía</h3>
            <p>Agrega piezas y aquí verás tu pedido.</p>
            <a class="mini-btn mini-btn-principal" href="productos.html">Ver productos</a>
        </div>`;
}

function renderEnvio(resumen) {
    if (!resumen.envioGratisDesde) return '';

    return `
        <div class="mini-envio">
            <p>${resumen.envioGratis
                ? '<strong>¡Tu pedido tiene envío gratis!</strong>'
                : `Te faltan <strong>${moneda(resumen.faltante)}</strong> para el envío gratis`}</p>
            <div class="mini-barra" role="progressbar" aria-label="Progreso hacia el envío gratis" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(resumen.progreso)}">
                <span style="width:${resumen.progreso}%"></span>
            </div>
        </div>`;
}

async function pintar() {
    if (!dialogo) return;
    const turno = ++pintando;
    const foco = dialogo.contains(document.activeElement) ? recordarFoco() : null;

    let lineas = [];
    let tienda = null;
    let fallo = false;

    try {
        [lineas, tienda] = await Promise.all([obtenerLineas(), cargarTienda()]);
    } catch {
        fallo = true;
    }

    if (turno !== pintando) return;

    const resumen = calcularResumen(lineas, { envioGratisDesde: Number(tienda?.freeShippingFrom) });
    conteo.textContent = resumen.unidades ? `(${resumen.unidades})` : '';

    if (fallo) {
        cuerpo.innerHTML = `
            <div class="mini-vacio">
                <h3>No pudimos cargar tu bolsa</h3>
                <p>Revisa tu conexión e inténtalo de nuevo.</p>
                <button type="button" class="mini-btn mini-btn-principal" data-accion="reintentar">Reintentar</button>
            </div>`;
        pie.hidden = true;
        return;
    }

    if (!lineas.length) {
        cuerpo.innerHTML = renderVacio();
        pie.hidden = true;
        return;
    }

    cuerpo.innerHTML = `<ul class="mini-lista">${lineas.map(renderLinea).join('')}</ul>`;

    pie.hidden = false;
    pie.innerHTML = `
        ${renderEnvio(resumen)}
        <dl class="mini-totales">
            <div><dt>Subtotal (${plural(resumen.unidades, 'producto', 'productos')})</dt><dd>${moneda(resumen.subtotal)}</dd></div>
            ${resumen.descuento ? `<div class="mini-descuento"><dt>Descuento ${resumen.codigo}</dt><dd>-${moneda(resumen.descuento)}</dd></div>` : ''}
        </dl>
        <p class="mini-nota">El envío y los impuestos se confirman al pagar.</p>
        <div class="mini-acciones">
            <a class="mini-btn mini-btn-principal" href="checkout.html">Ir a pagar · ${moneda(resumen.total)}</a>
            <a class="mini-btn mini-btn-secundario" href="carrito.html">Ver carrito</a>
        </div>`;

    restaurarFoco(cuerpo, foco);
}

function crear() {
    dialogo = document.createElement('dialog');
    dialogo.className = 'mini';
    dialogo.setAttribute('aria-labelledby', 'mini-titulo');
    dialogo.innerHTML = `
        <header class="mini-cabecera">
            <h2 id="mini-titulo" class="mini-titulo">Tu bolsa <span class="mini-conteo"></span></h2>
            <button type="button" class="mini-cerrar" data-cerrar aria-label="Cerrar bolsa">${ICONOS.cerrar}</button>
        </header>
        <div class="mini-cuerpo"></div>
        <footer class="mini-pie" hidden></footer>`;

    document.body.append(dialogo);

    cuerpo = dialogo.querySelector('.mini-cuerpo');
    pie = dialogo.querySelector('.mini-pie');
    conteo = dialogo.querySelector('.mini-conteo');

    enlazarLineas(cuerpo);

    dialogo.addEventListener('click', (evento) => {
        if (evento.target.closest('[data-cerrar]')) return cerrar();
        if (evento.target.closest('[data-accion="reintentar"]')) return pintar();
        const caja = dialogo.getBoundingClientRect();
        if (evento.clientX < caja.left || evento.clientX > caja.right) cerrar();
    });

    dialogo.addEventListener('cancel', (evento) => {
        evento.preventDefault();
        cerrar();
    });

    dialogo.addEventListener('close', () => {
        document.documentElement.classList.remove('mini-abierto');
        dialogo.classList.remove('abierto');
        disparador?.focus();
    });
}

export function abrirMini() {
    if (!dialogo) crear();
    if (dialogo.open) return;

    disparador = document.querySelector('#btn-abrir-carrito') ?? document.activeElement;
    document.documentElement.classList.add('mini-abierto');
    dialogo.showModal();
    pintar();
    requestAnimationFrame(() => requestAnimationFrame(() => dialogo.classList.add('abierto')));
}

export function cerrar() {
    if (!dialogo?.open) return;
    dialogo.classList.remove('abierto');

    const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (sinMovimiento) return dialogo.close();

    let cerrado = false;
    const terminar = () => {
        if (cerrado) return;
        cerrado = true;
        if (dialogo.open) dialogo.close();
    };
    dialogo.addEventListener('transitionend', terminar, { once: true });
    setTimeout(terminar, 450);
}

export function initCarritoMini() {
    if (window.__carritoMiniListo) return;
    window.__carritoMiniListo = true;

    document.addEventListener('click', (evento) => {
        const boton = evento.target.closest('#btn-abrir-carrito');
        if (!boton) return;
        evento.preventDefault();
        abrirMini();
    });

    document.addEventListener('carrito:agregado', () => {
        if (!document.querySelector('.carrito')) abrirMini();
    });

    document.addEventListener('carrito:cambio', () => {
        if (dialogo?.open) pintar();
    });

    actualizarContador();
}