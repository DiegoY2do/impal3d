import { leerClientes, leerPedidos } from '../../api/admin-demo.js';
import { fechaIso, formatoFechaLarga, formatoMesDia } from '../../core/fechas.js';
import { moneda } from '../../core/util.js';
import { icono } from '../components/iconos.js';
import { montarTopbar } from '../components/topbar.js';
import { toast } from '../components/toast.js';
import { esc } from '../components/util.js';
import { avisoDemo, calcularDelta, descargarCsv, graficaColumnas, kpi, METODOS_PAGO_UI, pintarConFoco, ranking, segmentos } from './kit.js';
import { PERIODOS, delPeriodo, porCupon, porMetodo, porRegion, rango, resumen, textoRango, topProductos, ventasPorDia } from './metricas.js';

const plural = (cantidad, singular, pluralTexto) => (cantidad === 1 ? singular : pluralTexto);
const entero = (valor) => moneda(Math.round(valor));
const centavos = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 2, maximumFractionDigits: 2 });

function tablaCupones(cupones) {
    if (!cupones.length) return '<p class="pn-hint">Nadie usó un cupón en este periodo.</p>';
    return `
        <div class="pk-tabla-wrap" tabindex="0" role="region" aria-label="Cupones usados en el periodo">
            <table class="pk-tabla">
                <thead><tr><th>Cupón</th><th class="is-num">Pedidos</th><th class="is-num">Descuento</th></tr></thead>
                <tbody>
                    ${cupones.map((cupon) => `
                    <tr>
                        <td><span class="pk-mono">${esc(cupon.clave)}</span></td>
                        <td class="is-num">${cupon.pedidos}</td>
                        <td class="is-num">${esc(centavos.format(cupon.descuento))}</td>
                    </tr>`).join('')}
                </tbody>
            </table>
        </div>`;
}

