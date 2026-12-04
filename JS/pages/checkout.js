import { obtenerItems, codigoAplicado, fijarCodigo, vaciar } from '../core/carrito-store.js';
import { escapar, moneda } from '../core/util.js';
import { ESTADOS } from '../core/estados.js';
import { CONFIG, ErrorApi } from '../api/cliente.js';
import { cotizar, crearPedido } from '../api/checkout.js';
import { comprobarAcceso, irALogin, paginaActual } from '../core/acceso.js';

const TOTAL_PASOS = 3;
const CLAVE_ULTIMO_PEDIDO = 'impal3d-ultimo-pedido';

const CAMPOS_SERVIDOR = {
    'cliente.email': 'email',
    'cliente.telefono': 'phone',
    'cliente.nombre': 'firstName',
    'cliente.apellidos': 'lastName',
    'direccion.calle': 'address',
    'direccion.colonia': 'neighborhood',
    'direccion.codigoPostal': 'postalCode',
    'direccion.ciudad': 'city',
    'direccion.estado': 'state',
    aceptaTerminos: 'acceptTerms',
};

const PASO_DE_CAMPO = { acceptTerms: 3 };

const VALIDACIONES = {
    email: {
        test: (valor) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(valor),
        mensaje: 'Ingresa un correo válido, por ejemplo: ejemplo@correo.com',
    },
    phone: {
        test: (valor) => /^\d{10}$/.test(valor),
        mensaje: 'Ingresa un teléfono de 10 dígitos.',
    },
    firstName: {
        test: (valor) => valor.length >= 2,
        mensaje: 'Ingresa tu nombre.',
    },
    lastName: {
        test: (valor) => valor.length >= 2,
        mensaje: 'Ingresa tus apellidos.',
    },
    address: {
        test: (valor) => valor.length >= 5,
        mensaje: 'Ingresa tu calle y número.',
    },
    neighborhood: {
        test: (valor) => valor.length >= 2,
        mensaje: 'Ingresa tu colonia.',
    },
    postalCode: {
        test: (valor) => /^\d{5}$/.test(valor),
        mensaje: 'El código postal debe tener 5 dígitos.',
    },
    city: {
        test: (valor) => valor.length >= 2,
        mensaje: 'Ingresa tu ciudad.',
    },
    state: {
        test: (valor) => valor !== '',
        mensaje: 'Selecciona tu estado.',
    },
};

const ICONOS = {
    candado: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    flechaIzq: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    flechaDer: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    card: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/></svg>',
    transfer: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10 12 4l9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/></svg>',
    oxxo: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9 5.5 4h13L20 9M4 9v11h16V9M4 9h16M9 20v-6h6v6"/></svg>',
};

const estado = {
    paso: 1,
    pasoMaximo: 1,
    cotizacion: null,
    codigo: codigoAplicado(),
    envio: 'standard',
    pago: 'card',
    enviando: false,
    clave: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    envioVisible: false,
};

let turnoCotizacion = 0;

const $ = (selector, raiz = document) => raiz.querySelector(selector);
const sinMovimiento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function opcionesEstados() {
    return ESTADOS.map((nombre) => `<option value="${nombre}">${nombre}</option>`).join('');
}

function renderProgreso() {
    return ['Información', 'Envío', 'Pago']
        .map((nombre, indice) => `
            ${indice > 0 ? '<div class="progress-line" aria-hidden="true"></div>' : ''}
            <button type="button" class="progress-step ${indice === 0 ? 'active' : ''}" data-go-step="${indice + 1}" disabled>
                <span class="step-number">${indice + 1}</span>
                <span>${nombre}</span>
            </button>`)
        .join('');
}

