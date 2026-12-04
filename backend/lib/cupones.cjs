const FORMATO_CODIGO = /^[A-Z0-9_-]{3,20}$/;
const FORMATO_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const MAX_DESCRIPCION = 120;
const MAX_MONTO = 100000;
const MAX_MINIMO = 1000000;

const MENSAJES = {
    invalido: 'Este código no es válido o ya expiró.',
    pendiente: 'Este código todavía no está vigente.',
    vencido: 'Este código ya expiró.',
    agotado: 'Este código ya alcanzó su límite de usos.',
};

const sinDecimales = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 });
const conDecimales = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const moneda = (valor) => (Number.isInteger(valor) ? sinDecimales : conDecimales).format(valor);

const vacio = (valor) => valor === undefined || valor === null || valor === '';
const normalizarCodigo = (codigo) => String(codigo ?? '').trim().toUpperCase();

function numeroOpcional(valor) {
    if (vacio(valor)) return null;
    return typeof valor === 'number' && Number.isFinite(valor) ? valor : NaN;
}

function fechaValida(texto) {
    if (typeof texto !== 'string' || !FORMATO_FECHA.test(texto)) return false;
    const [anio, mes, dia] = texto.split('-').map(Number);
    const fecha = new Date(Date.UTC(anio, mes - 1, dia));
    return fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia;
}

function fechaHoy(ahora = new Date()) {
    return ahora.toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' });
}

function fechaRelativa(dias) {
    const base = new Date(`${fechaHoy()}T12:00:00Z`);
    base.setUTCDate(base.getUTCDate() + dias);
    return base.toISOString().slice(0, 10);
}

function validarCupon(entrada, { usos = 0 } = {}) {
    if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) {
        return { errores: { cuerpo: 'Cuerpo inválido.' }, valor: null };
    }

    const errores = {};
    const code = normalizarCodigo(entrada.code);
    const description = vacio(entrada.description) ? '' : entrada.description;
    const type = entrada.type;
    const value = numeroOpcional(entrada.value);
    const minSubtotal = numeroOpcional(entrada.minSubtotal) ?? 0;
    const maxUses = numeroOpcional(entrada.maxUses);
    const startsAt = vacio(entrada.startsAt) ? null : entrada.startsAt;
    const expiresAt = vacio(entrada.expiresAt) ? null : entrada.expiresAt;

    if (!FORMATO_CODIGO.test(code)) errores.code = 'Usa de 3 a 20 caracteres: letras, números, guion o guion bajo.';

    if (typeof description !== 'string' || description.trim().length > MAX_DESCRIPCION) {
        errores.description = `Máximo ${MAX_DESCRIPCION} caracteres.`;
    }

    if (type !== 'percent' && type !== 'fixed') {
        errores.type = 'Elige el tipo de descuento.';
    } else if (type === 'percent') {
        if (!Number.isInteger(value) || value < 1 || value > 100) errores.value = 'El porcentaje debe ser un entero entre 1 y 100.';
    } else if (!(value > 0)) {
        errores.value = 'El monto debe ser mayor a 0.';
    } else if (value > MAX_MONTO) {
        errores.value = `El monto no puede superar ${moneda(MAX_MONTO)}.`;
    }

    if (Number.isNaN(minSubtotal) || minSubtotal < 0 || minSubtotal > MAX_MINIMO) errores.minSubtotal = 'El mínimo de compra debe ser 0 o más.';

    if (maxUses !== null) {
        if (!Number.isInteger(maxUses) || maxUses < 1) errores.maxUses = 'El límite debe ser un entero de 1 o más.';
        else if (maxUses < usos) errores.maxUses = `Ya se usó ${usos} ${usos === 1 ? 'vez' : 'veces'}: el límite no puede ser menor.`;
    }

    if (startsAt !== null && !fechaValida(startsAt)) errores.startsAt = 'La fecha de inicio no es válida.';
    if (expiresAt !== null && !fechaValida(expiresAt)) errores.expiresAt = 'La fecha final no es válida.';
    if (!errores.startsAt && !errores.expiresAt && startsAt && expiresAt && expiresAt < startsAt) {
        errores.expiresAt = 'La fecha final no puede ser anterior a la inicial.';
    }

    if (!vacio(entrada.active) && typeof entrada.active !== 'boolean') errores.active = 'Debe ser verdadero o falso.';

    if (Object.keys(errores).length) return { errores, valor: null };

    return {
        errores: null,
        valor: {
            code,
            description: description.trim(),
            type,
            value: type === 'fixed' ? Math.round(value * 100) / 100 : value,
            minSubtotal,
            maxUses,
            startsAt,
            expiresAt,
            active: entrada.active !== false,
        },
    };
}

function evaluarCupon(cupon, subtotal, hoy = fechaHoy()) {
    if (!cupon || !cupon.active) return { ok: false, mensaje: MENSAJES.invalido };
    if (cupon.startsAt && hoy < cupon.startsAt) return { ok: false, mensaje: MENSAJES.pendiente };
    if (cupon.expiresAt && hoy > cupon.expiresAt) return { ok: false, mensaje: MENSAJES.vencido };
    if (cupon.maxUses !== null && cupon.uses >= cupon.maxUses) return { ok: false, mensaje: MENSAJES.agotado };
    if (subtotal < cupon.minSubtotal) return { ok: false, mensaje: `Este código aplica en compras desde ${moneda(cupon.minSubtotal)}.` };

    const porcentaje = cupon.type === 'percent' ? cupon.value : 0;
    const montoFijo = cupon.type === 'fixed' ? cupon.value : 0;
    const descuento = porcentaje ? Math.round(subtotal * porcentaje) / 100 : Math.min(montoFijo, subtotal);

    return { ok: true, codigo: cupon.code, porcentaje, montoFijo, descuento };
}

function cuponesSemilla() {
    return [
        { code: 'BIENVENIDO10', description: 'Descuento de bienvenida', type: 'percent', value: 10, minSubtotal: 0, maxUses: null, uses: 148, startsAt: null, expiresAt: null, active: true },
        { code: 'NAVIDAD15', description: 'Campaña navideña', type: 'percent', value: 15, minSubtotal: 0, maxUses: null, uses: 64, startsAt: null, expiresAt: null, active: true },
        { code: 'AMIGOS50', description: 'Referidos de amigos', type: 'fixed', value: 50, minSubtotal: 250, maxUses: null, uses: 31, startsAt: null, expiresAt: null, active: true },
        { code: 'SORPRESA100', description: 'Lanzamiento de año nuevo', type: 'fixed', value: 100, minSubtotal: 600, maxUses: 80, uses: 0, startsAt: fechaRelativa(14), expiresAt: fechaRelativa(45), active: true },
        { code: 'TALLER10', description: 'Clientes de talleres', type: 'percent', value: 10, minSubtotal: 0, maxUses: null, uses: 12, startsAt: null, expiresAt: null, active: false },
        { code: 'VERANO20', description: 'Venta de verano', type: 'percent', value: 20, minSubtotal: 0, maxUses: 100, uses: 87, startsAt: fechaRelativa(-150), expiresAt: fechaRelativa(-60), active: true },
        { code: 'PRUEBA25', description: 'Cupón de prueba con límite alcanzado', type: 'percent', value: 25, minSubtotal: 0, maxUses: 50, uses: 50, startsAt: null, expiresAt: null, active: true },
    ];
}

module.exports = { validarCupon, evaluarCupon, cuponesSemilla, normalizarCodigo, fechaHoy, MENSAJES };