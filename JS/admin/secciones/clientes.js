import { leerClientes, leerPedidos } from '../../api/admin-demo.js';
import { aFecha, formatoFecha, haceCuanto } from '../../core/fechas.js';
import { moneda } from '../../core/util.js';
import { abrirCajon } from '../components/cajon.js';
import { montarTopbar } from '../components/topbar.js';
import { esc } from '../components/util.js';
import { avisoDemo, calcularDelta, chips, iniciales, kpi, normalizar, paginar, pieTabla, pillPedido, pillSimple, pintarConFoco } from './kit.js';
import { rango } from './metricas.js';

const POR_PAGINA = 10;
const MAX_PEDIDOS_EN_CAJON = 8;

const SEGMENTOS_UI = {
    nuevo: { texto: 'Nuevo', corto: 'Nuevos', tono: 'info' },
    recurrente: { texto: 'Recurrente', corto: 'Recurrentes', tono: 'acento' },
    activo: { texto: 'Activo', corto: 'Activos', tono: 'ok' },
    inactivo: { texto: 'Inactivo', corto: 'Inactivos', tono: 'tenue' },
    'sin-pedidos': { texto: 'Sin pedidos', corto: 'Sin pedidos', tono: 'aviso' },
};

const ORDENES = [
    { valor: 'recientes', texto: 'Más recientes' },
    { valor: 'gasto', texto: 'Mayor gasto' },
    { valor: 'pedidos', texto: 'Más pedidos' },
    { valor: 'nombre', texto: 'Nombre (A–Z)' },
];

const COMPARADORES = {
    recientes: (a, b) => aFecha(b.registro) - aFecha(a.registro),
    gasto: (a, b) => b.gastado - a.gastado || b.pedidos - a.pedidos,
    pedidos: (a, b) => b.pedidos - a.pedidos || b.gastado - a.gastado,
    nombre: (a, b) => `${a.nombre} ${a.apellidos}`.localeCompare(`${b.nombre} ${b.apellidos}`, 'es'),
};

const nombreCompleto = (cliente) => `${cliente.nombre} ${cliente.apellidos}`;
const pillSegmento = (segmento) => pillSimple(SEGMENTOS_UI[segmento].tono, SEGMENTOS_UI[segmento].texto);
const piezas = (cantidad) => `${cantidad} ${cantidad === 1 ? 'pieza' : 'piezas'}`;

function fila(cliente) {
    return `
        <tr class="is-clic" data-id="${cliente.id}">
            <td>
                <div class="pk-producto">
                    <span class="pk-avatar" aria-hidden="true">${esc(iniciales(nombreCompleto(cliente)))}</span>
                    <div class="pk-celda-doble">
                        <button type="button" class="pk-btn-texto" data-abrir aria-label="Ver a ${esc(nombreCompleto(cliente))}">${esc(nombreCompleto(cliente))}</button>
                        <small>${esc(cliente.correo)}</small>
                    </div>
                </div>
            </td>
            <td>
                <div class="pk-celda-doble">
                    <strong>${esc(cliente.direccion.ciudad)}</strong>
                    <small>${esc(cliente.direccion.estado)}</small>
                </div>
            </td>
            <td class="is-num">${cliente.pedidos}</td>
            <td class="is-num">${cliente.gastado ? `<strong>${esc(moneda(Math.round(cliente.gastado)))}</strong>` : '—'}</td>
            <td>
                ${cliente.ultimoPedido
        ? `<div class="pk-celda-doble"><strong>${esc(haceCuanto(cliente.ultimoPedido))}</strong><small>${esc(formatoFecha(cliente.ultimoPedido))}</small></div>`
        : '<span class="pk-vigencia">Sin compras</span>'}
            </td>
            <td>${pillSegmento(cliente.segmento)}</td>
        </tr>`;
}