export async function montar(contenedor, vigente) {
    const [pedidos, clientes] = await Promise.all([leerPedidos(), leerClientes()]);
    if (!vigente()) return;

    const estado = { dias: 30 };
    const opciones = PERIODOS.map((dias) => ({ valor: dias, texto: `${dias} días` }));

    contenedor.innerHTML = `
        <div class="pk-pila">
            ${avisoDemo('Estos reportes salen de pedidos ficticios. Con el back conectado se calcularán con los pedidos reales.')}
            <div class="pk-barra pk-barra--suelta">
                <span class="pn-etiqueta">Periodo</span>
                <div data-periodos></div>
                <span class="pk-subtitulo" data-rango></span>
            </div>
            <div class="pk-kpis" data-kpis></div>
            <section class="pn-card" data-grafica></section>
            <div class="pk-columnas pk-columnas--iguales">
                <section class="pn-card">
                    <div class="pn-card__cab"><h2>Productos más vendidos</h2><span class="pk-subtitulo">Por piezas</span></div>
                    <div data-productos></div>
                </section>
                <section class="pn-card">
                    <div class="pn-card__cab"><h2>Ventas por ubicación</h2><span class="pk-subtitulo">Estado de la dirección de entrega</span></div>
                    <div data-regiones></div>
                </section>
            </div>
            <div class="pk-columnas pk-columnas--iguales">
                <section class="pn-card">
                    <div class="pn-card__cab"><h2>Método de pago</h2><span class="pk-subtitulo">Pedidos pagados</span></div>
                    <div data-metodos></div>
                </section>
                <section class="pn-card">
                    <div class="pn-card__cab"><h2>Cupones usados</h2><span class="pk-subtitulo">En el periodo</span></div>
                    <div data-cupones></div>
                </section>
            </div>
        </div>`;

    const raiz = contenedor.firstElementChild;
    const cajaPeriodos = contenedor.querySelector('[data-periodos]');
    const cajaRango = contenedor.querySelector('[data-rango]');
    const cajaKpis = contenedor.querySelector('[data-kpis]');
    const cajaProductos = contenedor.querySelector('[data-productos]');
    const cajaRegiones = contenedor.querySelector('[data-regiones]');
    const cajaMetodos = contenedor.querySelector('[data-metodos]');
    const cajaCupones = contenedor.querySelector('[data-cupones]');

    const datosGrafica = (periodo) => ventasPorDia(pedidos, periodo).map((dia) => ({
        etiqueta: formatoMesDia(dia.fecha),
        completa: formatoFechaLarga(dia.fecha),
        valor: dia.valor,
        extra: `${dia.pedidos} ${plural(dia.pedidos, 'pedido', 'pedidos')}`,
    }));

    const subtituloGrafica = (actual) => `${entero(actual.ventas)} en ${actual.pagados} ${plural(actual.pagados, 'pedido pagado', 'pedidos pagados')}`;

    const periodoInicial = rango(estado.dias);
    const grafica = graficaColumnas(contenedor.querySelector('[data-grafica]'), {
        titulo: 'Ventas por día',
        subtitulo: subtituloGrafica(resumen(pedidos, clientes, periodoInicial.inicio, periodoInicial.fin)),
        datos: datosGrafica(periodoInicial),
        encabezados: ['Día', 'Ventas', 'Pedidos'],
    });

    function exportar() {
        const periodo = rango(estado.dias);
        const dias = ventasPorDia(pedidos, periodo);
        descargarCsv(
            `ventas-por-dia-${estado.dias}-dias-${fechaIso()}.csv`,
            ['Fecha', 'Pedidos pagados', 'Ventas'],
            dias.map((dia) => [dia.fecha, dia.pedidos, dia.valor]),
        );
        toast(`Reporte de ${estado.dias} días exportado.`);
    }

    function pintarTopbar() {
        montarTopbar({
            titulo: 'Reportes',
            subtitulo: 'Qué se vende, a quién y cómo pagan',
            acciones: [{ texto: `${icono('descargar', 16)} Exportar CSV`, tipo: 'secundario' }],
        });
        document.querySelector('#panel-topbar .pn-topbar__acciones button')?.addEventListener('click', exportar);
    }

    function pintar() {
        const periodo = rango(estado.dias);
        const actual = resumen(pedidos, clientes, periodo.inicio, periodo.fin);
        const previo = resumen(pedidos, clientes, periodo.previoInicio, periodo.previoFin);
        const delPeriodoActual = delPeriodo(pedidos, periodo.inicio, periodo.fin);
        const comparado = `vs. los ${estado.dias} días anteriores`;

        pintarConFoco(cajaPeriodos, segmentos({ opciones, activo: estado.dias, etiqueta: 'Periodo del reporte', nombre: 'dias' }));
        cajaRango.textContent = textoRango(periodo);

        cajaKpis.innerHTML = [
            kpi({ etiqueta: 'Ventas', valor: entero(actual.ventas), delta: calcularDelta(actual.ventas, previo.ventas), pie: comparado }),
            kpi({ etiqueta: 'Pedidos pagados', valor: actual.pagados.toLocaleString('es-MX'), delta: calcularDelta(actual.pagados, previo.pagados), pie: comparado }),
            kpi({ etiqueta: 'Ticket promedio', valor: entero(actual.ticket), delta: calcularDelta(actual.ticket, previo.ticket), pie: comparado }),
            kpi({ etiqueta: 'Descuentos dados', valor: entero(actual.descuentos), delta: calcularDelta(actual.descuentos, previo.descuentos), pie: comparado, neutro: true }),
        ].join('');

        grafica.actualizar({ datos: datosGrafica(periodo), subtitulo: subtituloGrafica(actual) });

        cajaProductos.innerHTML = ranking(
            topProductos(delPeriodoActual, 8).map((producto) => ({ nombre: producto.nombre, valor: producto.unidades, nota: entero(producto.ingresos) })),
            { formato: (valor) => `${valor} ${plural(valor, 'pieza', 'piezas')}` },
        );

        cajaRegiones.innerHTML = ranking(
            porRegion(delPeriodoActual).slice(0, 8).map((region) => ({ nombre: region.clave, valor: region.ventas, nota: `${region.pedidos} ${plural(region.pedidos, 'pedido', 'pedidos')}` })),
            { formato: entero },
        );

        cajaMetodos.innerHTML = ranking(
            porMetodo(delPeriodoActual).map((metodo) => ({ nombre: METODOS_PAGO_UI[metodo.clave] ?? metodo.clave, valor: metodo.ventas, nota: `${metodo.pedidos} ${plural(metodo.pedidos, 'pedido', 'pedidos')}` })),
            { formato: entero },
        );

        cajaCupones.innerHTML = tablaCupones(porCupon(delPeriodoActual));
    }

    raiz.addEventListener('click', (evento) => {
        const boton = evento.target.closest('[data-dias]');
        if (!boton) return;
        estado.dias = Number(boton.dataset.dias);
        pintar();
    });

    pintarTopbar();
    pintar();
}
