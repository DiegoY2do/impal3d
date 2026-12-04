import { ErrorApi } from '../../api/cliente.js';
import { ESTADOS_PEDIDO, cambiarEstadoPedido, leerPedidos } from '../../api/admin-demo.js';
import { fechaIso, formatoFechaHora } from '../../core/fechas.js';
import { moneda } from '../../core/util.js';
import { abrirCajon } from '../components/cajon.js';
import { icono } from '../components/iconos.js';
import { montarTopbar } from '../components/topbar.js';
import { toast } from '../components/toast.js';
import { esc } from '../components/util.js';
import { avisoDemo, campoError, chips, descargarCsv, ESTADOS_PEDIDO_UI, limpiarError, METODOS_PAGO_UI, mostrarErrores, normalizar, paginar, pieTabla, pillPedido, pintarConFoco, textoEstadoPedido } from './kit.js';
import { contarPorEstado, delPeriodo, rango } from './metricas.js';

const POR_PAGINA = 12;
const PAQUETERIAS = ['Estafeta', 'DHL', 'Paquetexpress', 'Redpack', 'FedEx'];

const RANGOS = [
    { valor: 'todos', texto: 'Todo el periodo' },
    { valor: '7', texto: 'Últimos 7 días' },
    { valor: '30', texto: 'Últimos 30 días' },
    { valor: '90', texto: 'Últimos 90 días' },
];

const unidadesDe = (pedido) => pedido.articulos.reduce((suma, linea) => suma + linea.cantidad, 0);

function resumenArticulos(pedido) {
    const [primero, ...resto] = pedido.articulos;
    return `${primero.nombre}${resto.length ? ` y ${resto.length} más` : ''}`;
}

function fila(pedido) {
    const unidades = unidadesDe(pedido);
    return `
        <tr class="is-clic" data-numero="${esc(pedido.numero)}">
            <td>
                <div class="pk-celda-doble">
                    <button type="button" class="pk-btn-texto pk-mono" data-abrir aria-label="Ver el pedido ${esc(pedido.numero)}">${esc(pedido.numero)}</button>
                    <small>${esc(formatoFechaHora(pedido.fecha))}</small>
                </div>
            </td>
            <td>
                <div class="pk-celda-doble">
                    <strong>${esc(pedido.cliente.nombre)}</strong>
                    <small>${esc(pedido.cliente.correo)}</small>
                </div>
            </td>
            <td>
                <div class="pk-celda-doble">
                    <strong>${unidades} ${unidades === 1 ? 'pieza' : 'piezas'}</strong>
                    <small>${esc(resumenArticulos(pedido))}</small>
                </div>
            </td>
            <td>${esc(METODOS_PAGO_UI[pedido.pago.metodo] ?? pedido.pago.metodo)}</td>
            <td class="is-num">
                <strong>${esc(moneda(pedido.total))}</strong>
                ${pedido.codigo ? `<span class="pk-vigencia">Cupón ${esc(pedido.codigo)}</span>` : ''}
            </td>
            <td>${pillPedido(pedido.estado)}</td>
        </tr>`;
}

function bloqueMiniatura(imagen) {
    return imagen
        ? `<img class="pk-miniatura" src="${esc(imagen)}" alt="" width="44" height="44" loading="lazy">`
        : '<span class="pk-miniatura" aria-hidden="true"></span>';
}

function formularioEstado(pedido) {
    const seguimiento = pedido.seguimiento ?? {};
    return `
        <form class="pk-seccion-cajon pk-form" id="pd-form" novalidate>
            <h3>Actualizar estado</h3>
            <div class="pn-campo">
                <label for="pd-estado">Estado del pedido</label>
                <select class="pn-input" id="pd-estado" name="estado">
                    ${ESTADOS_PEDIDO.map((valor) => `<option value="${valor}" ${valor === pedido.estado ? 'selected' : ''}>${esc(textoEstadoPedido(valor))}</option>`).join('')}
                </select>
                ${campoError('estado')}
            </div>
            <div class="pk-form" data-envio ${pedido.estado === 'enviado' ? '' : 'hidden'}>
                <div class="pn-grid-2">
                    <div class="pn-campo">
                        <label for="pd-paqueteria">Paquetería</label>
                        <input class="pn-input" id="pd-paqueteria" name="paqueteria" list="pd-paqueterias" autocomplete="off" placeholder="Ej. Estafeta" value="${esc(seguimiento.paqueteria ?? '')}">
                        <datalist id="pd-paqueterias">${PAQUETERIAS.map((nombre) => `<option value="${esc(nombre)}"></option>`).join('')}</datalist>
                        ${campoError('paqueteria')}
                    </div>
                    <div class="pn-campo">
                        <label for="pd-guia">Número de guía</label>
                        <input class="pn-input pk-mono" id="pd-guia" name="guia" autocomplete="off" placeholder="Ej. 1234567890" value="${esc(seguimiento.guia ?? '')}">
                        ${campoError('guia')}
                    </div>
                </div>
            </div>
        </form>`;
}