function detalle(cliente, pedidos) {
    const direccion = cliente.direccion;
    const ticket = cliente.pedidos ? cliente.gastado / cliente.pedidos : 0;
    const recientes = pedidos.slice(0, MAX_PEDIDOS_EN_CAJON);
    const restantes = pedidos.length - recientes.length;

    return `
        <section class="pk-seccion-cajon">
            <h3>Resumen</h3>
            <dl class="pk-lista-def">
                <dt>Segmento</dt><dd>${pillSegmento(cliente.segmento)}</dd>
                <dt>Pedidos</dt><dd>${cliente.pedidos}</dd>
                <dt>Gastado</dt><dd>${cliente.gastado ? esc(moneda(Math.round(cliente.gastado))) : '—'}</dd>
                <dt>Ticket promedio</dt><dd>${ticket ? esc(moneda(Math.round(ticket))) : '—'}</dd>
                <dt>Cliente desde</dt><dd>${esc(formatoFecha(cliente.registro))}</dd>
            </dl>
        </section>

        <section class="pk-seccion-cajon">
            <h3>Contacto</h3>
            <dl class="pk-lista-def">
                <dt>Correo</dt><dd>${esc(cliente.correo)}</dd>
                <dt>Teléfono</dt><dd>${esc(cliente.telefono)}</dd>
            </dl>
            <p>${esc(direccion.calle)}<br>${esc(direccion.colonia)}, C.P. ${esc(direccion.codigoPostal)}<br>${esc(direccion.ciudad)}, ${esc(direccion.estado)}</p>
        </section>

        <section class="pk-seccion-cajon">
            <h3>Pedidos</h3>
            ${pedidos.length ? `
            <ul class="pk-lineas">
                ${recientes.map((pedido) => `
                <li>
                    <div>
                        <a class="pk-mono" href="#/pedidos?ver=${esc(pedido.numero)}">${esc(pedido.numero)}</a>
                        <small>${esc(formatoFecha(pedido.fecha))} · ${esc(piezas(pedido.articulos.reduce((suma, linea) => suma + linea.cantidad, 0)))}</small>
                    </div>
                    ${pillPedido(pedido.estado)}
                    <strong>${esc(moneda(pedido.total))}</strong>
                </li>`).join('')}
            </ul>
            ${restantes > 0 ? `<p class="pn-hint">y ${restantes} ${restantes === 1 ? 'pedido más' : 'pedidos más'}.</p>` : ''}` : '<p class="pn-hint">Todavía no ha hecho pedidos.</p>'}
        </section>`;
}

