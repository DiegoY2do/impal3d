import { renderCard } from '../tienda/cards.js';
import { cargarProductos } from '../../api/productos.js';
import { escapar, moneda } from '../../core/util.js';
import { urlLogin } from '../../core/acceso.js';
import { ErrorApi } from '../../api/cliente.js';
import { listarFavoritos } from '../../core/favoritos.js';
import * as api from '../../api/cuenta.js';
import { ESTADOS } from '../../core/estados.js';

const NUMERO_WHATSAPP = '525641964434';

const ESTADOS_PEDIDO = {
    pendiente_pago: { texto: 'Pendiente de pago', clase: 'pendiente', paso: 0, enCurso: true },
    pagado: { texto: 'Pago recibido', clase: 'pagado', paso: 0, enCurso: true },
    en_produccion: { texto: 'En producción', clase: 'produccion', paso: 1, enCurso: true },
    enviado: { texto: 'En camino', clase: 'camino', paso: 2, enCurso: true },
    entregado: { texto: 'Entregado', clase: 'entregado', paso: 3, enCurso: false },
    cancelado: { texto: 'Cancelado', clase: 'cancelado', paso: null, enCurso: false },
};

const PASOS = ['Recibido', 'En producción', 'En camino', 'Entregado'];

const METODOS_PAGO = { card: 'Tarjeta', transfer: 'Transferencia SPEI', oxxo: 'Pago en OXXO' };

const OPCIONES_MENU = [
    ['resumen', 'Resumen'],
    ['pedidos', 'Mis pedidos'],
    ['direcciones', 'Direcciones'],
    ['datos', 'Datos personales'],
    ['favoritos', 'Favoritos'],
];

const REGLAS = {
    direccion: {
        nombre: [(v) => v.length >= 2 && v.length <= 30, 'Escribe un nombre para la dirección, de 2 a 30 caracteres.'],
        calle: [(v) => v.length >= 5, 'Escribe tu calle y número.'],
        colonia: [(v) => v.length >= 2, 'Escribe tu colonia.'],
        codigoPostal: [(v) => /^\d{5}$/.test(v), 'El código postal debe tener 5 dígitos.'],
        ciudad: [(v) => v.length >= 2, 'Escribe tu ciudad o alcaldía.'],
        estado: [(v) => ESTADOS.includes(v), 'Selecciona tu estado.'],
    },
    datos: {
        nombre: [(v) => v.length >= 2, 'Escribe tu nombre.'],
        apellido: [(v) => v.length >= 2, 'Escribe tu apellido.'],
        correo: [(v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v), 'Escribe un correo válido, por ejemplo: ejemplo@correo.com'],
        telefono: [(v) => v === '' || /^\d{10}$/.test(v), 'Escribe 10 dígitos o déjalo vacío.'],
    },
};

const estado = {
    fase: 'cargando',
    usuario: null,
    pedidos: [],
    direcciones: [],
    catalogo: [],
    detalles: new Map(),
    pendientes: new Set(),
};

let aviso = '';
let repintar = () => {};

const esc = (texto) => escapar(String(texto ?? ''));

const infoEstado = (codigo) => ESTADOS_PEDIDO[codigo] ?? { texto: String(codigo ?? ''), clase: 'pendiente', paso: 0, enCurso: false };

function formatearFecha(valor) {
    const fecha = new Date(valor);
    if (Number.isNaN(fecha.getTime())) return String(valor ?? '');
    return fecha.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
}

function agruparDigitos(texto) {
    return String(texto ?? '').replace(/(\d{4})(?=\d)/g, '$1 ');
}

const idsFavoritos = listarFavoritos;

function productosFavoritos() {
    const porId = new Map(estado.catalogo.map((producto) => [String(producto.id), producto]));
    return idsFavoritos().map((id) => porId.get(id)).filter(Boolean);
}

const iniciales = () =>
    `${(estado.usuario.nombre[0] ?? '')}${(estado.usuario.apellido[0] ?? '')}`.toUpperCase() || 'U';

const enlacePedido = (numero) => `#pedido/${encodeURIComponent(numero)}`;

function etiquetaEstado(codigo) {
    const info = infoEstado(codigo);
    return `<span class="cuenta-estado cuenta-estado-${info.clase}">${esc(info.texto)}</span>`;
}

