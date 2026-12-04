import { buscarUsuarioLocal, leerSesionLocal } from './auth.js';
import { ErrorApi, esLocal, solicitar } from './cliente.js';
import { DIRECCIONES_USUARIO_DEMO, DIRECCION_ENTREGA_USUARIO_DEMO, esUsuarioDemo } from './demo.js';

const CLAVE = 'impal3d-cuenta';

const DIRECCIONES_DEMO = [
    { id: 1, nombre: 'Casa', calle: '[Calle y número]', colonia: '[Colonia]', codigoPostal: '00000', ciudad: '[Ciudad]', estado: 'Ciudad de México', principal: true },
    { id: 2, nombre: 'Oficina', calle: '[Calle y número]', colonia: '[Colonia]', codigoPostal: '00000', ciudad: '[Ciudad]', estado: 'Ciudad de México', principal: false },
];

const DIRECCION_ENTREGA_DEMO = { nombre: 'Casa', calle: '[Calle y número]', colonia: '[Colonia]', codigoPostal: '00000', ciudad: '[Ciudad]', estado: 'Ciudad de México' };

const linea = (id, nombre, precio, cantidad = 1) => ({ id, nombre, cantidad, precioUnitario: precio, subtotal: precio * cantidad, imagen: null });

const PEDIDOS_DEMO = [
    {
        numero: 'IMP-1042', fecha: '2026-10-12T15:30:00-06:00', estado: 'en_produccion',
        articulos: [
            linea(101, 'Dragón articulado Noche', 389),
            linea(102, 'Zorro articulado para auto', 259),
            linea(103, 'Posavasos Eeveelutions (set de 8)', 389),
            linea(104, 'Shih tzu familia (set de 3)', 279),
        ],
        subtotal: 1316, descuento: 131.6, codigo: 'BIENVENIDO10', envio: { nombre: 'Envío estándar', costo: 0 },
        total: 1184.4, direccion: DIRECCION_ENTREGA_DEMO, pago: { metodo: 'card', referencia: null, clabe: null, vence: null },
        seguimiento: null,
    },
    {
        numero: 'IMP-0987', fecha: '2026-09-28T11:05:00-06:00', estado: 'enviado',
        articulos: [linea(105, 'Calavera Voronoi dorada', 449)],
        subtotal: 449, descuento: 0, codigo: null, envio: { nombre: 'Envío estándar', costo: 100 },
        total: 549, direccion: DIRECCION_ENTREGA_DEMO, pago: { metodo: 'transfer', referencia: null, clabe: null, vence: null },
        seguimiento: { paqueteria: 'Estafeta', guia: '0000000000', url: null },
    },
    {
        numero: 'IMP-0921', fecha: '2026-09-03T18:40:00-06:00', estado: 'entregado',
        articulos: [linea(101, 'Dragón articulado Noche', 389)],
        subtotal: 389, descuento: 0, codigo: null, envio: { nombre: 'Envío estándar', costo: 0 },
        total: 389, direccion: DIRECCION_ENTREGA_DEMO, pago: { metodo: 'card', referencia: null, clabe: null, vence: null },
        seguimiento: null,
    },
    {
        numero: 'IMP-0866', fecha: '2026-08-14T09:15:00-06:00', estado: 'cancelado',
        articulos: [linea(102, 'Zorro articulado para auto', 259)],
        subtotal: 259, descuento: 0, codigo: null, envio: { nombre: 'Envío estándar', costo: 0 },
        total: 259, direccion: DIRECCION_ENTREGA_DEMO, pago: { metodo: 'oxxo', referencia: null, clabe: null, vence: null },
        seguimiento: null,
    },
];

function exigirSesionLocal() {
    const sesion = leerSesionLocal();
    if (!sesion) throw new ErrorApi(401, null);
    return sesion;
}

function usuarioInicial(sesion) {
    const [nombre = '', ...resto] = sesion.nombre.trim().split(/\s+/);
    const telefono = buscarUsuarioLocal(sesion.correo)?.telefono ?? '';
    return { nombre, apellido: resto.join(' '), correo: sesion.correo, telefono: /^\d{10}$/.test(telefono) ? telefono : '' };
}