function renderCheckout() {
    return `
        <div class="checkout-page">

            <header class="checkout-header">
                <a href="./index.html" class="checkout-logo" aria-label="Ir al inicio de IMP AL3D">
                    <img src="./assets/img/brand/logo-imp-al3d-negro.svg" alt="" width="72" height="48">
                </a>

                <p class="checkout-security">${ICONOS.candado} Compra segura</p>
            </header>

            <h1 class="checkout-solo-lectura">Finalizar compra</h1>

            <nav class="checkout-progress" id="checkout-progress" aria-label="Pasos de la compra">
                ${renderProgreso()}
            </nav>

            <div class="checkout-layout" id="checkout-layout">

                <form class="checkout-form" id="checkout-form" novalidate>

                    <div class="checkout-aviso" id="checkout-aviso" role="alert" hidden></div>

                    <section class="checkout-step" data-step="1" aria-label="Paso 1: Información">

                        <article class="checkout-card">
                            <h2 tabindex="-1">Contacto</h2>
                            <p class="checkout-description">Te escribimos aquí sobre tu pedido.</p>

                            <div class="checkout-fila">
                                <div class="checkout-campo">
                                    <label for="email">Correo electrónico</label>
                                    <input type="email" id="email" name="email" placeholder="ejemplo@correo.com" autocomplete="email" aria-describedby="email-error" required>
                                    <small class="field-error" id="email-error"></small>
                                </div>

                                <div class="checkout-campo">
                                    <label for="phone">Teléfono</label>
                                    <input type="tel" id="phone" name="phone" placeholder="55 0000 0000" maxlength="10" inputmode="numeric" autocomplete="tel-national" aria-describedby="phone-error" required>
                                    <small class="field-error" id="phone-error"></small>
                                </div>
                            </div>

                            <div class="checkout-check">
                                <input type="checkbox" id="newsletter" name="newsletter">
                                <label for="newsletter">Quiero recibir novedades y ofertas por correo</label>
                            </div>
                        </article>

                        <article class="checkout-card">
                            <h2>Dirección de envío</h2>
                            <p class="checkout-description">¿A dónde enviamos tu pedido?</p>

                            <div class="checkout-fila">
                                <div class="checkout-campo">
                                    <label for="firstName">Nombre</label>
                                    <input type="text" id="firstName" name="firstName" placeholder="Nombre" autocomplete="given-name" aria-describedby="firstName-error" required>
                                    <small class="field-error" id="firstName-error"></small>
                                </div>

                                <div class="checkout-campo">
                                    <label for="lastName">Apellidos</label>
                                    <input type="text" id="lastName" name="lastName" placeholder="Apellidos" autocomplete="family-name" aria-describedby="lastName-error" required>
                                    <small class="field-error" id="lastName-error"></small>
                                </div>
                            </div>

                            <div class="checkout-campo">
                                <label for="address">Calle y número</label>
                                <input type="text" id="address" name="address" placeholder="Calle, número exterior e interior" autocomplete="address-line1" aria-describedby="address-error" required>
                                <small class="field-error" id="address-error"></small>
                            </div>

                            <div class="checkout-campo">
                                <label for="neighborhood">Colonia</label>
                                <input type="text" id="neighborhood" name="neighborhood" placeholder="Colonia" autocomplete="address-line2" aria-describedby="neighborhood-error" required>
                                <small class="field-error" id="neighborhood-error"></small>
                            </div>

                            <div class="checkout-fila">
                                <div class="checkout-campo">
                                    <label for="postalCode">Código postal</label>
                                    <input type="text" id="postalCode" name="postalCode" placeholder="00000" maxlength="5" inputmode="numeric" autocomplete="postal-code" aria-describedby="postalCode-error" required>
                                    <small class="field-error" id="postalCode-error"></small>
                                </div>

                                <div class="checkout-campo">
                                    <label for="city">Ciudad o alcaldía</label>
                                    <input type="text" id="city" name="city" placeholder="Ciudad o alcaldía" autocomplete="address-level2" aria-describedby="city-error" required>
                                    <small class="field-error" id="city-error"></small>
                                </div>
                            </div>

                            <div class="checkout-campo">
                                <label for="state">Estado</label>
                                <select id="state" name="state" autocomplete="address-level1" aria-describedby="state-error" required>
                                    <option value="">Selecciona tu estado</option>
                                    ${opcionesEstados()}
                                </select>
                                <small class="field-error" id="state-error"></small>
                            </div>

                            <div class="checkout-campo">
                                <label for="references">Referencias (opcional)</label>
                                <textarea id="references" name="references" maxlength="300" placeholder="Entre qué calles está, color de la casa, indicaciones para el repartidor"></textarea>
                            </div>
                        </article>

                        <div class="step-actions">
                            <a href="./carrito.html" class="step-back">${ICONOS.flechaIzq} Volver al carrito</a>
                            <button type="button" class="checkout-button" data-next>Continuar a envío ${ICONOS.flechaDer}</button>
                        </div>

                    </section>

                    <section class="checkout-step" data-step="2" aria-label="Paso 2: Envío" hidden>

                        <div class="review-box" id="review-step-2"></div>

                        <article class="checkout-card">
                            <h2 tabindex="-1">Método de envío</h2>
                            <p class="checkout-description">Elige qué tan rápido quieres recibir tu pedido.</p>

                            <div class="shipping-options" id="opciones-envio"></div>
                            <p class="checkout-nota" id="nota-envio" hidden></p>
                        </article>

                        <div class="step-actions">
                            <button type="button" class="step-back" data-prev>${ICONOS.flechaIzq} Volver a información</button>
                            <button type="button" class="checkout-button" data-next>Continuar a pago ${ICONOS.flechaDer}</button>
                        </div>

                    </section>

                    <section class="checkout-step" data-step="3" aria-label="Paso 3: Pago" hidden>

                        <div class="review-box" id="review-step-3"></div>

                        <article class="checkout-card">
                            <h2 tabindex="-1">Método de pago</h2>
                            <p class="checkout-description">Selecciona cómo deseas pagar.</p>

                            <div class="payment-options" id="opciones-pago"></div>

                            <div class="checkout-check checkout-terminos">
                                <input type="checkbox" id="acceptTerms" name="acceptTerms" aria-describedby="acceptTerms-error">
                                <label for="acceptTerms">
                                    Acepto los <a href="./terminos.html" target="_blank" rel="noopener">términos y condiciones</a>
                                    y el <a href="./privacidad.html" target="_blank" rel="noopener">aviso de privacidad</a>
                                </label>
                                <small class="field-error" id="acceptTerms-error"></small>
                            </div>
                        </article>

                        <div class="step-actions">
                            <button type="button" class="step-back" data-prev>${ICONOS.flechaIzq} Volver a envío</button>
                            <button type="submit" class="checkout-button" id="finish-order">Finalizar compra ${ICONOS.flechaDer}</button>
                        </div>

                    </section>

                </form>

                <details class="checkout-summary" id="checkout-summary">
                    <summary>
                        <span class="resumen-titulo">Resumen del pedido</span>
                        <span class="resumen-total-movil" id="resumen-total-movil"></span>
                        <span class="resumen-chevron">${ICONOS.chevron}</span>
                    </summary>

                    <div class="resumen-cuerpo">
                        <div id="checkout-productos"></div>

                        <div class="coupon">
                            <label for="coupon-code">¿Tienes un código de descuento?</label>
                            <div class="coupon-field">
                                <input type="text" id="coupon-code" placeholder="Escribe tu código" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-describedby="coupon-message">
                                <button type="button" id="apply-coupon">Aplicar</button>
                            </div>
                            <small class="coupon-message" id="coupon-message" role="status"></small>
                        </div>

                        <div id="checkout-totales"></div>

                        <a href="./carrito.html" class="resumen-editar">Editar carrito</a>
                    </div>
                </details>

            </div>

        </div>
    `;
}