function listaPedidos(lista) {
    if (!lista.length) {
        return '<p class="cuenta-vacio">Todavía no tienes pedidos. <a href="index.html">Ver productos</a></p>';
    }

    const filas = lista.map((p) => `
        <tr>
            <td class="cuenta-pedido-id">#${esc(p.numero)}</td>
            <td>${esc(formatearFecha(p.fecha))}</td>
            <td>${etiquetaEstado(p.estado)}</td>
            <td class="cuenta-pedido-total">${moneda(p.total)}</td>
            <td class="cuenta-tabla-accion"><a href="${enlacePedido(p.numero)}">Ver detalle<span class="cuenta-solo-lectura"> del pedido ${esc(p.numero)}</span></a></td>
        </tr>
    `).join('');

    const acordeon = lista.map((p) => `
        <details class="cuenta-pedido-item">
            <summary>
                <span class="cuenta-pedido-id">#${esc(p.numero)}</span>
                ${etiquetaEstado(p.estado)}
            </summary>
            <dl class="cuenta-pedido-datos">
                <div><dt>Fecha</dt><dd>${esc(formatearFecha(p.fecha))}</dd></div>
                <div><dt>Total</dt><dd>${moneda(p.total)}</dd></div>
            </dl>
            <a class="cuenta-boton-secundario" href="${enlacePedido(p.numero)}">Ver detalle<span class="cuenta-solo-lectura"> del pedido ${esc(p.numero)}</span></a>
        </details>
    `).join('');

    return `
        <div class="cuenta-tabla-caja">
            <table class="cuenta-tabla">
                <caption class="cuenta-solo-lectura">Tus pedidos</caption>
                <thead>
                    <tr>
                        <th scope="col">Pedido</th><th scope="col">Fecha</th><th scope="col">Estado</th><th scope="col">Total</th>
                        <th scope="col" class="cuenta-tabla-accion">Acción</th>
                    </tr>
                </thead>
                <tbody>${filas}</tbody>
            </table>
        </div>
        <div class="cuenta-pedidos-acordeon">${acordeon}</div>
    `;
}

function textoDireccion(d) {
    return `${esc(d.calle)}<br>${esc(d.colonia)}, ${esc(d.codigoPostal)}, ${esc(d.ciudad)}<br>${esc(d.estado)}`;
}

function tarjetaDireccion(d) {
    return `
        <article class="cuenta-direccion${d.principal ? ' cuenta-direccion-principal' : ''}">
            <div class="cuenta-direccion-titulo">
                <strong>${esc(d.nombre)}</strong>
                ${d.principal ? '<span class="cuenta-etiqueta">Principal</span>' : ''}
            </div>
            <p>${textoDireccion(d)}</p>
            <div class="cuenta-direccion-acciones">
                <a href="#direccion/editar/${esc(d.id)}">Editar<span class="cuenta-solo-lectura"> dirección ${esc(d.nombre)}</span></a>
                <button type="button" class="eliminar" data-accion="eliminar-direccion" data-id="${esc(d.id)}">Eliminar<span class="cuenta-solo-lectura"> dirección ${esc(d.nombre)}</span></button>
            </div>
        </article>
    `;
}

function gridDirecciones() {
    return `
        <div class="cuenta-direcciones">
            ${estado.direcciones.map(tarjetaDireccion).join('')}
            <a class="cuenta-direccion-nueva" href="#direccion/nueva">
                <span class="cuenta-mas" aria-hidden="true">+</span>
                <strong>Agregar dirección</strong>
            </a>
        </div>
    `;
}

function gridFavoritos(lista, esResumen = false) {
    if (!lista.length) {
        return '<p class="cuenta-vacio">Todavía no tienes productos favoritos. <a href="index.html">Ver productos</a></p>';
    }
    return `<div class="cuenta-favoritos${esResumen ? ' cuenta-favoritos--resumen' : ''}">${lista.map(renderCard).join('')}</div>`;
}

function cabecera(titulo, texto) {
    return `
        <div class="cuenta-saludo">
            <h1 tabindex="-1">${titulo}</h1>
            ${texto ? `<p>${texto}</p>` : ''}
        </div>
    `;
}

