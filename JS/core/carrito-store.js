import { cargarProductos } from '../api/productos.js';

const CLAVE = 'impal3d-carrito';
const CLAVE_CODIGO = 'impal3d-codigo';

export const MAX_POR_PRODUCTO = 10;

export function precioFinal(producto, variante = null) {
    const base = variante?.price ?? producto.price;
    const descuento = Number(producto.discount) > 0 ? Number(producto.discount) : 0;
    return descuento ? Math.round(base * (100 - descuento) / 100) : base;
}

export function nombreVariante(variante) {
    return [variante?.color, variante?.size].filter(Boolean).join(' · ');
}

export function etiquetaVariante(variante) {
    return variante?.color ? 'Color' : 'Opción';
}

function normalizarVariante(variantId) {
    return variantId === null || variantId === undefined || variantId === '' ? null : Number(variantId);
}

function leer() {
    try {
        const guardado = JSON.parse(localStorage.getItem(CLAVE));
        if (!Array.isArray(guardado)) return [];
        return guardado
            .map((item) => ({
                id: Number(item.id),
                variantId: normalizarVariante(item.variantId),
                cantidad: Math.floor(Number(item.cantidad)),
            }))
            .filter((item) => Number.isFinite(item.id) && item.cantidad > 0)
            .map((item) => ({ ...item, cantidad: Math.min(item.cantidad, MAX_POR_PRODUCTO) }));
    } catch {
        return [];
    }
}

function guardar(items, detalle = {}) {
    try {
        localStorage.setItem(CLAVE, JSON.stringify(items));
    } catch {}
    document.dispatchEvent(new CustomEvent('carrito:cambio', { detail: detalle }));
}

export function obtenerItems() {
    return leer().map((item) => ({ ...item }));
}

export function contarUnidades() {
    return leer().reduce((suma, item) => suma + item.cantidad, 0);
}

export function cantidadDe(id, variantId = null) {
    id = Number(id);
    variantId = normalizarVariante(variantId);
    return leer().find((item) => item.id === id && item.variantId === variantId)?.cantidad ?? 0;
}

export function agregar(id, cantidad = 1, variantId = null) {
    id = Number(id);
    variantId = normalizarVariante(variantId);
    const items = leer();
    const existente = items.find((item) => item.id === id && item.variantId === variantId);
    if (existente) existente.cantidad = Math.min(existente.cantidad + cantidad, MAX_POR_PRODUCTO);
    else items.push({ id, variantId, cantidad: Math.min(cantidad, MAX_POR_PRODUCTO) });
    guardar(items, { tipo: 'agregar', id, variantId });
    document.dispatchEvent(new CustomEvent('carrito:agregado', { detail: { id, variantId } }));
}

export function cambiarCantidad(id, cantidad, variantId = null) {
    id = Number(id);
    variantId = normalizarVariante(variantId);
    const items = leer();
    const existente = items.find((item) => item.id === id && item.variantId === variantId);
    if (!existente) return;
    existente.cantidad = Math.max(1, Math.min(Math.floor(cantidad) || 1, MAX_POR_PRODUCTO));
    guardar(items, { tipo: 'cantidad', id, variantId });
}

export function quitar(id, variantId = null) {
    id = Number(id);
    variantId = normalizarVariante(variantId);
    guardar(leer().filter((item) => !(item.id === id && item.variantId === variantId)), { tipo: 'quitar', id, variantId });
}

export function vaciar() {
    guardar([], { tipo: 'vaciar' });
}

function leerCodigo() {
    try {
        const guardado = JSON.parse(localStorage.getItem(CLAVE_CODIGO));
        const porcentaje = Number(guardado?.porcentaje) || 0;
        const monto = Number(guardado?.monto) || 0;
        const valido = porcentaje > 0 ? porcentaje <= 100 : monto > 0;
        return typeof guardado?.codigo === 'string' && guardado.codigo && valido
            ? { codigo: guardado.codigo, porcentaje, monto }
            : null;
    } catch {
        return null;
    }
}

export function codigoAplicado() {
    return leerCodigo()?.codigo ?? null;
}