function renderProductos(cotizacion) {
    return cotizacion.lineas.map((linea) => `
        <div class="summary-product">
            <div class="product-placeholder">
                <img src="${escapar(linea.imagen)}" alt="" loading="lazy" width="65" height="65">
                <span class="product-cantidad" aria-hidden="true">${linea.cantidad}</span>
            </div>
            <div class="product-info">
                <strong>${escapar(linea.nombre)}</strong>
                ${linea.detalle ? `<small>${escapar(linea.detalle)}</small>` : ''}
                <small>Cantidad: ${linea.cantidad}</small>
            </div>
            <strong>${moneda(linea.subtotal)}</strong>
        </div>`).join('');
}

function totalVisible(cotizacion) {
    return estado.envioVisible ? cotizacion.total : cotizacion.total - cotizacion.envio.costo;
}

function renderTotales(cotizacion) {
    const textoEnvio = !estado.envioVisible
        ? 'Se calcula en el siguiente paso'
        : cotizacion.envio.costo === 0 ? 'Gratis' : moneda(cotizacion.envio.costo);

    return `
        <hr>
        <div class="summary-row">
            <span>Subtotal</span>
            <span>${moneda(cotizacion.subtotal)}</span>
        </div>
        ${cotizacion.descuento > 0 ? `
        <div class="summary-row summary-discount">
            <span>Código <strong>${escapar(cotizacion.codigo)}</strong>${cotizacion.porcentaje > 0 ? ` (${cotizacion.porcentaje}%)` : ''}
                <button type="button" class="coupon-remove" id="remove-coupon">Quitar</button>
            </span>
            <span>-${moneda(cotizacion.descuento)}</span>
        </div>` : ''}
        <div class="summary-row">
            <span>Envío</span>
            <span>${textoEnvio}</span>
        </div>
        <hr>
        <div class="summary-row summary-total">
            <strong>Total</strong>
            <strong>${moneda(totalVisible(cotizacion))}</strong>
        </div>`;
}

function pintarCotizacion() {
    const cotizacion = estado.cotizacion;
    if (!cotizacion) return;

    $('#checkout-productos').innerHTML = renderProductos(cotizacion);
    $('#checkout-totales').innerHTML = renderTotales(cotizacion);
    $('#resumen-total-movil').textContent = moneda(totalVisible(cotizacion));

    const boton = $('#finish-order');
    if (boton && !estado.enviando) {
        boton.innerHTML = `Finalizar compra · ${moneda(cotizacion.total)} ${ICONOS.flechaDer}`;
    }
}

