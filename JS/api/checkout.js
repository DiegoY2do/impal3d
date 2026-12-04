import { obtenerLineas } from '../core/carrito-store.js';
import { ErrorApi, esLocal, solicitar } from './cliente.js';
import { buscarCuponLocal, evaluarCupon } from './cupones.js';
import { cargarTienda } from './tienda.js';

const ENVIO_ESTANDAR = 99;
const ENVIO_EXPRESS = 189;
const TIEMPO_PEDIDO_MS = 30000;

const METODOS_PAGO = [
    { id: 'card', nombre: 'Tarjeta bancaria', detalle: 'Crédito o débito' },
    { id: 'transfer', nombre: 'Transferencia SPEI', detalle: 'Transferencia bancaria' },
    { id: 'oxxo', nombre: 'Pago en OXXO', detalle: 'Pago en efectivo' },
];

function digitos(cantidad) {
    return Array.from({ length: cantidad }, () => Math.floor(Math.random() * 10)).join('');
}

function pagoSimulado(metodo) {
    const vence = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
        .toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });

    if (metodo === 'oxxo') {
        return { metodo, redirectUrl: null, referencia: digitos(14), clabe: null, vence };
    }

    if (metodo === 'transfer') {
        return { metodo, redirectUrl: null, referencia: digitos(7), clabe: `000${digitos(15)}`, vence };
    }

    return { metodo, redirectUrl: null, referencia: null, clabe: null, vence: null };
}

async function cotizarLocal({ codigo, envio }) {
    const lineas = await obtenerLineas();
    const subtotal = lineas.reduce((suma, linea) => suma + linea.subtotal, 0);
    const evaluacion = codigo ? evaluarCupon(buscarCuponLocal(codigo), subtotal) : null;
    const aplicado = evaluacion?.ok ? evaluacion : null;
    const descuento = aplicado?.descuento ?? 0;
    const gratisDesde = Number((await cargarTienda())?.freeShippingFrom);
    const hayUmbral = Number.isFinite(gratisDesde) && gratisDesde > 0;
    const envioGratis = hayUmbral && subtotal >= gratisDesde;

    const opcionesEnvio = [
        { id: 'standard', nombre: 'Envío estándar', plazo: '3 a 5 días hábiles', costo: envioGratis ? 0 : ENVIO_ESTANDAR },
        { id: 'express', nombre: 'Envío express', plazo: '1 a 2 días hábiles', costo: ENVIO_EXPRESS },
    ];
    const elegido = opcionesEnvio.find((opcion) => opcion.id === envio) ?? opcionesEnvio[0];

    return {
        lineas: lineas.map((linea) => ({
            id: linea.id,
            nombre: linea.producto.name,
            detalle: [linea.producto.category, linea.producto.size].filter(Boolean).join(' · '),
            imagen: linea.producto.images?.[0] ?? '',
            cantidad: linea.cantidad,
            precioUnitario: linea.precioUnitario,
            subtotal: linea.subtotal,
        })),
        subtotal,
        codigo: aplicado?.codigo ?? null,
        codigoError: evaluacion && !evaluacion.ok ? evaluacion.mensaje : null,
        porcentaje: aplicado?.porcentaje ?? 0,
        montoFijo: aplicado?.montoFijo ?? 0,
        descuento,
        opcionesEnvio,
        envio: elegido,
        faltanteEnvioGratis: hayUmbral ? Math.max(0, gratisDesde - subtotal) : 0,
        metodosPago: METODOS_PAGO,
        total: subtotal - descuento + elegido.costo,
    };
}

export async function cotizar({ items, codigo, envio, codigoPostal }) {
    if (!esLocal()) {
        return solicitar('POST', '/checkout/cotizacion', { items, codigo: codigo || null, envio: envio || null, codigoPostal: codigoPostal || null });
    }
    return cotizarLocal({ codigo, envio });
}

export async function validarCodigo(codigo, items) {
    const cotizacion = await cotizar({ items, codigo });
    return cotizacion?.codigo
        ? {
            ok: true,
            codigo: cotizacion.codigo,
            porcentaje: Number(cotizacion.porcentaje) || 0,
            monto: Number(cotizacion.montoFijo) || 0,
        }
        : { ok: false, mensaje: cotizacion?.codigoError ?? 'Ese código no es válido.' };
}

export async function crearPedido(pedido, claveIdempotencia) {
    if (!esLocal()) {
        return solicitar('POST', '/pedidos', pedido, { 'Idempotency-Key': claveIdempotencia }, { tiempoMaxMs: TIEMPO_PEDIDO_MS });
    }

    const cotizacion = await cotizarLocal({ codigo: pedido.codigo, envio: pedido.envio });
    await new Promise((resolver) => setTimeout(resolver, 800));

    if (pedido.codigo && !cotizacion.codigo) {
        throw new ErrorApi(409, { mensaje: cotizacion.codigoError });
    }

    return {
        numero: `IMP-${Date.now().toString().slice(-6)}`,
        total: cotizacion.total,
        estado: 'pendiente_pago',
        pago: pagoSimulado(pedido.pago),
        correoEnviado: false,
        simulado: true,
    };
}