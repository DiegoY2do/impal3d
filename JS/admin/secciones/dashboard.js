import { DIAS_POR_VENCER, cuponesPorVencer, leerCupones } from '../../api/cupones.js';
import { leerClientes, leerInventario, leerPedidos, leerResenas } from '../../api/admin-demo.js';
import { formatoFechaLarga, formatoMesDia, haceCuanto } from '../../core/fechas.js';
import { moneda } from '../../core/util.js';
import { montarTopbar } from '../components/topbar.js';
import { esc } from '../components/util.js';
import { avisoDemo, calcularDelta, graficaColumnas, kpi, pillPedido, pintarConFoco, ranking, segmentos } from './kit.js';
import { PERIODOS, conStockBajo, contarPorEstado, delPeriodo, rango, resumen, tendencias, textoRango, topProductos, ventasPorDia } from './metricas.js';

const plural = (cantidad, singular, pluralTexto) => (cantidad === 1 ? singular : pluralTexto);

function pendientes({ pedidos, resenas, inventario, cupones }) {
    const conteo = contarPorEstado(pedidos);
    const porReponer = inventario.filter(conStockBajo);
    const agotados = porReponer.filter((item) => item.stock <= 0).length;
    const porModerar = resenas.filter((resena) => resena.estado === 'pendiente').length;
    const porVencer = cuponesPorVencer(cupones).length;

    return [
        { cantidad: conteo.pagado ?? 0, titulo: 'Pedidos pagados', detalle: 'Listos para entrar a producción', ir: '#/pedidos?estado=pagado' },
        { cantidad: conteo.en_produccion ?? 0, titulo: 'En producción', detalle: 'Pendientes de enviar', ir: '#/pedidos?estado=en_produccion' },
        { cantidad: conteo.pendiente_pago ?? 0, titulo: 'Esperando el pago', detalle: 'El cliente aún no paga', ir: '#/pedidos?estado=pendiente_pago' },
        {
            cantidad: porReponer.length,
            titulo: plural(porReponer.length, 'Producto por reponer', 'Productos por reponer'),
            detalle: agotados ? `${agotados} ${plural(agotados, 'agotado', 'agotados')}` : 'Con stock bajo',
            ir: '#/inventario?filtro=reponer',
        },
        { cantidad: porModerar, titulo: plural(porModerar, 'Reseña por moderar', 'Reseñas por moderar'), detalle: 'Nadie las ve hasta que las publiques', ir: '#/resenas?estado=pendiente' },
        { cantidad: porVencer, titulo: plural(porVencer, 'Cupón por vencer', 'Cupones por vencer'), detalle: `En los próximos ${DIAS_POR_VENCER} días`, ir: '#/cupones' },
    ].filter((item) => item.cantidad > 0);
}

function listaAtender(items) {
    if (!items.length) return '<p class="pn-hint">Todo al día: no hay nada pendiente.</p>';
    return `
        <ul class="pk-atender">
            ${items.map((item) => `
            <li>
                <a href="${item.ir}">
                    <span>${esc(item.titulo)}<small>${esc(item.detalle)}</small></span>
                    <strong>${item.cantidad}</strong>
                </a>
            </li>`).join('')}
        </ul>`;
}

function filaReciente(pedido) {
    return `
        <tr class="is-clic" data-numero="${esc(pedido.numero)}">
            <td>
                <div class="pk-celda-doble">
                    <a href="#/pedidos?ver=${esc(pedido.numero)}" class="pk-mono">${esc(pedido.numero)}</a>
                    <small>${esc(haceCuanto(pedido.fecha))}</small>
                </div>
            </td>
            <td>${esc(pedido.cliente.nombre)}</td>
            <td class="is-num"><strong>${esc(moneda(pedido.total))}</strong></td>
            <td>${pillPedido(pedido.estado)}</td>
        </tr>`;
}