function noEncontrado(texto, volverA, volverTexto) {
    return `
        ${cabecera(`No encontramos ${texto}`, 'Puede que ya no exista o que el enlace esté incompleto.')}
        <a class="cuenta-volver" href="${volverA}">${volverTexto}</a>
    `;
}

function vistaCargando(clave, etiqueta, titulo) {
    return {
        clave, etiqueta, titulo,
        html: `${cabecera(titulo, '')}<p class="cuenta-cargando" role="status">Cargando…</p>`,
    };
}

function vistaResumen() {
    const enCurso = estado.pedidos.filter((p) => infoEstado(p.estado).enCurso).length;
    const completados = estado.pedidos.filter((p) => p.estado === 'entregado').length;
    const favoritos = productosFavoritos();

    return {
        clave: 'resumen',
        etiqueta: '',
        titulo: 'Resumen',
        html: `
            ${cabecera(`Hola, ${esc(estado.usuario.nombre)}`, 'Aquí puedes revisar tus pedidos, direcciones y favoritos.')}

            <div class="cuenta-stats">
                <div class="cuenta-stat"><p>Pedidos en curso</p><strong>${enCurso}</strong></div>
                <div class="cuenta-stat"><p>Pedidos completados</p><strong>${completados}</strong></div>
                <div class="cuenta-stat"><p>Productos favoritos</p><strong>${favoritos.length}</strong></div>
            </div>

            <section class="cuenta-bloque">
                <div class="cuenta-bloque-cabecera">
                    <h2>Pedidos recientes</h2>
                    <a href="#pedidos">Ver todos</a>
                </div>
                ${listaPedidos(estado.pedidos.slice(0, 4))}
            </section>

            <section class="cuenta-bloque">
                <div class="cuenta-bloque-cabecera">
                    <h2>Mis direcciones</h2>
                    <a href="#direcciones">Administrar</a>
                </div>
                ${gridDirecciones()}
            </section>

            <section class="cuenta-bloque">
                <div class="cuenta-bloque-cabecera">
                    <h2>Mis favoritos</h2>
                    <a href="#favoritos">Ver todos</a>
                </div>
                ${gridFavoritos(favoritos.slice(0, 3), true)}
            </section>
        `,
    };
}

function vistaPedidos() {
    return {
        clave: 'pedidos',
        etiqueta: 'Mis pedidos',
        titulo: 'Mis pedidos',
        html: `
            ${cabecera('Mis pedidos', 'Revisa el estado de cada pedido y abre su detalle.')}
            <section class="cuenta-bloque">${listaPedidos(estado.pedidos)}</section>
        `,
    };
}

function seguimiento(p) {
    const info = infoEstado(p.estado);

    if (p.estado === 'cancelado') {
        return '<p class="cuenta-aviso-cancelado">Este pedido fue cancelado.</p>';
    }

    const pasos = PASOS.map((nombre, i) => `
        <li class="${i < info.paso ? 'hecho' : ''}${i === info.paso ? ' actual' : ''}"${i === info.paso ? ' aria-current="step"' : ''}>
            <i class="cuenta-paso-punto" aria-hidden="true"></i>${nombre}
        </li>
    `).join('');

    const guia = p.seguimiento?.guia
        ? `<p class="cuenta-guia">${esc(p.seguimiento.paqueteria ?? 'Paquetería')} · Guía ${esc(p.seguimiento.guia)}${
            p.seguimiento.url ? ` · <a href="${esc(p.seguimiento.url)}" target="_blank" rel="noopener noreferrer">Rastrear envío</a>` : ''}</p>`
        : '';

    const espera = p.estado === 'pendiente_pago'
        ? '<p class="cuenta-guia">Estamos esperando tu pago para empezar a producir tu pedido.</p>'
        : '';

    return `<ol class="cuenta-pasos">${pasos}</ol>${espera}${guia}`;
}

function tarjetaDatosPago(p) {
    const pago = p.pago ?? {};
    if (p.estado !== 'pendiente_pago' || !(pago.referencia || pago.clabe)) return '';

    return `
        <section class="cuenta-card">
            <h2>Datos de pago</h2>
            <dl class="cuenta-resumen">
                ${pago.clabe ? `<div><dt>CLABE</dt><dd>${esc(agruparDigitos(pago.clabe))}</dd></div>` : ''}
                ${pago.referencia ? `<div><dt>Referencia</dt><dd>${esc(agruparDigitos(pago.referencia))}</dd></div>` : ''}
                <div><dt>Monto</dt><dd>${moneda(p.total)}</dd></div>
                ${pago.vence ? `<div><dt>Vence</dt><dd>${esc(pago.vence)}</dd></div>` : ''}
            </dl>
        </section>
    `;
}

