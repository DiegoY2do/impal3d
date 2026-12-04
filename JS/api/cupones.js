import { ErrorApi, esLocal, solicitar } from './cliente.js';
import { CUPONES_DEMO, DEMO_ACTIVA } from './demo.js';
import { fechaIso, sumarDias } from '../core/fechas.js';
import { moneda } from '../core/util.js';

const CLAVE_ALMACEN = 'impal3d-cupones';
const FORMATO_CODIGO = /^[A-Z0-9_-]{3,20}$/;
const FORMATO_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const MAX_DESCRIPCION = 120;
const MAX_MONTO = 100000;
const MAX_MINIMO = 1000000;

export const MENSAJES_CUPON = {
    invalido: 'Este código no es válido o ya expiró.',
    pendiente: 'Este código todavía no está vigente.',
    vencido: 'Este código ya expiró.',
    agotado: 'Este código ya alcanzó su límite de usos.',
};

const MENSAJES_HTTP = {
    401: 'Tu sesión terminó. Inicia sesión de nuevo.',
    403: 'No tienes permiso para hacer esto.',
    404: 'Ese cupón no existe.',
};

const BASE = [
    { code: 'BIENVENIDO10', description: 'Descuento de bienvenida', type: 'percent', value: 10, minSubtotal: 0, maxUses: null, uses: 0, startsAt: null, expiresAt: null, active: true },
];

const semilla = () => structuredClone(DEMO_ACTIVA ? CUPONES_DEMO : BASE);

const normalizarCodigo = (codigo) => String(codigo ?? '').trim().toUpperCase();

const vacio = (valor) => valor === undefined || valor === null || valor === '';

function numeroOpcional(valor) {
    if (vacio(valor)) return null;
    const numero = typeof valor === 'string' ? Number(valor.replace(',', '.')) : valor;
    return typeof numero === 'number' && Number.isFinite(numero) ? numero : NaN;
}

const fechaValida = (texto) => {
    if (!FORMATO_FECHA.test(texto)) return false;
    const [anio, mes, dia] = texto.split('-').map(Number);
    const fecha = new Date(anio, mes - 1, dia);
    return fecha.getFullYear() === anio && fecha.getMonth() === mes - 1 && fecha.getDate() === dia;
};

export function validarCupon(entrada, { usos = 0 } = {}) {
    const errores = {};
    const code = normalizarCodigo(entrada?.code);
    const description = String(entrada?.description ?? '').trim();
    const type = entrada?.type;
    const value = numeroOpcional(entrada?.value);
    const minSubtotal = numeroOpcional(entrada?.minSubtotal) ?? 0;
    const maxUses = numeroOpcional(entrada?.maxUses);
    const startsAt = vacio(entrada?.startsAt) ? null : String(entrada.startsAt);
    const expiresAt = vacio(entrada?.expiresAt) ? null : String(entrada.expiresAt);

    if (!FORMATO_CODIGO.test(code)) errores.code = 'Usa de 3 a 20 caracteres: letras, números, guion o guion bajo.';
    if (description.length > MAX_DESCRIPCION) errores.description = `Máximo ${MAX_DESCRIPCION} caracteres.`;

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

    if (typeof entrada?.active !== 'undefined' && typeof entrada.active !== 'boolean') errores.active = 'Debe ser verdadero o falso.';

    if (Object.keys(errores).length) return { errores, valor: null };

    return {
        errores: null,
        valor: {
            code,
            description,
            type,
            value: type === 'fixed' ? Math.round(value * 100) / 100 : value,
            minSubtotal,
            maxUses,
            startsAt,
            expiresAt,
            active: entrada?.active !== false,
        },
    };
}

export function estadoCupon(cupon, hoy = fechaIso()) {
    if (!cupon.active) return 'pausado';
    if (cupon.startsAt && hoy < cupon.startsAt) return 'programado';
    if (cupon.expiresAt && hoy > cupon.expiresAt) return 'vencido';
    if (cupon.maxUses !== null && cupon.uses >= cupon.maxUses) return 'agotado';
    return 'activo';
}

export const DIAS_POR_VENCER = 30;

export function cuponesPorVencer(cupones, dias = DIAS_POR_VENCER, ahora = new Date()) {
    const hoy = fechaIso(ahora);
    const limite = fechaIso(sumarDias(dias, ahora));
    return cupones.filter((cupon) => estadoCupon(cupon, hoy) === 'activo' && cupon.expiresAt && cupon.expiresAt >= hoy && cupon.expiresAt <= limite);
}