export async function montar(contenedor, vigente) {
    const [clientes, todosLosPedidos] = await Promise.all([leerClientes(), leerPedidos()]);
    if (!vigente()) return;

    const estado = { filtro: 'todos', busqueda: '', orden: 'recientes', pagina: 1 };

    contenedor.innerHTML = `
        <div class="pk-pila">
            ${avisoDemo('Los clientes son ficticios (correos @example.com). Con el back conectado verás a las personas que se registren en tu tienda.')}
            <div class="pk-kpis" data-kpis></div>
            <section class="pn-card pk-card-tabla">
                <div class="pk-barra">
                    <input type="search" class="pn-input pk-buscar" placeholder="Buscar por nombre, correo o ciudad" aria-label="Buscar clientes" data-buscar>
                    <select class="pn-input pk-select" aria-label="Ordenar clientes" data-orden>
                        ${ORDENES.map((opcion) => `<option value="${opcion.valor}">${esc(opcion.texto)}</option>`).join('')}
                    </select>
                </div>
                <div class="pk-barra" data-chips></div>
                <div class="pk-tabla-wrap" data-tabla tabindex="0" role="region" aria-label="Lista de clientes"></div>
                <div data-pie></div>
            </section>
        </div>`;

    const raiz = contenedor.firstElementChild;
    const cajaKpis = contenedor.querySelector('[data-kpis]');
    const cajaChips = contenedor.querySelector('[data-chips]');
    const cajaTabla = contenedor.querySelector('[data-tabla]');
    const cajaPie = contenedor.querySelector('[data-pie]');

    const buscados = () => {
        const termino = normalizar(estado.busqueda.trim());
        return termino
            ? clientes.filter((cliente) => normalizar(`${nombreCompleto(cliente)} ${cliente.correo} ${cliente.direccion.ciudad} ${cliente.direccion.estado}`).includes(termino))
            : clientes;
    };

    function pintarTopbar() {
        montarTopbar({ titulo: 'Clientes', subtitulo: `${clientes.length} clientes registrados` });
    }

    function pintarKpis() {
        const actual = rango(30);
        const nuevos = clientes.filter((cliente) => { const t = aFecha(cliente.registro).getTime(); return t >= actual.inicio && t < actual.fin; }).length;
        const previos = clientes.filter((cliente) => { const t = aFecha(cliente.registro).getTime(); return t >= actual.previoInicio && t < actual.previoFin; }).length;
        const conCompras = clientes.filter((cliente) => cliente.pedidos > 0);
        const gastado = conCompras.reduce((suma, cliente) => suma + cliente.gastado, 0);

        cajaKpis.innerHTML = [
            kpi({ etiqueta: 'Clientes', valor: clientes.length.toLocaleString('es-MX'), pie: `${conCompras.length} con compras` }),
            kpi({ etiqueta: 'Nuevos en 30 días', valor: String(nuevos), delta: calcularDelta(nuevos, previos), pie: 'vs. los 30 días anteriores' }),
            kpi({ etiqueta: 'Recurrentes', valor: String(clientes.filter((cliente) => cliente.segmento === 'recurrente').length), pie: '3 o más pedidos' }),
            kpi({ etiqueta: 'Gasto promedio', valor: moneda(conCompras.length ? Math.round(gastado / conCompras.length) : 0), pie: 'por cliente con compras' }),
        ].join('');
    }

    function pintarChips() {
        const lista = buscados();
        pintarConFoco(cajaChips, chips({
            etiqueta: 'Filtrar por segmento',
            activo: estado.filtro,
            nombre: 'filtro',
            opciones: [
                { valor: 'todos', texto: 'Todos', cantidad: lista.length },
                ...Object.entries(SEGMENTOS_UI).map(([valor, datos]) => ({ valor, texto: datos.corto, cantidad: lista.filter((cliente) => cliente.segmento === valor).length })),
            ],
        }));
    }

    function pintarTabla() {
        const lista = buscados()
            .filter((cliente) => estado.filtro === 'todos' || cliente.segmento === estado.filtro)
            .sort(COMPARADORES[estado.orden]);
        const pagina = paginar(lista, estado.pagina, POR_PAGINA);
        estado.pagina = pagina.pagina;

        if (!lista.length) {
            cajaTabla.innerHTML = '<div class="pk-vacio"><strong>No hay clientes que coincidan</strong>Cambia el segmento o la búsqueda.</div>';
            cajaPie.innerHTML = '';
            return;
        }

        cajaTabla.innerHTML = `
            <table class="pk-tabla">
                <thead>
                    <tr><th>Cliente</th><th>Ubicación</th><th class="is-num">Pedidos</th><th class="is-num">Gastado</th><th>Último pedido</th><th>Segmento</th></tr>
                </thead>
                <tbody>${pagina.items.map(fila).join('')}</tbody>
            </table>`;
        pintarConFoco(cajaPie, pieTabla(pagina, 'clientes'));
    }

    function pintarLista() {
        pintarChips();
        pintarTabla();
    }

    function abrirDetalle(id) {
        const cliente = clientes.find((candidato) => candidato.id === id);
        if (!cliente) return;
        const pedidos = todosLosPedidos.filter((pedido) => pedido.cliente.id === cliente.id);

        abrirCajon({
            titulo: nombreCompleto(cliente),
            subtitulo: cliente.correo,
            contenido: detalle(cliente, pedidos),
            pie: `<button type="button" class="pn-btn pn-btn--secundario" data-cajon-cerrar>Cerrar</button>
                  ${pedidos.length ? `<a class="pn-btn pn-btn--primario" href="#/pedidos?buscar=${encodeURIComponent(cliente.correo)}">Ver sus pedidos</a>` : ''}`,
        });
    }

    raiz.addEventListener('input', (evento) => {
        if (!evento.target.matches('[data-buscar]')) return;
        estado.busqueda = evento.target.value;
        estado.pagina = 1;
        pintarLista();
    });

    raiz.addEventListener('change', (evento) => {
        if (!evento.target.matches('[data-orden]')) return;
        estado.orden = evento.target.value;
        estado.pagina = 1;
        pintarTabla();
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

        const filaCliente = evento.target.closest('tr[data-id]');
        if (filaCliente) abrirDetalle(Number(filaCliente.dataset.id));
    });

    pintarTopbar();
    pintarKpis();
    pintarLista();
}