function cargarDetalle(numero) {
    if (estado.pendientes.has(numero)) return;
    estado.pendientes.add(numero);

    api.obtenerPedido(numero)
        .then((detalle) => estado.detalles.set(numero, detalle))
        .catch((error) => estado.detalles.set(numero, error instanceof ErrorApi && error.estado === 404 ? null : 'error'))
        .finally(() => {
            estado.pendientes.delete(numero);
            if (estado.fase === 'listo' && vistaActual().clave === 'pedidos') repintar({ subir: false, foco: false });
        });
}

function vistaPedido(numero) {
    const titulo = `Pedido #${esc(numero)}`;
    const detalle = estado.detalles.get(numero);

    if (detalle === undefined) {
        cargarDetalle(numero);
        return vistaCargando('pedidos', titulo, titulo);
    }

    if (detalle === null) {
        return {
            clave: 'pedidos',
            etiqueta: 'Pedido no encontrado',
            titulo: 'Pedido no encontrado',
            html: noEncontrado('ese pedido', '#pedidos', 'Volver a mis pedidos'),
        };
    }

    if (detalle === 'error') {
        return {
            clave: 'pedidos',
            etiqueta: titulo,
            titulo,
            html: `
                <a class="cuenta-volver" href="#pedidos">Volver a mis pedidos</a>
                ${cabecera('No pudimos cargar el pedido', 'Revisa tu conexión e inténtalo de nuevo.')}
                <button type="button" class="btn-primary" data-accion="reintentar-pedido" data-numero="${esc(numero)}">Reintentar</button>
            `,
        };
    }

    const p = detalle;
    const metodo = METODOS_PAGO[p.pago?.metodo];
    const mensajeWhatsapp = encodeURIComponent(`Hola, tengo una duda sobre mi pedido ${p.numero}.`);

    return {
        clave: 'pedidos',
        etiqueta: titulo,
        titulo,
        html: `
            <a class="cuenta-volver" href="#pedidos">Volver a mis pedidos</a>

            <div class="cuenta-saludo">
                <h1 tabindex="-1">${titulo}</h1>
                <div class="cuenta-detalle-meta">
                    ${etiquetaEstado(p.estado)}
                    <span class="cuenta-detalle-fecha">Realizado el ${esc(formatearFecha(p.fecha))}</span>
                </div>
            </div>

            <section class="cuenta-card cuenta-card-seguimiento">
                <h2>Seguimiento</h2>
                ${seguimiento(p)}
            </section>

            <div class="cuenta-detalle">
                <section class="cuenta-card">
                    <h2>Productos</h2>
                    <ul class="cuenta-lineas">
                        ${p.articulos.map((a) => `
                            <li>
                                ${a.imagen ? `<img class="cuenta-linea-imagen" src="${esc(a.imagen)}" alt="" width="56" height="56" loading="lazy">` : ''}
                                <div class="cuenta-linea-nombre">
                                    ${esc(a.nombre)}
                                    <small>Cantidad: ${esc(a.cantidad)}</small>
                                </div>
                                <strong>${moneda(a.subtotal)}</strong>
                            </li>
                        `).join('')}
                    </ul>
                </section>

                <div class="cuenta-detalle-lado">
                    <section class="cuenta-card">
                        <h2>Resumen</h2>
                        <dl class="cuenta-resumen">
                            <div><dt>Subtotal</dt><dd>${moneda(p.subtotal)}</dd></div>
                            ${p.descuento ? `<div><dt>Descuento${p.codigo ? ` (${esc(p.codigo)})` : ''}</dt><dd>-${moneda(p.descuento)}</dd></div>` : ''}
                            <div><dt>${esc(p.envio?.nombre ?? 'Envío')}</dt><dd>${p.envio?.costo ? moneda(p.envio.costo) : 'Gratis'}</dd></div>
                            ${metodo ? `<div><dt>Pago</dt><dd>${esc(metodo)}</dd></div>` : ''}
                            <div class="cuenta-resumen-total"><dt>Total</dt><dd>${moneda(p.total)}</dd></div>
                        </dl>
                    </section>

                    ${tarjetaDatosPago(p)}

                    <section class="cuenta-card">
                        <h2>Dirección de entrega</h2>
                        ${p.direccion
                            ? `<p>${p.direccion.nombre ? `${esc(p.direccion.nombre)}<br>` : ''}${textoDireccion(p.direccion)}</p>`
                            : '<p>No tenemos una dirección registrada para este pedido.</p>'}
                    </section>

                    <section class="cuenta-card">
                        <h2>¿Dudas con este pedido?</h2>
                        <p><a class="cuenta-enlace" href="https://wa.me/${NUMERO_WHATSAPP}?text=${mensajeWhatsapp}" target="_blank" rel="noopener noreferrer">Escríbenos por WhatsApp</a> con tu número de pedido.</p>
                    </section>
                </div>
            </div>
        `,
    };
}