function pintarOpcionesEnvio() {
    const cotizacion = estado.cotizacion;
    const contenedor = $('#opciones-envio');
    const nota = $('#nota-envio');

    if (!cotizacion.opcionesEnvio.some((opcion) => opcion.id === estado.envio)) {
        estado.envio = cotizacion.opcionesEnvio[0].id;
    }

    contenedor.innerHTML = cotizacion.opcionesEnvio.map((opcion) => `
        <label class="option-card">
            <input type="radio" name="shipping" value="${escapar(opcion.id)}" ${opcion.id === estado.envio ? 'checked' : ''}>
            <span>
                <strong>${escapar(opcion.nombre)}</strong>
                ${opcion.plazo ? `<small>${escapar(opcion.plazo)}</small>` : ''}
            </span>
            <strong class="${opcion.costo === 0 ? 'option-gratis' : ''}">${opcion.costo === 0 ? 'Gratis' : moneda(opcion.costo)}</strong>
        </label>`).join('');

    const faltante = cotizacion.faltanteEnvioGratis;
    nota.hidden = !(faltante > 0);
    nota.textContent = faltante > 0 ? `Agrega ${moneda(faltante)} más a tu pedido y el envío estándar es gratis.` : '';
}

function pintarOpcionesPago() {
    const iconos = { card: ICONOS.card, transfer: ICONOS.transfer, oxxo: ICONOS.oxxo };
    const metodos = estado.cotizacion.metodosPago;

    if (!metodos.some((metodo) => metodo.id === estado.pago)) estado.pago = metodos[0].id;

    $('#opciones-pago').innerHTML = metodos.map((metodo) => `
        <label class="option-card">
            <input type="radio" name="payment" value="${escapar(metodo.id)}" ${metodo.id === estado.pago ? 'checked' : ''}>
            <span>
                <strong>${escapar(metodo.nombre)}</strong>
                <small>${escapar(metodo.detalle)}</small>
            </span>
            <span class="option-icono">${iconos[metodo.id] ?? ''}</span>
        </label>`).join('');
}

function mostrarAviso(texto) {
    const aviso = $('#checkout-aviso');
    aviso.textContent = texto ?? '';
    aviso.hidden = !texto;
    if (texto) aviso.scrollIntoView({ behavior: sinMovimiento() ? 'auto' : 'smooth', block: 'center' });
}

async function actualizarCotizacion() {
    const turno = ++turnoCotizacion;
    const form = $('#checkout-form');
    const cp = form?.elements.postalCode?.value.trim();

    try {
        const resultado = await cotizar({
            items: obtenerItems(),
            codigo: estado.codigo,
            envio: estado.envio,
            codigoPostal: /^\d{5}$/.test(cp ?? '') ? cp : null,
        });

        if (turno !== turnoCotizacion) return null;
        estado.cotizacion = resultado;
        pintarCotizacion();
        return resultado;
    } catch (error) {
        if (turno !== turnoCotizacion) return null;
        mostrarAviso('No pudimos actualizar los totales. Revisa tu conexión e inténtalo de nuevo.');
        return null;
    }
}

function valorSeleccionado(nombre) {
    return document.querySelector(`input[name="${nombre}"]:checked`)?.value;
}

function renderRevision(paso) {
    const form = $('#checkout-form');
    const valor = (nombre) => escapar(form.elements[nombre].value.trim());
    const filas = [
        { titulo: 'Contacto', contenido: `${valor('email')}<br>${valor('phone')}`, irA: 1 },
        {
            titulo: 'Enviar a',
            contenido: `${valor('firstName')} ${valor('lastName')}<br>${valor('address')}, ${valor('neighborhood')}<br>${valor('postalCode')} ${valor('city')}, ${valor('state')}`,
            irA: 1,
        },
    ];

    if (paso === 3) {
        const opcion = estado.cotizacion.envio;
        filas.push({
            titulo: 'Envío',
            contenido: [escapar(opcion.nombre), opcion.plazo ? escapar(opcion.plazo) : '', opcion.costo === 0 ? 'Gratis' : moneda(opcion.costo)].filter(Boolean).join(' · '),
            irA: 2,
        });
    }

    return filas.map((fila) => `
        <div class="review-row">
            <span class="review-title">${fila.titulo}</span>
            <span class="review-content">${fila.contenido}</span>
            <button type="button" class="review-edit" data-go-step="${fila.irA}">Cambiar<span class="checkout-solo-lectura"> ${fila.titulo.toLowerCase()}</span></button>
        </div>`).join('');
}

function ajustarProgreso() {
    document.querySelectorAll('.progress-step').forEach((boton) => {
        const numero = Number(boton.dataset.goStep);
        boton.classList.toggle('active', numero === estado.paso);
        boton.classList.toggle('completed', numero < estado.paso);
        boton.disabled = numero >= estado.paso;

        if (numero === estado.paso) boton.setAttribute('aria-current', 'step');
        else boton.removeAttribute('aria-current');
    });
}