function detalle(pedido) {
    const { cliente, direccion, pago, envio } = pedido;
    const historial = [...pedido.historial].reverse();

    return `
        <section class="pk-seccion-cajon">
            <h3>Cliente</h3>
            <dl class="pk-lista-def">
                <dt>Nombre</dt><dd>${esc(cliente.nombre)}</dd>
                <dt>Correo</dt><dd>${esc(cliente.correo)}</dd>
                <dt>Teléfono</dt><dd>${esc(cliente.telefono)}</dd>
            </dl>
        </section>

        <section class="pk-seccion-cajon">
            <h3>Artículos</h3>
            <ul class="pk-lineas">
                ${pedido.articulos.map((linea) => `
                <li>
                    ${bloqueMiniatura(linea.imagen)}
                    <div>
                        <strong>${esc(linea.nombre)}</strong>
                        <small>${linea.cantidad} × ${esc(moneda(linea.precioUnitario))}</small>
                    </div>
                    <strong>${esc(moneda(linea.subtotal))}</strong>
                </li>`).join('')}
            </ul>
            <dl class="pk-totales">
                <dt>Subtotal</dt><dd>${esc(moneda(pedido.subtotal))}</dd>
                ${pedido.descuento > 0 ? `<dt>Descuento${pedido.codigo ? ` (${esc(pedido.codigo)})` : ''}</dt><dd>−${esc(moneda(pedido.descuento))}</dd>` : ''}
                <dt>${esc(envio.nombre)}</dt><dd>${envio.costo ? esc(moneda(envio.costo)) : 'Gratis'}</dd>
                <dt class="is-total">Total</dt><dd class="is-total">${esc(moneda(pedido.total))}</dd>
            </dl>
        </section>

        <section class="pk-seccion-cajon">
            <h3>Entrega</h3>
            <p>${esc(direccion.calle)}<br>${esc(direccion.colonia)}, C.P. ${esc(direccion.codigoPostal)}<br>${esc(direccion.ciudad)}, ${esc(direccion.estado)}</p>
            ${pedido.seguimiento ? `
            <dl class="pk-lista-def">
                <dt>Paquetería</dt><dd>${esc(pedido.seguimiento.paqueteria)}</dd>
                <dt>Guía</dt><dd class="pk-mono">${esc(pedido.seguimiento.guia)}</dd>
            </dl>` : ''}
        </section>

        <section class="pk-seccion-cajon">
            <h3>Pago</h3>
            <dl class="pk-lista-def">
                <dt>Método</dt><dd>${esc(METODOS_PAGO_UI[pago.metodo] ?? pago.metodo)}</dd>
                ${pago.referencia ? `<dt>Referencia</dt><dd class="pk-mono">${esc(pago.referencia)}</dd>` : ''}
            </dl>
        </section>

        <section class="pk-seccion-cajon">
            <h3>Historial</h3>
            <ol class="pk-linea-tiempo">
                ${historial.map((paso) => `<li><span>${esc(textoEstadoPedido(paso.estado))}</span><small>${esc(formatoFechaHora(paso.fecha))}</small></li>`).join('')}
            </ol>
        </section>

        ${formularioEstado(pedido)}`;
}

const subtituloPedido = (pedido) => `${formatoFechaHora(pedido.fecha)} · ${textoEstadoPedido(pedido.estado)}`;