function vistaDirecciones() {
    return {
        clave: 'direcciones',
        etiqueta: 'Direcciones',
        titulo: 'Direcciones',
        html: `
            ${cabecera('Direcciones', 'Elige dónde quieres recibir tus pedidos.')}
            <section class="cuenta-bloque">${gridDirecciones()}</section>
        `,
    };
}

function campo({ id, nombre, etiqueta, valor = '', tipo = 'text', atributos = '' }) {
    return `
        <div class="cuenta-campo">
            <label for="${id}">${etiqueta}</label>
            <input id="${id}" name="${nombre}" type="${tipo}" value="${esc(valor)}" aria-describedby="${id}-error" ${atributos}>
            <small class="cuenta-error" id="${id}-error"></small>
        </div>
    `;
}

function vistaFormDireccion(modo, id) {
    const editando = modo === 'editar';
    const d = editando ? estado.direcciones.find((x) => String(x.id) === String(id)) : {};

    if (editando && !d) {
        return {
            clave: 'direcciones',
            etiqueta: 'Dirección no encontrada',
            titulo: 'Dirección no encontrada',
            html: noEncontrado('esa dirección', '#direcciones', 'Volver a direcciones'),
        };
    }

    const titulo = editando ? 'Editar dirección' : 'Agregar dirección';
    const marcarPrincipal = editando ? d.principal : estado.direcciones.length === 0;

    return {
        clave: 'direcciones',
        etiqueta: titulo,
        titulo,
        html: `
            <a class="cuenta-volver" href="#direcciones">Volver a direcciones</a>
            ${cabecera(titulo, 'Escribe la dirección completa para que tu pedido llegue sin problemas.')}

            <form class="cuenta-form" data-form="direccion" data-id="${editando ? esc(d.id) : ''}" novalidate>
                <p class="cuenta-mensaje cuenta-mensaje-error" role="alert" data-aviso-form hidden></p>
                ${campo({ id: 'dir-nombre', nombre: 'nombre', etiqueta: 'Nombre de la dirección', valor: d.nombre, atributos: 'maxlength="30" placeholder="Casa, oficina..."' })}
                ${campo({ id: 'dir-calle', nombre: 'calle', etiqueta: 'Calle y número', valor: d.calle, atributos: 'autocomplete="address-line1"' })}
                <div class="cuenta-form-fila">
                    ${campo({ id: 'dir-colonia', nombre: 'colonia', etiqueta: 'Colonia', valor: d.colonia, atributos: 'autocomplete="address-line2"' })}
                    ${campo({ id: 'dir-cp', nombre: 'codigoPostal', etiqueta: 'Código postal', valor: d.codigoPostal, atributos: 'inputmode="numeric" maxlength="5" autocomplete="postal-code"' })}
                </div>
                <div class="cuenta-form-fila">
                    ${campo({ id: 'dir-ciudad', nombre: 'ciudad', etiqueta: 'Ciudad o alcaldía', valor: d.ciudad, atributos: 'autocomplete="address-level2"' })}
                    <div class="cuenta-campo">
                        <label for="dir-estado">Estado</label>
                        <select id="dir-estado" name="estado" aria-describedby="dir-estado-error" autocomplete="address-level1">
                            <option value="">Selecciona tu estado</option>
                            ${ESTADOS.map((nombre) => `<option value="${esc(nombre)}"${nombre === d.estado ? ' selected' : ''}>${esc(nombre)}</option>`).join('')}
                        </select>
                        <small class="cuenta-error" id="dir-estado-error"></small>
                    </div>
                </div>
                <label class="cuenta-check">
                    <input type="checkbox" name="principal"${marcarPrincipal ? ' checked' : ''}>
                    Usar como dirección principal
                </label>
                <div class="cuenta-form-acciones">
                    <button type="submit" class="btn-primary">Guardar dirección</button>
                    <a class="btn-secundary" href="#direcciones">Cancelar</a>
                </div>
            </form>
        `,
    };
}