async function irAPaso(paso, { historial = true } = {}) {
    paso = Math.min(Math.max(paso, 1), Math.min(TOTAL_PASOS, estado.pasoMaximo));
    estado.paso = paso;

    if (paso >= 2) {
        estado.envioVisible = true;
        await actualizarCotizacion();
        if (!estado.cotizacion) {
            estado.paso = 1;
            paso = 1;
        }
    }

    document.querySelectorAll('.checkout-step').forEach((seccion) => {
        seccion.hidden = Number(seccion.dataset.step) !== paso;
    });

    if (paso === 2) {
        pintarOpcionesEnvio();
        $('#review-step-2').innerHTML = renderRevision(2);
    }

    if (paso === 3) {
        pintarOpcionesPago();
        $('#review-step-3').innerHTML = renderRevision(3);
    }

    pintarCotizacion();
    ajustarProgreso();

    if (historial) history.pushState({ paso }, '');

    $('#checkout-progress').scrollIntoView({ behavior: sinMovimiento() ? 'auto' : 'smooth', block: 'start' });
    $(`.checkout-step[data-step="${paso}"] h2`)?.focus({ preventScroll: true });
}

function validarCampo(campo) {
    const regla = VALIDACIONES[campo.name];
    if (!regla) return true;

    const valido = regla.test(campo.value.trim());
    campo.classList.toggle('is-invalid', !valido);
    campo.setAttribute('aria-invalid', String(!valido));

    const error = document.getElementById(`${campo.id}-error`);
    if (error) error.textContent = valido ? '' : regla.mensaje;

    return valido;
}

function validarFormulario(form) {
    const campos = Object.keys(VALIDACIONES).map((nombre) => form.elements[nombre]);
    const invalidos = campos.filter((campo) => !validarCampo(campo));

    if (invalidos.length) {
        invalidos[0].focus();
        invalidos[0].scrollIntoView({ behavior: sinMovimiento() ? 'auto' : 'smooth', block: 'center' });
        return false;
    }

    return true;
}

function validarTerminos() {
    const campo = $('#acceptTerms');
    const error = $('#acceptTerms-error');
    const valido = campo.checked;

    campo.setAttribute('aria-invalid', String(!valido));
    error.textContent = valido ? '' : 'Acepta los términos y el aviso de privacidad para continuar.';

    if (!valido) campo.focus();
    return valido;
}

function mostrarCodigoMensaje(texto, tipo) {
    const mensaje = $('#coupon-message');
    mensaje.textContent = texto;
    mensaje.className = `coupon-message ${tipo}`;
}

async function aplicarCodigoCheckout() {
    const entrada = $('#coupon-code');
    const codigo = entrada.value.trim().toUpperCase();

    if (!codigo) {
        mostrarCodigoMensaje('Escribe un código de descuento.', 'is-error');
        entrada.focus();
        return;
    }

    const anterior = estado.codigo;
    estado.codigo = codigo;
    const resultado = await actualizarCotizacion();

    if (!resultado || resultado.codigoError) {
        estado.codigo = anterior;
        entrada.classList.add('is-invalid');
        mostrarCodigoMensaje(resultado?.codigoError ?? 'No pudimos validar el código. Inténtalo de nuevo.', 'is-error');
        if (anterior) actualizarCotizacion();
        entrada.focus();
        return;
    }

    fijarCodigo(resultado.codigo, resultado.porcentaje, resultado.montoFijo);
    entrada.value = '';
    entrada.classList.remove('is-invalid');
    mostrarCodigoMensaje(`Código ${resultado.codigo} aplicado.`, 'is-success');
}

async function quitarCodigoCheckout() {
    estado.codigo = null;
    fijarCodigo(null);
    mostrarCodigoMensaje('Código eliminado.', 'is-success');
    await actualizarCotizacion();
}

function construirPedido(form) {
    const datos = new FormData(form);

    return {
        cliente: {
            email: datos.get('email').trim(),
            telefono: datos.get('phone').trim(),
            nombre: datos.get('firstName').trim(),
            apellidos: datos.get('lastName').trim(),
            aceptaNovedades: datos.get('newsletter') === 'on',
        },
        direccion: {
            calle: datos.get('address').trim(),
            colonia: datos.get('neighborhood').trim(),
            codigoPostal: datos.get('postalCode').trim(),
            ciudad: datos.get('city').trim(),
            estado: datos.get('state'),
            referencias: datos.get('references').trim(),
        },
        items: obtenerItems(),
        codigo: estado.codigo,
        envio: estado.envio,
        pago: estado.pago,
        aceptaTerminos: true,
    };
}

