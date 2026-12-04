import { ESTADOS_VENTA } from '../../api/admin-demo.js';
import { aFecha, fechaIso, formatoMesDia, sumarDias } from '../../core/fechas.js';

export const PERIODOS = [7, 30, 90];

const centavos = (valor) => Math.round(valor * 100) / 100;
const inicioDelDia = (fecha) => new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());

export function rango(dias, ahora = new Date()) {
    const hoy = inicioDelDia(ahora);
    const inicio = sumarDias(1 - dias, hoy).getTime();
    return {
        dias,
        inicio,
        fin: sumarDias(1, hoy).getTime(),
        previoInicio: sumarDias(1 - dias * 2, hoy).getTime(),
        previoFin: inicio,
    };
}

export const textoRango = (periodo) => `Del ${formatoMesDia(new Date(periodo.inicio))} al ${formatoMesDia(new Date(periodo.fin - 1))}`;

const enRango = (valor, desde, hasta) => {
    const momento = aFecha(valor).getTime();
    return momento >= desde && momento < hasta;
};

export const esVenta = (pedido) => ESTADOS_VENTA.includes(pedido.estado);

export const delPeriodo = (pedidos, desde, hasta) => pedidos.filter((pedido) => enRango(pedido.fecha, desde, hasta));

export function resumen(pedidos, clientes, desde, hasta) {
    const incluidos = delPeriodo(pedidos, desde, hasta);
    const pagados = incluidos.filter(esVenta);
    const ventas = centavos(pagados.reduce((suma, pedido) => suma + pedido.total, 0));

    return {
        ventas,
        pedidos: incluidos.filter((pedido) => pedido.estado !== 'cancelado').length,
        pagados: pagados.length,
        ticket: pagados.length ? centavos(ventas / pagados.length) : 0,
        descuentos: centavos(pagados.reduce((suma, pedido) => suma + pedido.descuento, 0)),
        clientesNuevos: clientes.filter((cliente) => enRango(cliente.registro, desde, hasta)).length,
    };
}

function acumular(items, periodo, puntos, fechaDe, valorDe) {
    const serie = new Array(puntos).fill(0);
    const largo = periodo.fin - periodo.inicio;

    items.forEach((item) => {
        const momento = aFecha(fechaDe(item)).getTime();
        if (momento < periodo.inicio || momento >= periodo.fin) return;
        const posicion = Math.min(puntos - 1, Math.floor(((momento - periodo.inicio) / largo) * puntos));
        serie[posicion] += valorDe(item);
    });

    return serie;
}

function completarHuecos(valores) {
    const primero = valores.find((valor) => valor !== null);
    if (primero === undefined) return valores.map(() => 0);

    let previo = primero;
    return valores.map((valor) => {
        if (valor !== null) previo = valor;
        return previo;
    });
}

export function tendencias(pedidos, clientes, periodo, puntos = 12) {
    const pagados = pedidos.filter(esVenta);
    const sinCancelar = pedidos.filter((pedido) => pedido.estado !== 'cancelado');
    const fechaPedido = (pedido) => pedido.fecha;
    const montos = acumular(pagados, periodo, puntos, fechaPedido, (pedido) => pedido.total);
    const cantidades = acumular(pagados, periodo, puntos, fechaPedido, () => 1);

    return {
        ventas: montos,
        pedidos: acumular(sinCancelar, periodo, puntos, fechaPedido, () => 1),
        ticket: completarHuecos(montos.map((monto, indice) => (cantidades[indice] ? monto / cantidades[indice] : null))),
        clientesNuevos: acumular(clientes, periodo, puntos, (cliente) => cliente.registro, () => 1),
    };
}

export function ventasPorDia(pedidos, periodo) {
    const inicio = new Date(periodo.inicio);
    const dias = Array.from({ length: periodo.dias }, (_, indice) => ({ fecha: fechaIso(sumarDias(indice, inicio)), valor: 0, pedidos: 0 }));
    const posiciones = new Map(dias.map((dia, indice) => [dia.fecha, indice]));

    pedidos.filter(esVenta).forEach((pedido) => {
        const posicion = posiciones.get(fechaIso(aFecha(pedido.fecha)));
        if (posicion === undefined) return;
        dias[posicion].valor += pedido.total;
        dias[posicion].pedidos += 1;
    });

    return dias.map((dia) => ({ ...dia, valor: centavos(dia.valor) }));
}

export function topProductos(pedidos, limite = 5) {
    const productos = new Map();

    pedidos.filter(esVenta).forEach((pedido) => pedido.articulos.forEach((linea) => {
        const actual = productos.get(linea.id) ?? { id: linea.id, nombre: linea.nombre, unidades: 0, ingresos: 0 };
        actual.unidades += linea.cantidad;
        actual.ingresos += linea.subtotal;
        productos.set(linea.id, actual);
    }));

    return [...productos.values()]
        .sort((a, b) => b.unidades - a.unidades || b.ingresos - a.ingresos)
        .slice(0, limite)
        .map((producto) => ({ ...producto, ingresos: centavos(producto.ingresos) }));
}

function agruparVentas(pedidos, claveDe) {
    const grupos = new Map();

    pedidos.filter(esVenta).forEach((pedido) => {
        const clave = claveDe(pedido);
        if (!clave) return;
        const actual = grupos.get(clave) ?? { clave, pedidos: 0, ventas: 0, descuento: 0 };
        actual.pedidos += 1;
        actual.ventas += pedido.total;
        actual.descuento += pedido.descuento;
        grupos.set(clave, actual);
    });

    return [...grupos.values()]
        .map((grupo) => ({ ...grupo, ventas: centavos(grupo.ventas), descuento: centavos(grupo.descuento) }))
        .sort((a, b) => b.ventas - a.ventas);
}

export const porMetodo = (pedidos) => agruparVentas(pedidos, (pedido) => pedido.pago.metodo);
export const porRegion = (pedidos) => agruparVentas(pedidos, (pedido) => pedido.direccion.estado);
export const porCupon = (pedidos) => agruparVentas(pedidos, (pedido) => pedido.codigo);

export function contarPorEstado(pedidos) {
    const conteo = {};
    pedidos.forEach((pedido) => { conteo[pedido.estado] = (conteo[pedido.estado] ?? 0) + 1; });
    return conteo;
}

export const conStockBajo = (item) => item.stock <= item.minimo;
export const estadoStock = (item) => (item.stock <= 0 ? 'agotado' : item.stock <= item.minimo ? 'bajo' : 'disponible');