function vistaDatos() {
    const u = estado.usuario;

    return {
        clave: 'datos',
        etiqueta: 'Datos personales',
        titulo: 'Datos personales',
        html: `
            ${cabecera('Datos personales', 'Mantén tu información al día para recibir tus pedidos y avisos.')}

            <form class="cuenta-form" data-form="datos" novalidate>
                ${aviso ? `<p class="cuenta-mensaje" role="status">${esc(aviso)}</p>` : ''}
                <p class="cuenta-mensaje cuenta-mensaje-error" role="alert" data-aviso-form hidden></p>
                <div class="cuenta-form-fila">
                    ${campo({ id: 'dat-nombre', nombre: 'nombre', etiqueta: 'Nombre', valor: u.nombre, atributos: 'autocomplete="given-name"' })}
                    ${campo({ id: 'dat-apellido', nombre: 'apellido', etiqueta: 'Apellido', valor: u.apellido, atributos: 'autocomplete="family-name"' })}
                </div>
                ${campo({ id: 'dat-correo', nombre: 'correo', etiqueta: 'Correo electrónico', valor: u.correo, tipo: 'email', atributos: 'autocomplete="email"' })}
                ${campo({ id: 'dat-telefono', nombre: 'telefono', etiqueta: 'Teléfono', valor: u.telefono, tipo: 'tel', atributos: 'inputmode="numeric" maxlength="10" autocomplete="tel-national" placeholder="10 dígitos"' })}
                <div class="cuenta-form-acciones">
                    <button type="submit" class="btn-primary">Guardar cambios</button>
                </div>
            </form>
        `,
    };
}

function vistaFavoritos() {
    return {
        clave: 'favoritos',
        etiqueta: 'Favoritos',
        titulo: 'Favoritos',
        html: `
            ${cabecera('Favoritos', 'Los productos que guardaste. Toca el corazón para quitarlos de la lista.')}
            <section class="cuenta-bloque">${gridFavoritos(productosFavoritos())}</section>
        `,
    };
}

function vistaActual() {
    const [seccion, a, b] = location.hash.replace(/^#/, '').split('/').map((parte) => {
        try {
            return decodeURIComponent(parte);
        } catch {
            return parte;
        }
    });

    switch (seccion) {
        case 'pedidos': return vistaPedidos();
        case 'pedido': return vistaPedido(a);
        case 'direcciones': return vistaDirecciones();
        case 'direccion': return vistaFormDireccion(a, b);
        case 'datos': return vistaDatos();
        case 'favoritos': return vistaFavoritos();
        default: return vistaResumen();
    }
}

function envolver(contenido) {
    return `
        <section class="cuenta">
            <div class="container-max">${contenido}</div>
        </section>
    `;
}

function renderEstadoVacio(titulo, texto, acciones) {
    return envolver(`
        <div class="cuenta-estado-pagina">
            ${cabecera(titulo, texto)}
            <div class="cuenta-form-acciones">${acciones}</div>
        </div>
    `);
}