function leerLocal(sesion) {
    try {
        const guardado = JSON.parse(localStorage.getItem(`${CLAVE}:${sesion.correo}`));
        if (guardado?.usuario && Array.isArray(guardado.direcciones)) return guardado;
    } catch {}
    const base = esUsuarioDemo(sesion.correo) ? DIRECCIONES_USUARIO_DEMO : DIRECCIONES_DEMO;
    return { usuario: usuarioInicial(sesion), direcciones: base.map((direccion) => ({ ...direccion })) };
}

function guardarLocal(sesion, datos) {
    try {
        localStorage.setItem(`${CLAVE}:${sesion.correo}`, JSON.stringify(datos));
    } catch {}
}

function asegurarPrincipal(direcciones) {
    if (direcciones.length && !direcciones.some((direccion) => direccion.principal)) direcciones[0].principal = true;
}

export async function obtenerUsuario() {
    if (!esLocal()) return solicitar('GET', '/cuenta/usuario');
    return { ...leerLocal(exigirSesionLocal()).usuario };
}

export async function guardarUsuario(usuario) {
    if (!esLocal()) return solicitar('PUT', '/cuenta/usuario', usuario);
    const sesion = exigirSesionLocal();
    const datos = leerLocal(sesion);
    datos.usuario = { ...datos.usuario, ...usuario };
    guardarLocal(sesion, datos);
    return { ...datos.usuario };
}

export async function listarPedidos() {
    if (!esLocal()) return solicitar('GET', '/cuenta/pedidos');
    exigirSesionLocal();
    return PEDIDOS_DEMO.map(({ numero, fecha, estado, total }) => ({ numero, fecha, estado, total }));
}

export async function obtenerPedido(numero) {
    if (!esLocal()) return solicitar('GET', `/cuenta/pedidos/${encodeURIComponent(numero)}`);
    const sesion = exigirSesionLocal();
    const pedido = PEDIDOS_DEMO.find((item) => item.numero === numero);
    if (!pedido) throw new ErrorApi(404, null);
    return esUsuarioDemo(sesion.correo) ? { ...pedido, direccion: DIRECCION_ENTREGA_USUARIO_DEMO } : pedido;
}

export async function listarDirecciones() {
    if (!esLocal()) return solicitar('GET', '/cuenta/direcciones');
    return leerLocal(exigirSesionLocal()).direcciones;
}

export async function guardarDireccion(direccion, id = null) {
    if (!esLocal()) {
        return id
            ? solicitar('PUT', `/cuenta/direcciones/${encodeURIComponent(id)}`, direccion)
            : solicitar('POST', '/cuenta/direcciones', direccion);
    }

    const sesion = exigirSesionLocal();
    const datos = leerLocal(sesion);
    let guardada;

    if (id) {
        guardada = datos.direcciones.find((item) => item.id === Number(id));
        if (!guardada) throw new ErrorApi(404, null);
        Object.assign(guardada, direccion);
    } else {
        guardada = { id: Math.max(0, ...datos.direcciones.map((item) => item.id)) + 1, ...direccion };
        datos.direcciones.push(guardada);
    }

    if (guardada.principal) {
        datos.direcciones.forEach((item) => { item.principal = item.id === guardada.id; });
    }

    asegurarPrincipal(datos.direcciones);
    guardarLocal(sesion, datos);
    return guardada;
}

export async function eliminarDireccion(id) {
    if (!esLocal()) return solicitar('DELETE', `/cuenta/direcciones/${encodeURIComponent(id)}`);
    const sesion = exigirSesionLocal();
    const datos = leerLocal(sesion);
    datos.direcciones = datos.direcciones.filter((item) => item.id !== Number(id));
    asegurarPrincipal(datos.direcciones);
    guardarLocal(sesion, datos);
    return null;
}

export { cerrarSesion } from './auth.js';