function marcarErroresServidor(errores) {
    let primero = null;

    Object.entries(errores).forEach(([ruta, mensaje]) => {
        const id = CAMPOS_SERVIDOR[ruta];
        const campo = id ? document.getElementById(id) : null;
        const error = id ? document.getElementById(`${id}-error`) : null;
        if (!campo || !error) return;

        campo.classList.add('is-invalid');
        campo.setAttribute('aria-invalid', 'true');
        error.textContent = mensaje;
        if (!primero) primero = { id, campo };
    });

    if (!primero) return false;

    const paso = PASO_DE_CAMPO[primero.id] ?? 1;
    irAPaso(paso, { historial: false }).then(() => primero.campo.focus());
    return true;
}

function formatearReferencia(texto) {
    return String(texto ?? '').replace(/(\d{4})(?=\d)/g, '$1 ');
}

function renderPago(pedido) {
    const pago = pedido.pago ?? {};
    const textoPrueba = pago.metodo === 'card'
        ? 'Modo de prueba: no se realizó ningún cobro.'
        : 'Gracias por tu compra.';
    const aviso = pedido.simulado ? `<p class="checkout-aviso-prueba">${textoPrueba}</p>` : '';

    if (pago.metodo === 'transfer') {
        return `${aviso}
            <div class="confirmation-referencia">
                <p class="checkout-description">Haz una transferencia SPEI con estos datos${pago.vence ? ` antes del ${escapar(pago.vence)}` : ''}.</p>
                <dl>
                    <div><dt>CLABE</dt><dd>${escapar(formatearReferencia(pago.clabe))}</dd></div>
                    <div><dt>Referencia</dt><dd>${escapar(pago.referencia ?? '')}</dd></div>
                    <div><dt>Monto</dt><dd>${moneda(pedido.total)}</dd></div>
                </dl>
            </div>`;
    }

    if (pago.metodo === 'oxxo') {
        return `${aviso}
            <div class="confirmation-referencia">
                <p class="checkout-description">Paga en cualquier OXXO con esta referencia${pago.vence ? ` antes del ${escapar(pago.vence)}` : ''}.</p>
                <dl>
                    <div><dt>Referencia</dt><dd>${escapar(formatearReferencia(pago.referencia))}</dd></div>
                    <div><dt>Monto</dt><dd>${moneda(pedido.total)}</dd></div>
                </dl>
            </div>`;
    }

    return `${aviso}${pedido.simulado ? '' : '<p class="checkout-description">Tu pago con tarjeta fue procesado.</p>'}`;
}

function renderConfirmacion(pedido, cliente) {
    const cotizacion = estado.cotizacion;
    const metodo = cotizacion.metodosPago.find((item) => item.id === (pedido.pago?.metodo ?? estado.pago));

    return `
        <section class="checkout-card checkout-confirmation" aria-labelledby="confirmacion-titulo">
            <div class="confirmation-icon">${ICONOS.check}</div>

            <h2 id="confirmacion-titulo" tabindex="-1">¡Gracias por tu compra, ${escapar(cliente.nombre)}!</h2>

            <p class="checkout-description">
                Tu pedido <strong>${escapar(pedido.numero)}</strong> fue registrado.
                ${pedido.simulado ? '' : `Los detalles se enviarán a <strong>${escapar(cliente.email)}</strong>.`}
            </p>

            <div class="confirmation-details">
                <div class="summary-row"><span>Envío a</span><span>${escapar(cliente.ciudad)}, ${escapar(cliente.estado)}</span></div>
                <div class="summary-row"><span>Método de envío</span><span>${escapar(cotizacion.envio.nombre)}</span></div>
                <div class="summary-row"><span>Método de pago</span><span>${escapar(metodo?.nombre ?? '')}</span></div>
                ${cotizacion.codigo ? `<div class="summary-row"><span>Código</span><span>${escapar(cotizacion.codigo)}</span></div>` : ''}
                <div class="summary-row summary-total"><strong>Total</strong><strong>${moneda(pedido.total)}</strong></div>
            </div>

            ${renderPago(pedido)}

            <a href="./index.html" class="checkout-button">Volver a la tienda ${ICONOS.flechaDer}</a>
        </section>`;
}

function mostrarConfirmacion(pedido, cliente) {
    ajustarProgreso();
    document.querySelectorAll('.progress-step').forEach((boton) => {
        boton.classList.remove('active');
        boton.classList.add('completed');
        boton.disabled = true;
        boton.removeAttribute('aria-current');
    });

    const layout = $('#checkout-layout');
    layout.classList.add('is-confirmed');
    layout.innerHTML = renderConfirmacion(pedido, cliente);
    window.scrollTo({ top: 0, behavior: sinMovimiento() ? 'auto' : 'smooth' });
    $('#confirmacion-titulo')?.focus({ preventScroll: true });
}