export function renderCuenta() {
    if (estado.fase === 'cargando') {
        return envolver('<p class="cuenta-cargando" role="status">Cargando tu cuenta…</p>');
    }

    if (estado.fase === 'sesion') {
        return renderEstadoVacio(
            'Inicia sesión para ver tu cuenta',
            'Aquí encontrarás tus pedidos, direcciones y favoritos.',
            `<a class="btn-primary" href="${esc(urlLogin())}">Iniciar sesión</a><a class="btn-secundary" href="./index.html">Ir al inicio</a>`,
        );
    }

    if (estado.fase === 'error') {
        return renderEstadoVacio(
            'No pudimos cargar tu cuenta',
            'Revisa tu conexión e inténtalo de nuevo.',
            '<button type="button" class="btn-primary" data-accion="reintentar">Reintentar</button>',
        );
    }

    const vista = vistaActual();
    const nombreMenu = OPCIONES_MENU.find(([clave]) => clave === vista.clave)[1];

    const enlaces = OPCIONES_MENU.map(([clave, texto]) =>
        `<a href="#${clave}"${clave === vista.clave ? ' class="activo" aria-current="page"' : ''}>${texto}</a>`
    ).join('');

    return envolver(`
        <nav class="cuenta-migas" aria-label="Ruta de navegación">
            <a href="index.html">Inicio</a>
            <span aria-hidden="true">/</span>
            ${vista.etiqueta
                ? `<a href="#resumen">Mi cuenta</a><span aria-hidden="true">/</span><span class="cuenta-migas-actual">${vista.etiqueta}</span>`
                : '<span class="cuenta-migas-actual">Mi cuenta</span>'}
        </nav>

        <div class="cuenta-layout">
            <aside class="cuenta-menu">
                <div class="cuenta-perfil">
                    <div class="cuenta-avatar" aria-hidden="true">${esc(iniciales())}</div>
                    <div>
                        <strong>${esc(estado.usuario.nombre)} ${esc(estado.usuario.apellido)}</strong>
                        <p>${esc(estado.usuario.correo)}</p>
                    </div>
                </div>

                <button type="button" class="cuenta-menu-toggle" data-accion="menu-toggle"
                        aria-expanded="false" aria-controls="cuenta-menu-lista">
                    <span>Menú: ${nombreMenu}</span>
                    <i class="cuenta-menu-flecha" aria-hidden="true"></i>
                </button>

                <nav id="cuenta-menu-lista" class="cuenta-enlaces" aria-label="Menú de cuenta">
                    ${enlaces}
                    <button type="button" data-accion="salir">Cerrar sesión</button>
                </nav>
            </aside>

            <div class="cuenta-contenido">${vista.html}</div>
        </div>
    `);
}

function validar(form, tipo) {
    let primero = null;

    Object.entries(REGLAS[tipo]).forEach(([nombre, [prueba, mensaje]]) => {
        const campoForm = form.elements[nombre];
        const valor = campoForm.value.trim();
        const valido = prueba(valor);
        const error = document.getElementById(`${campoForm.id}-error`);

        campoForm.classList.toggle('is-invalid', !valido);
        campoForm.setAttribute('aria-invalid', String(!valido));
        if (error) error.textContent = valido ? '' : mensaje;
        if (!valido && !primero) primero = campoForm;
    });

    if (primero) primero.focus();
    return !primero;
}

function marcarErroresServidor(form, errores) {
    let primero = null;

    Object.entries(errores).forEach(([nombre, mensaje]) => {
        const campoForm = form.elements[nombre];
        const error = campoForm ? document.getElementById(`${campoForm.id}-error`) : null;
        if (!campoForm || !error) return;

        campoForm.classList.add('is-invalid');
        campoForm.setAttribute('aria-invalid', 'true');
        error.textContent = mensaje;
        if (!primero) primero = campoForm;
    });

    primero?.focus();
    return Boolean(primero);
}

function mostrarAvisoForm(form, texto) {
    const caja = form.querySelector('[data-aviso-form]');
    if (!caja) return;
    caja.textContent = texto;
    caja.hidden = !texto;
}