export async function montar(contenedor, vigente, parametros = new URLSearchParams()) {
    const pedidos = await leerPedidos();
    if (!vigente()) return;

    const inicial = parametros.get('estado');
    const estado = {
        filtro: ESTADOS_PEDIDO.includes(inicial) ? inicial : 'todos',
        busqueda: parametros.get('buscar') ?? '',
        rango: 'todos',
        pagina: 1,
    };

    contenedor.innerHTML = `
        <div class="pk-pila">
            ${avisoDemo('Los pedidos son ficticios y los cambios de estado se guardan solo en este navegador.')}
            <section class="pn-card pk-card-tabla">
                <div class="pk-barra">
                    <input type="search" class="pn-input pk-buscar" placeholder="Buscar por pedido, cliente o correo" aria-label="Buscar pedidos" value="${esc(estado.busqueda)}" data-buscar>
                    <select class="pn-input pk-select" aria-label="Periodo" data-rango>
                        ${RANGOS.map((opcion) => `<option value="${opcion.valor}">${esc(opcion.texto)}</option>`).join('')}
                    </select>
                </div>
                <div class="pk-barra" data-chips></div>
                <div class="pk-tabla-wrap" data-tabla tabindex="0" role="region" aria-label="Lista de pedidos"></div>
                <div data-pie></div>
            </section>
        </div>`;

    const raiz = contenedor.firstElementChild;
    const cajaChips = contenedor.querySelector('[data-chips]');
    const cajaTabla = contenedor.querySelector('[data-tabla]');
    const cajaPie = contenedor.querySelector('[data-pie]');

    function base() {
        const termino = normalizar(estado.busqueda.trim());
        const periodo = estado.rango === 'todos' ? null : rango(Number(estado.rango));
        const incluidos = periodo ? delPeriodo(pedidos, periodo.inicio, periodo.fin) : pedidos;
        return termino
            ? incluidos.filter((pedido) => normalizar(`${pedido.numero} ${pedido.cliente.nombre} ${pedido.cliente.correo}`).includes(termino))
            : incluidos;
    }

    const visibles = () => {
        const lista = base();
        return estado.filtro === 'todos' ? lista : lista.filter((pedido) => pedido.estado === estado.filtro);
    };

    function pintarTopbar() {
        const porAtender = pedidos.filter((pedido) => pedido.estado === 'pagado' || pedido.estado === 'en_produccion').length;
        montarTopbar({
            titulo: 'Pedidos',
            subtitulo: `${pedidos.length} pedidos · ${porAtender} por atender`,
            acciones: [{ texto: `${icono('descargar', 16)} Exportar CSV`, tipo: 'secundario' }],
        });
        document.querySelector('#panel-topbar .pn-topbar__acciones button')?.addEventListener('click', exportar);
    }

    function pintarChips() {
        const conteo = contarPorEstado(base());
        pintarConFoco(cajaChips, chips({
            etiqueta: 'Filtrar por estado',
            activo: estado.filtro,
            nombre: 'filtro',
            opciones: [
                { valor: 'todos', texto: 'Todos', cantidad: Object.values(conteo).reduce((suma, cantidad) => suma + cantidad, 0) },
                ...ESTADOS_PEDIDO.map((valor) => ({ valor, texto: ESTADOS_PEDIDO_UI[valor].corto, cantidad: conteo[valor] ?? 0 })),
            ],
        }));
    }

    function pintarTabla() {
        const lista = visibles();
        const pagina = paginar(lista, estado.pagina, POR_PAGINA);
        estado.pagina = pagina.pagina;

        if (!lista.length) {
            cajaTabla.innerHTML = '<div class="pk-vacio"><strong>No hay pedidos que coincidan</strong>Cambia el estado, el periodo o la búsqueda.</div>';
            cajaPie.innerHTML = '';
            return;
        }

        cajaTabla.innerHTML = `
            <table class="pk-tabla">
                <thead>
                    <tr><th>Pedido</th><th>Cliente</th><th>Artículos</th><th>Pago</th><th class="is-num">Total</th><th>Estado</th></tr>
                </thead>
                <tbody>${pagina.items.map(fila).join('')}</tbody>
            </table>`;
        pintarConFoco(cajaPie, pieTabla(pagina, 'pedidos'));
    }

    function pintarLista() {
        pintarChips();
        pintarTabla();
    }

    function exportar() {
        const lista = visibles();
        if (!lista.length) {
            toast('No hay pedidos para exportar con estos filtros.', 'aviso');
            return;
        }
        descargarCsv(
            `pedidos-impal3d-${fechaIso()}.csv`,
            ['Pedido', 'Fecha', 'Cliente', 'Correo', 'Estado', 'Piezas', 'Subtotal', 'Descuento', 'Cupón', 'Envío', 'Total', 'Método de pago', 'Paquetería', 'Guía'],
            lista.map((pedido) => [
                pedido.numero,
                formatoFechaHora(pedido.fecha),
                pedido.cliente.nombre,
                pedido.cliente.correo,
                textoEstadoPedido(pedido.estado),
                unidadesDe(pedido),
                pedido.subtotal,
                pedido.descuento,
                pedido.codigo ?? '',
                pedido.envio.costo,
                pedido.total,
                METODOS_PAGO_UI[pedido.pago.metodo] ?? pedido.pago.metodo,
                pedido.seguimiento?.paqueteria ?? '',
                pedido.seguimiento?.guia ?? '',
            ]),
        );
        toast(`${lista.length} ${lista.length === 1 ? 'pedido exportado' : 'pedidos exportados'}.`);
    }

    function abrirDetalle(numero) {
        const pedido = pedidos.find((candidato) => candidato.numero === numero);
        if (!pedido) return;

        const cajon = abrirCajon({
            titulo: `Pedido ${pedido.numero}`,
            subtitulo: subtituloPedido(pedido),
            contenido: detalle(pedido),
            pie: `<button type="button" class="pn-btn pn-btn--secundario" data-cajon-cerrar>Cerrar</button>
                  <button type="submit" form="pd-form" class="pn-btn pn-btn--primario" data-guardar>Guardar estado</button>`,
            ancho: true,
            volverA: () => cajaTabla.querySelector(`tr[data-numero="${CSS.escape(pedido.numero)}"] [data-abrir]`) ?? cajaChips.querySelector('.is-activo'),
        });

        const guardar = cajon.pie.querySelector('[data-guardar]');

        cajon.cuerpo.addEventListener('change', (evento) => {
            if (evento.target.name !== 'estado') return;
            const envio = cajon.cuerpo.querySelector('[data-envio]');
            envio.hidden = evento.target.value !== 'enviado';
            if (!envio.hidden) envio.querySelector('input')?.focus();
        });

        cajon.cuerpo.addEventListener('input', (evento) => limpiarError(evento.target));

        cajon.cuerpo.addEventListener('submit', async (evento) => {
            evento.preventDefault();
            const form = evento.target;
            const nuevo = form.elements.estado.value;
            const paqueteria = form.elements.paqueteria.value.trim();
            const guia = form.elements.guia.value.trim();
            const envia = nuevo === 'enviado';

            const sinCambios = nuevo === pedido.estado
                && (!envia || (paqueteria === (pedido.seguimiento?.paqueteria ?? '') && guia === (pedido.seguimiento?.guia ?? '')));
            if (sinCambios) {
                toast('No hay cambios que guardar.', 'aviso');
                return;
            }

            if (nuevo === 'cancelado' && !confirm(`¿Cancelar el pedido ${pedido.numero}?`)) return;

            guardar.disabled = true;
            try {
                await cambiarEstadoPedido(pedido.numero, nuevo, envia ? { paqueteria, guia } : null);
                toast(`Pedido ${pedido.numero}: ${textoEstadoPedido(nuevo).toLowerCase()}.`);
                cajon.titulo(`Pedido ${pedido.numero}`, subtituloPedido(pedido));
                cajon.cuerpo.innerHTML = detalle(pedido);
                pintarTopbar();
                pintarLista();
            } catch (error) {
                if (error instanceof ErrorApi && error.estado === 400 && error.datos?.errores) {
                    mostrarErrores(form, error.datos.errores);
                    toast(error.datos.mensaje ?? 'Revisa los campos marcados.', 'error');
                } else {
                    toast(error.message, 'error');
                }
            } finally {
                guardar.disabled = false;
            }
        });
    }

    raiz.addEventListener('input', (evento) => {
        if (!evento.target.matches('[data-buscar]')) return;
        estado.busqueda = evento.target.value;
        estado.pagina = 1;
        pintarLista();
    });

    raiz.addEventListener('change', (evento) => {
        if (!evento.target.matches('[data-rango]')) return;
        estado.rango = evento.target.value;
        estado.pagina = 1;
        pintarLista();
    });

    raiz.addEventListener('click', (evento) => {
        const chip = evento.target.closest('[data-filtro]');
        if (chip) {
            estado.filtro = chip.dataset.filtro;
            estado.pagina = 1;
            pintarLista();
            return;
        }

        const pagina = evento.target.closest('[data-pagina]');
        if (pagina) {
            estado.pagina += pagina.dataset.pagina === 'siguiente' ? 1 : -1;
            pintarTabla();
            window.scrollTo(0, 0);
            return;
        }

        const filaPedido = evento.target.closest('tr[data-numero]');
        if (filaPedido) abrirDetalle(filaPedido.dataset.numero);
    });

    pintarTopbar();
    pintarLista();

    const abrir = parametros.get('ver');
    if (abrir) abrirDetalle(abrir);
}