export function fijarCodigo(codigo, porcentaje = 0, monto = 0) {
    try {
        if (codigo && (porcentaje > 0 || monto > 0)) localStorage.setItem(CLAVE_CODIGO, JSON.stringify({ codigo, porcentaje, monto }));
        else localStorage.removeItem(CLAVE_CODIGO);
    } catch {}
    document.dispatchEvent(new CustomEvent('carrito:cambio', { detail: { tipo: 'codigo' } }));
}

export function quitarCodigo() {
    fijarCodigo(null);
}

export async function obtenerLineas() {
    const items = leer();
    if (!items.length) return [];

    const catalogo = await cargarProductos();
    const porId = new Map(catalogo.map((producto) => [Number(producto.id), producto]));
    const lineas = [];
    const vigentes = [];

    items.forEach((item) => {
        const producto = porId.get(item.id);
        if (!producto || producto.soldOut) return;
        const variantes = producto.variants ?? [];
        const variante = variantes.find((opcion) => Number(opcion.id) === item.variantId) ?? null;
        if (item.variantId === null ? variantes.length > 0 : !variante) return;
        const precioLista = variante?.price ?? producto.price;
        const precioUnitario = precioFinal(producto, variante);
        lineas.push({
            id: item.id,
            variantId: item.variantId,
            variante,
            producto,
            cantidad: item.cantidad,
            precioUnitario,
            precioAnterior: Number(producto.discount) > 0 ? precioLista : null,
            subtotal: precioUnitario * item.cantidad,
        });
        vigentes.push(item);
    });

    if (vigentes.length !== items.length) guardar(vigentes, { tipo: 'depurar' });
    return lineas;
}

export function calcularResumen(lineas, { envioGratisDesde = null } = {}) {
    const unidades = lineas.reduce((suma, linea) => suma + linea.cantidad, 0);
    const subtotal = lineas.reduce((suma, linea) => suma + linea.subtotal, 0);
    const guardado = leerCodigo();
    const porcentaje = guardado?.porcentaje ?? 0;
    const monto = guardado?.monto ?? 0;
    const descuento = porcentaje > 0 ? Math.round(subtotal * porcentaje) / 100 : Math.min(monto, subtotal);
    const hayUmbral = Number.isFinite(envioGratisDesde) && envioGratisDesde > 0;

    return {
        unidades,
        subtotal,
        codigo: guardado?.codigo ?? null,
        porcentaje,
        monto,
        descuento,
        total: subtotal - descuento,
        envioGratisDesde: hayUmbral ? envioGratisDesde : null,
        envioGratis: hayUmbral && subtotal >= envioGratisDesde,
        faltante: hayUmbral ? Math.max(0, envioGratisDesde - subtotal) : 0,
        progreso: hayUmbral ? Math.min(100, (subtotal / envioGratisDesde) * 100) : 0,
    };
}

export function actualizarContador() {
    const boton = document.querySelector('#btn-abrir-carrito');
    if (!boton) return;

    const total = contarUnidades();
    let contador = boton.querySelector('.btn-carrito__contador');

    if (!contador) {
        contador = document.createElement('span');
        contador.className = 'btn-carrito__contador';
        contador.setAttribute('aria-hidden', 'true');
        boton.append(contador);
    }

    contador.textContent = total > 99 ? '99+' : String(total);
    contador.hidden = total === 0;
    boton.setAttribute('aria-label', total ? `Bolsa, ${total} ${total === 1 ? 'producto' : 'productos'}` : 'Bolsa vacía');
}

export function initCarritoGlobal() {
    if (window.__carritoListo) return;
    window.__carritoListo = true;

    document.addEventListener('click', async (evento) => {
        const boton = evento.target.closest('.card-carrito');
        if (!boton || boton.disabled) return;
        evento.preventDefault();
        const id = Number(boton.dataset.id);
        const producto = await cargarProductos()
            .then((catalogo) => catalogo.find((item) => Number(item.id) === id))
            .catch(() => null);
        if (producto?.variants?.length) {
            window.location.assign(`producto.html?id=${id}`);
            return;
        }
        agregar(id);
    });

    document.addEventListener('carrito:cambio', actualizarContador);

    window.addEventListener('storage', (evento) => {
        if (evento.key !== CLAVE && evento.key !== CLAVE_CODIGO) return;
        document.dispatchEvent(new CustomEvent('carrito:cambio', { detail: { tipo: 'externo' } }));
    });

    actualizarContador();
}