export function initCuenta() {
    const contenedor = document.querySelector('#cuenta');
    if (!contenedor) return;

    const pintar = ({ subir = true, foco = true } = {}) => {
        contenedor.innerHTML = renderCuenta();
        aviso = '';

        if (estado.fase === 'listo') document.title = `${vistaActual().titulo} | Mi cuenta | IMP AL3D`;
        if (subir) window.scrollTo({ top: 0 });
        if (foco) contenedor.querySelector('h1')?.focus({ preventScroll: true });
    };

    repintar = pintar;

    async function cargar() {
        estado.fase = 'cargando';
        pintar({ subir: false, foco: false });

        try {
            const [usuario, pedidos, direcciones, catalogo] = await Promise.all([
                api.obtenerUsuario(),
                api.listarPedidos(),
                api.listarDirecciones(),
                cargarProductos().catch(() => []),
            ]);

            estado.usuario = usuario;
            estado.pedidos = pedidos;
            estado.direcciones = direcciones;
            estado.catalogo = catalogo;
            estado.detalles.clear();
            estado.fase = 'listo';
        } catch (error) {
            estado.fase = error instanceof ErrorApi && error.estado === 401 ? 'sesion' : 'error';
        }

        pintar({ subir: false, foco: false });
    }

    window.addEventListener('hashchange', () => {
        if (estado.fase === 'listo') pintar();
    });

    document.addEventListener('favoritos:cambio', () => {
        if (estado.fase !== 'listo') return;
        const { clave } = vistaActual();
        if (clave === 'resumen' || clave === 'favoritos') pintar({ subir: false });
    });

    contenedor.addEventListener('click', async (evento) => {
        const boton = evento.target.closest('[data-accion]');
        if (!boton) return;

        const accion = boton.dataset.accion;

        if (accion === 'menu-toggle') {
            const abierto = boton.closest('.cuenta-menu').classList.toggle('abierto');
            boton.setAttribute('aria-expanded', String(abierto));
        }

        if (accion === 'reintentar') cargar();

        if (accion === 'reintentar-pedido') {
            estado.detalles.delete(boton.dataset.numero);
            pintar({ subir: false, foco: false });
        }

        if (accion === 'salir') {
            try {
                await api.cerrarSesion();
            } catch {}
            window.location.assign('./index.html');
        }

        if (accion === 'eliminar-direccion') {
            if (!window.confirm('¿Eliminar esta dirección?')) return;

            try {
                await api.eliminarDireccion(boton.dataset.id);
                estado.direcciones = await api.listarDirecciones();
                pintar({ subir: false });
            } catch (error) {
                if (error instanceof ErrorApi && error.estado === 401) {
                    estado.fase = 'sesion';
                    pintar({ subir: false, foco: false });
                    return;
                }
                window.alert('No pudimos eliminar la dirección. Inténtalo de nuevo.');
            }
        }
    });

    contenedor.addEventListener('input', (evento) => {
        const { name } = evento.target;
        if (name === 'codigoPostal') evento.target.value = evento.target.value.replace(/\D/g, '').slice(0, 5);
        if (name === 'telefono') evento.target.value = evento.target.value.replace(/\D/g, '').slice(0, 10);
    });

    contenedor.addEventListener('submit', async (evento) => {
        const form = evento.target.closest('form[data-form]');
        if (!form) return;
        evento.preventDefault();

        const tipo = form.dataset.form;
        mostrarAvisoForm(form, '');
        if (!validar(form, tipo)) return;

        const datos = Object.fromEntries(new FormData(form));
        Object.keys(datos).forEach((clave) => {
            if (typeof datos[clave] === 'string') datos[clave] = datos[clave].trim();
        });

        const enviar = form.querySelector('[type="submit"]');
        enviar.disabled = true;

        try {
            if (tipo === 'direccion') {
                await api.guardarDireccion({
                    nombre: datos.nombre,
                    calle: datos.calle,
                    colonia: datos.colonia,
                    codigoPostal: datos.codigoPostal,
                    ciudad: datos.ciudad,
                    estado: datos.estado,
                    principal: datos.principal === 'on',
                }, form.dataset.id || null);

                estado.direcciones = await api.listarDirecciones();
                location.hash = '#direcciones';
            } else {
                estado.usuario = await api.guardarUsuario({
                    nombre: datos.nombre,
                    apellido: datos.apellido,
                    correo: datos.correo,
                    telefono: datos.telefono,
                });
                aviso = 'Tus datos se guardaron correctamente.';
                pintar({ subir: false });
            }
        } catch (error) {
            enviar.disabled = false;

            if (error instanceof ErrorApi && error.estado === 401) {
                estado.fase = 'sesion';
                pintar({ subir: false, foco: false });
                return;
            }

            if (error instanceof ErrorApi && error.estado === 400 && error.datos?.errores && marcarErroresServidor(form, error.datos.errores)) {
                mostrarAvisoForm(form, 'Revisa los datos marcados en rojo.');
                return;
            }

            mostrarAvisoForm(form, error instanceof ErrorApi
                ? (error.datos?.mensaje ?? 'No pudimos guardar los cambios. Inténtalo de nuevo en unos minutos.')
                : 'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.');
        }
    });

    cargar();
}