export async function montar(contenedor, vigente) {
    const [pedidos, clientes, inventario, resenas, cupones] = await Promise.all([
        leerPedidos(),
        leerClientes(),
        leerInventario(),
        leerResenas(),
        leerCupones(),
    ]);
    if (!vigente()) return;

    const estado = { dias: 30 };
    const opciones = PERIODOS.map((dias) => ({ valor: dias, texto: `${dias} días` }));

    montarTopbar({ titulo: 'Dashboard', subtitulo: 'Cómo va tu tienda' });

    contenedor.innerHTML = `
        <div class="pk-pila">
            ${avisoDemo('Los pedidos, clientes y reseñas son ficticios. Con el back conectado aquí verás los datos reales de tu base de datos.')}
            <div class="pk-barra pk-barra--suelta">
                <span class="pn-etiqueta">Periodo</span>
                <div data-periodos></div>
                <span class="pk-subtitulo" data-rango></span>
            </div>
            <div class="pk-kpis" data-kpis></div>
            <div class="pk-columnas">
                <section class="pn-card" data-grafica></section>
                <section class="pn-card">
                    <div class="pn-card__cab"><h2>Para atender</h2></div>
                    <div data-atender></div>
                </section>
            </div>
            <div class="pk-columnas">
                <section class="pn-card pk-card-tabla">
                    <div class="pk-cab-tabla">
                        <h2>Pedidos recientes</h2>
                        <a class="pk-btn-texto" href="#/pedidos">Ver todos</a>
                    </div>
                    <div class="pk-tabla-wrap" data-recientes tabindex="0" role="region" aria-label="Pedidos recientes"></div>
                </section>
                <section class="pn-card">
                    <div class="pn-card__cab"><h2>Más vendidos</h2><span class="pk-subtitulo" data-subtitulo-top></span></div>
                    <div data-top></div>
                </section>
            </div>
        </div>`;

    const raiz = contenedor.firstElementChild;
    const cajaPeriodos = contenedor.querySelector('[data-periodos]');
    const cajaRango = contenedor.querySelector('[data-rango]');
    const cajaKpis = contenedor.querySelector('[data-kpis]');
    const cajaTop = contenedor.querySelector('[data-top]');
    const subtituloTop = contenedor.querySelector('[data-subtitulo-top]');

    contenedor.querySelector('[data-atender]').innerHTML = listaAtender(pendientes({ pedidos, resenas, inventario, cupones }));
    contenedor.querySelector('[data-recientes]').innerHTML = `
        <table class="pk-tabla">
            <thead><tr><th>Pedido</th><th>Cliente</th><th class="is-num">Total</th><th>Estado</th></tr></thead>
            <tbody>${pedidos.slice(0, 6).map(filaReciente).join('')}</tbody>
        </table>`;

    const datosGrafica = (periodo) => ventasPorDia(pedidos, periodo).map((dia) => ({
        etiqueta: formatoMesDia(dia.fecha),
        completa: formatoFechaLarga(dia.fecha),
        valor: dia.valor,
        extra: `${dia.pedidos} ${plural(dia.pedidos, 'pedido', 'pedidos')}`,
    }));

    const subtituloGrafica = (actual) => `${moneda(Math.round(actual.ventas))} en ${actual.pagados} ${plural(actual.pagados, 'pedido pagado', 'pedidos pagados')}`;

    const periodoInicial = rango(estado.dias);
    const actualInicial = resumen(pedidos, clientes, periodoInicial.inicio, periodoInicial.fin);
    const grafica = graficaColumnas(contenedor.querySelector('[data-grafica]'), {
        titulo: 'Ventas por día',
        subtitulo: subtituloGrafica(actualInicial),
        datos: datosGrafica(periodoInicial),
        encabezados: ['Día', 'Ventas', 'Pedidos'],
    });

    function pintar() {
        const periodo = rango(estado.dias);
        const actual = resumen(pedidos, clientes, periodo.inicio, periodo.fin);
        const previo = resumen(pedidos, clientes, periodo.previoInicio, periodo.previoFin);
        const serie = tendencias(pedidos, clientes, periodo);
        const comparado = `vs. los ${estado.dias} días anteriores`;

        pintarConFoco(cajaPeriodos, segmentos({ opciones, activo: estado.dias, etiqueta: 'Periodo del resumen', nombre: 'dias' }));
        cajaRango.textContent = textoRango(periodo);

        cajaKpis.innerHTML = [
            kpi({ etiqueta: 'Ventas', valor: moneda(Math.round(actual.ventas)), delta: calcularDelta(actual.ventas, previo.ventas), pie: comparado, tendencia: serie.ventas }),
            kpi({ etiqueta: 'Pedidos', valor: actual.pedidos.toLocaleString('es-MX'), delta: calcularDelta(actual.pedidos, previo.pedidos), pie: comparado, tendencia: serie.pedidos }),
            kpi({ etiqueta: 'Ticket promedio', valor: moneda(Math.round(actual.ticket)), delta: calcularDelta(actual.ticket, previo.ticket), pie: comparado, tendencia: serie.ticket }),
            kpi({ etiqueta: 'Clientes nuevos', valor: actual.clientesNuevos.toLocaleString('es-MX'), delta: calcularDelta(actual.clientesNuevos, previo.clientesNuevos), pie: comparado, tendencia: serie.clientesNuevos }),
        ].join('');

        grafica.actualizar({ datos: datosGrafica(periodo), subtitulo: subtituloGrafica(actual) });

        const mejores = topProductos(delPeriodo(pedidos, periodo.inicio, periodo.fin), 5);
        subtituloTop.textContent = `Últimos ${estado.dias} días`;
        cajaTop.innerHTML = ranking(
            mejores.map((producto) => ({ nombre: producto.nombre, valor: producto.unidades, nota: moneda(Math.round(producto.ingresos)) })),
            { formato: (valor) => `${valor} ${plural(valor, 'pieza', 'piezas')}` },
        );
    }

    raiz.addEventListener('click', (evento) => {
        const boton = evento.target.closest('[data-dias]');
        if (boton) {
            estado.dias = Number(boton.dataset.dias);
            pintar();
            return;
        }

        if (evento.target.closest('a')) return;
        const filaPedido = evento.target.closest('tr[data-numero]');
        if (filaPedido) location.hash = `#/pedidos?ver=${filaPedido.dataset.numero}`;
    });

    pintar();
}