async function finalizarPedido(form) {
    if (estado.enviando) return;

    const boton = $('#finish-order');
    estado.enviando = true;
    boton.disabled = true;
    boton.textContent = 'Procesando pedido...';
    mostrarAviso('');

    const pedido = construirPedido(form);

    try {
        const respuesta = await crearPedido(pedido, estado.clave);

        try {
            sessionStorage.setItem(CLAVE_ULTIMO_PEDIDO, JSON.stringify({
                numero: respuesta.numero,
                total: respuesta.total,
                fecha: new Date().toISOString(),
            }));
        } catch {}

        if (respuesta.pago?.redirectUrl) {
            window.location.assign(respuesta.pago.redirectUrl);
            return;
        }

        vaciar();
        fijarCodigo(null);
        mostrarConfirmacion(respuesta, {
            nombre: pedido.cliente.nombre,
            email: pedido.cliente.email,
            ciudad: pedido.direccion.ciudad,
            estado: pedido.direccion.estado,
        });
    } catch (error) {
        estado.enviando = false;
        boton.disabled = false;
        pintarCotizacion();

        if (error instanceof ErrorApi && error.estado === 400 && error.datos?.errores) {
            if (marcarErroresServidor(error.datos.errores)) {
                mostrarAviso('Revisa los datos marcados en rojo.');
                return;
            }
        }

        if (error instanceof ErrorApi && error.estado === 401) {
            irALogin();
            return;
        }

        if (error instanceof ErrorApi && error.estado === 409) {
            const cotizacion = await actualizarCotizacion();
            const codigoCaido = Boolean(estado.codigo && cotizacion && !cotizacion.codigo);
            if (codigoCaido) {
                estado.codigo = null;
                fijarCodigo(null);
                await actualizarCotizacion();
            }
            const aviso = error.datos?.mensaje ?? 'Algo cambió en tu pedido, como precios o disponibilidad. Revisa el resumen e inténtalo otra vez.';
            mostrarAviso(codigoCaido ? `${aviso} Quitamos el código de tu pedido; revisa el total e inténtalo otra vez.` : aviso);
            return;
        }

        if (error instanceof ErrorApi) {
            mostrarAviso(error.datos?.mensaje ?? 'No pudimos registrar tu pedido. Inténtalo de nuevo en unos minutos.');
            return;
        }

        mostrarAviso('No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.');
    }
}

function ajustarResumen() {
    const resumen = $('#checkout-summary');
    const escritorio = window.matchMedia('(min-width: 901px)');

    const aplicar = () => {
        resumen.classList.toggle('fijo', escritorio.matches);
        resumen.open = escritorio.matches;
        $('summary', resumen).tabIndex = escritorio.matches ? -1 : 0;
    };

    resumen.addEventListener('toggle', () => {
        if (escritorio.matches && !resumen.open) resumen.open = true;
    });

    escritorio.addEventListener('change', aplicar);
    aplicar();
}

function iniciarEventos() {
    const form = $('#checkout-form');
    const pagina = $('.checkout-page');

    pagina.addEventListener('click', (evento) => {
        const siguiente = evento.target.closest('[data-next]');
        const anterior = evento.target.closest('[data-prev]');
        const ir = evento.target.closest('[data-go-step]');

        if (siguiente) {
            if (estado.paso === 1 && !validarFormulario(form)) return;
            estado.pasoMaximo = Math.max(estado.pasoMaximo, estado.paso + 1);
            irAPaso(estado.paso + 1);
        } else if (anterior) {
            irAPaso(estado.paso - 1);
        } else if (ir && !ir.disabled) {
            irAPaso(Number(ir.dataset.goStep));
        }

        if (evento.target.closest('#remove-coupon')) quitarCodigoCheckout();
    });

    form.addEventListener('submit', (evento) => {
        evento.preventDefault();

        if (estado.paso < TOTAL_PASOS) {
            if (estado.paso === 1 && !validarFormulario(form)) return;
            estado.pasoMaximo = Math.max(estado.pasoMaximo, estado.paso + 1);
            irAPaso(estado.paso + 1);
            return;
        }

        if (!validarFormulario(form)) {
            irAPaso(1, { historial: false }).then(() => validarFormulario(form));
            return;
        }

        if (!validarTerminos()) return;

        finalizarPedido(form);
    });

    form.addEventListener('change', (evento) => {
        if (evento.target.name === 'shipping') {
            estado.envio = evento.target.value;
            actualizarCotizacion();
        }
        if (evento.target.name === 'payment') estado.pago = evento.target.value;
        if (evento.target.id === 'acceptTerms') {
            evento.target.setAttribute('aria-invalid', 'false');
            $('#acceptTerms-error').textContent = '';
        }
    });

    form.elements.postalCode.addEventListener('input', (evento) => {
        evento.target.value = evento.target.value.replace(/\D/g, '').slice(0, 5);
    });

    form.elements.phone.addEventListener('input', (evento) => {
        evento.target.value = evento.target.value.replace(/\D/g, '').slice(0, 10);
    });

    Object.keys(VALIDACIONES).forEach((nombre) => {
        const campo = form.elements[nombre];

        campo.addEventListener('blur', () => {
            if (campo.value.trim() !== '') validarCampo(campo);
        });

        campo.addEventListener(campo.tagName === 'SELECT' ? 'change' : 'input', () => {
            if (campo.classList.contains('is-invalid')) validarCampo(campo);
        });
    });

    const entradaCodigo = $('#coupon-code');
    $('#apply-coupon').addEventListener('click', aplicarCodigoCheckout);

    entradaCodigo.addEventListener('keydown', (evento) => {
        if (evento.key === 'Enter') {
            evento.preventDefault();
            aplicarCodigoCheckout();
        }
    });

    entradaCodigo.addEventListener('input', () => entradaCodigo.classList.remove('is-invalid'));

    window.addEventListener('popstate', (evento) => {
        const paso = evento.state?.paso ?? 1;
        irAPaso(paso, { historial: false });
    });

    history.replaceState({ paso: 1 }, '');
    ajustarResumen();
    ajustarProgreso();
}