export function evaluarCupon(cupon, subtotal, hoy = fechaIso()) {
    if (!cupon || !cupon.active) return { ok: false, mensaje: MENSAJES_CUPON.invalido };
    if (cupon.startsAt && hoy < cupon.startsAt) return { ok: false, mensaje: MENSAJES_CUPON.pendiente };
    if (cupon.expiresAt && hoy > cupon.expiresAt) return { ok: false, mensaje: MENSAJES_CUPON.vencido };
    if (cupon.maxUses !== null && cupon.uses >= cupon.maxUses) return { ok: false, mensaje: MENSAJES_CUPON.agotado };
    if (subtotal < cupon.minSubtotal) return { ok: false, mensaje: `Este código aplica en compras desde ${moneda(cupon.minSubtotal)}.` };

    const porcentaje = cupon.type === 'percent' ? cupon.value : 0;
    const montoFijo = cupon.type === 'fixed' ? cupon.value : 0;
    const descuento = porcentaje ? Math.round(subtotal * porcentaje) / 100 : Math.min(montoFijo, subtotal);

    return { ok: true, codigo: cupon.code, porcentaje, montoFijo, descuento };
}

function leerAlmacen() {
    try {
        const guardado = JSON.parse(localStorage.getItem(CLAVE_ALMACEN));
        if (Array.isArray(guardado)) return guardado;
    } catch {}
    return semilla();
}

function guardarAlmacen(lista) {
    try {
        localStorage.setItem(CLAVE_ALMACEN, JSON.stringify(lista));
    } catch {
        throw new ErrorApi(0, { mensaje: 'No pudimos guardar los cambios en este navegador.' });
    }
}

export const leerCuponesLocales = () => leerAlmacen();

export const buscarCuponLocal = (codigo) => {
    const clave = normalizarCodigo(codigo);
    return clave ? leerAlmacen().find((cupon) => cupon.code === clave) ?? null : null;
};

export function restablecerCuponesLocales() {
    try {
        localStorage.removeItem(CLAVE_ALMACEN);
    } catch {}
}

async function enviar(metodo, ruta, cuerpo) {
    try {
        return await solicitar(metodo, ruta, cuerpo);
    } catch (error) {
        if (!(error instanceof ErrorApi)) throw error;
        const mensaje = error.datos?.mensaje ?? MENSAJES_HTTP[error.estado] ?? error.message;
        throw new ErrorApi(error.estado, { ...error.datos, mensaje });
    }
}

const rechazar = (errores) => new ErrorApi(400, { mensaje: 'Revisa los datos del cupón.', errores });

export async function leerCupones() {
    if (!esLocal()) {
        const datos = await enviar('GET', '/cupones');
        return Array.isArray(datos) ? datos : datos?.cupones ?? [];
    }
    return leerAlmacen();
}

export async function crearCupon(entrada) {
    if (!esLocal()) return enviar('POST', '/cupones', entrada);

    const { errores, valor } = validarCupon(entrada);
    if (errores) throw rechazar(errores);

    const lista = leerAlmacen();
    if (lista.some((cupon) => cupon.code === valor.code)) throw rechazar({ code: 'Ya existe un cupón con ese código.' });

    const creado = { ...valor, uses: 0 };
    guardarAlmacen([creado, ...lista]);
    return creado;
}

export async function actualizarCupon(codigo, entrada) {
    if (!esLocal()) return enviar('PUT', `/cupones/${encodeURIComponent(codigo)}`, entrada);

    const lista = leerAlmacen();
    const indice = lista.findIndex((cupon) => cupon.code === normalizarCodigo(codigo));
    if (indice < 0) throw new ErrorApi(404, { mensaje: MENSAJES_HTTP[404] });

    const { errores, valor } = validarCupon({ ...entrada, code: lista[indice].code }, { usos: lista[indice].uses });
    if (errores) throw rechazar(errores);

    const guardado = { ...valor, uses: lista[indice].uses };
    guardarAlmacen(lista.map((cupon, posicion) => (posicion === indice ? guardado : cupon)));
    return guardado;
}

export async function eliminarCupon(codigo) {
    if (!esLocal()) return enviar('DELETE', `/cupones/${encodeURIComponent(codigo)}`);

    const lista = leerAlmacen();
    if (!lista.some((cupon) => cupon.code === normalizarCodigo(codigo))) throw new ErrorApi(404, { mensaje: MENSAJES_HTTP[404] });
    guardarAlmacen(lista.filter((cupon) => cupon.code !== normalizarCodigo(codigo)));
}

const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generarCodigo(prefijo = '') {
    const limpio = normalizarCodigo(prefijo).replace(/[^A-Z0-9]/g, '').slice(0, 8);
    const aleatorio = Array.from(crypto.getRandomValues(new Uint8Array(5)), (byte) => ALFABETO[byte % ALFABETO.length]).join('');
    return `${limpio}${aleatorio}`;
}