function renderCarritoVacio(titulo, texto, enlace = './productos.html', boton = 'Ver productos') {
    return `
        <div class="checkout-page">
            <div class="checkout-layout is-confirmed">
                <section class="checkout-card checkout-confirmation">
                    <h1 class="checkout-titulo-vacio">${titulo}</h1>
                    <p class="checkout-description">${texto}</p>
                    <a href="${enlace}" class="checkout-button">${boton} ${ICONOS.flechaDer}</a>
                </section>
            </div>
        </div>`;
}

function leerRetorno() {
    const parametros = new URLSearchParams(window.location.search);
    return { pedido: parametros.get('pedido'), resultado: parametros.get('estado') };
}

async function iniciar() {
    const contenedor = document.getElementById('checkout-container');
    if (!contenedor) return;

    const acceso = await comprobarAcceso();

    if (acceso.estado === 'sin-sesion') {
        irALogin();
        return;
    }

    if (acceso.estado === 'error') {
        contenedor.innerHTML = renderCarritoVacio('No pudimos comprobar tu sesión', 'Revisa tu conexión e inténtalo de nuevo.', escapar(paginaActual()), 'Reintentar');
        return;
    }

    const retorno = leerRetorno();

    if (retorno.pedido && retorno.resultado === 'ok') {
        vaciar();
        fijarCodigo(null);
        contenedor.innerHTML = renderCarritoVacio(
            '¡Gracias por tu compra!',
            `Tu pedido ${escapar(retorno.pedido)} fue registrado. Los detalles se enviarán a tu correo.`,
            './index.html',
            'Volver a la tienda',
        );
        return;
    }

    if (!obtenerItems().length) {
        contenedor.innerHTML = renderCarritoVacio('Tu carrito está vacío', 'Agrega piezas desde el catálogo para poder finalizar tu compra.');
        return;
    }

    let inicial;
    try {
        inicial = await cotizar({ items: obtenerItems(), codigo: estado.codigo, envio: estado.envio, codigoPostal: null });
    } catch (error) {
        console.error('Error al cargar el pedido:', error);
        contenedor.innerHTML = renderCarritoVacio('No pudimos cargar tu pedido', 'Revisa tu conexión e inténtalo de nuevo.', './carrito.html', 'Volver al carrito');
        return;
    }

    if (!inicial.lineas.length) {
        contenedor.innerHTML = renderCarritoVacio('Tu carrito está vacío', 'Los productos que tenías ya no están disponibles.');
        return;
    }

    estado.cotizacion = inicial;
    estado.codigo = inicial.codigo;
    if (inicial.codigo !== codigoAplicado()) fijarCodigo(inicial.codigo, inicial.porcentaje, inicial.montoFijo);

    contenedor.innerHTML = renderCheckout();
    iniciarEventos();
    pintarCotizacion();

    if (retorno.pedido && retorno.resultado === 'cancelado') {
        mostrarAviso('El pago no se completó. Tu carrito sigue guardado, puedes intentarlo de nuevo.');
    }
}

if (CONFIG.modo === 'local') console.info('Checkout en modo local: no se realizan cobros.');

document.addEventListener('DOMContentLoaded', iniciar);