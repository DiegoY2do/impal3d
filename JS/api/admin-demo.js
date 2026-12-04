import { ErrorApi, leerJson } from './cliente.js';
import { construirDatos } from './admin-demo-datos.js';
import { restablecerCuponesLocales } from './cupones.js';
import { aFecha } from '../core/fechas.js';

const CLAVE_ALMACEN = 'impal3d-admin-demo';

export const ESTADOS_PEDIDO = ['pendiente_pago', 'pagado', 'en_produccion', 'enviado', 'entregado', 'cancelado'];
export const ESTADOS_VENTA = ['pagado', 'en_produccion', 'enviado', 'entregado'];
export const ESTADOS_RESENA = ['pendiente', 'publicada', 'oculta'];

export const IMAGENES_SITIO = [
    { archivo: 'assets/img/hero/mario.webp', nombre: 'Figura principal', lugar: 'Inicio · portada', alt: 'Figura de Mario con armadura roja impresa en 3D' },
    { archivo: 'assets/img/banners/persona.webp', nombre: 'Persona con celular', lugar: 'Inicio · banner de cotización', alt: 'Persona sentada revisando su celular' },
    { archivo: 'assets/img/banners/gatos.webp', nombre: 'Llaveros de gato', lugar: 'Inicio · banner de cotización', alt: 'Llaveros de gato articulados impresos en 3D' },
    { archivo: 'assets/img/banners/corazones.webp', nombre: 'Corazones con patitas', lugar: 'Inicio · banner de cotización', alt: 'Corazones con patitas impresos en 3D' },
    { archivo: 'assets/img/banners/hada.webp', nombre: 'Lámpara de hada', lugar: 'Inicio · banner de cotización', alt: 'Lámpara de hada impresa en 3D' },
    { archivo: 'assets/img/banners/maceta.webp', nombre: 'Maceta con figura', lugar: 'Inicio · banner de cotización', alt: 'Maceta con forma de figura impresa en 3D' },
];

const CONFIGURACION_BASE = {
    tienda: { nombre: 'IMP AL3D', correo: 'tienda@example.com', telefono: '5555550100', whatsapp: '5555550100' },
    envios: { gratisDesde: 999, estandar: 99, express: 189 },
    pagos: { card: true, transfer: true, oxxo: true },
    avisos: { correo: 'pedidos@example.com', nuevoPedido: true, resenaPendiente: true, stockBajo: true },
    equipo: [
        { id: 1, nombre: 'Diego Segundo', correo: 'admin@impal3d.mx', rol: 'Propietario' },
        { id: 2, nombre: 'Mariana Soto', correo: 'mariana.soto@example.com', rol: 'Operaciones' },
        { id: 3, nombre: 'Carlos Rivas', correo: 'carlos.rivas@example.com', rol: 'Soporte' },
    ],
};

let cargado = null;

function leerAlmacen() {
    try {
        const guardado = JSON.parse(localStorage.getItem(CLAVE_ALMACEN));
        return guardado && typeof guardado === 'object' ? guardado : {};
    } catch {
        return {};
    }
}

function persistir(parcial) {
    const siguiente = { ...leerAlmacen(), ...parcial };
    try {
        localStorage.setItem(CLAVE_ALMACEN, JSON.stringify(siguiente));
    } catch {
        throw new ErrorApi(0, { mensaje: 'No pudimos guardar los cambios en este navegador.' });
    }
}

const comoLista = (datos) => (Array.isArray(datos) ? datos : datos?.productos ?? []);

async function construir() {
    const [crudos, tienda, novedades] = await Promise.all([
        leerJson('data/productos.json', { cache: 'no-store' }),
        leerJson('data/store.json', { cache: 'no-store' }),
        leerJson('data/novedades.json', { cache: 'no-store' }),
    ]);

    const productos = comoLista(crudos);
    const base = construirDatos({ productos });
    const guardado = leerAlmacen();

    const pedidos = base.pedidos.map((pedido) => ({ ...pedido, ...guardado.pedidos?.[pedido.numero] }));
    const resenas = base.resenas.map((resena) => ({ ...resena, ...guardado.resenas?.[resena.id] }));
    const inventario = base.inventario.map((item) => ({ ...item, stock: guardado.stock?.[item.id] ?? item.stock }));

    const contenido = guardado.contenido ?? {
        anuncio: { active: Boolean(tienda.announcement?.active), text: tienda.announcement?.text ?? '', code: tienda.announcement?.code ?? '' },
        colecciones: (tienda.collections ?? []).map(({ name, url }) => ({ name, url })),
        novedades: novedades.map((novedad) => ({
            id: novedad.id,
            category: novedad.category,
            title: novedad.title,
            excerpt: novedad.excerpt,
            image: novedad.image,
            readingTime: novedad.readingTime,
            published: true,
        })),
    };

    const configuracion = guardado.configuracion ?? structuredClone({
        ...CONFIGURACION_BASE,
        envios: { ...CONFIGURACION_BASE.envios, gratisDesde: Number(tienda.freeShippingFrom) || CONFIGURACION_BASE.envios.gratisDesde },
    });

    return { productos, clientes: base.clientes, pedidos, resenas, inventario, contenido, configuracion };
}

export function cargarDatos() {
    cargado ??= construir().catch((error) => {
        cargado = null;
        throw error;
    });
    return cargado;
}

export function restablecerDemo() {
    try {
        localStorage.removeItem(CLAVE_ALMACEN);
    } catch {}
    restablecerCuponesLocales();
    cargado = null;
}

export const leerPedidos = async () => (await cargarDatos()).pedidos;

export async function cambiarEstadoPedido(numero, estado, seguimiento = null) {
    const datos = await cargarDatos();
    const pedido = datos.pedidos.find((candidato) => candidato.numero === numero);
    if (!pedido) throw new ErrorApi(404, { mensaje: 'Ese pedido no existe.' });
    if (!ESTADOS_PEDIDO.includes(estado)) throw new ErrorApi(400, { errores: { estado: 'Elige un estado válido.' } });

    const errores = {};
    const paqueteria = String(seguimiento?.paqueteria ?? '').trim();
    const guia = String(seguimiento?.guia ?? '').trim();
    if (estado === 'enviado' && !paqueteria) errores.paqueteria = 'Escribe la paquetería.';
    if (estado === 'enviado' && !guia) errores.guia = 'Escribe el número de guía.';
    if (Object.keys(errores).length) throw new ErrorApi(400, { mensaje: 'Revisa los datos del envío.', errores });

    if (pedido.estado !== estado) {
        pedido.estado = estado;
        pedido.historial = [...pedido.historial, { estado, fecha: new Date().toISOString() }];
    }
    if (paqueteria && guia) pedido.seguimiento = { paqueteria, guia, url: pedido.seguimiento?.url ?? null };

    persistir({
        pedidos: {
            ...leerAlmacen().pedidos,
            [numero]: { estado: pedido.estado, historial: pedido.historial, seguimiento: pedido.seguimiento },
        },
    });
    return pedido;
}

export async function leerClientes() {
    const { clientes, pedidos } = await cargarDatos();
    const ahora = Date.now();
    const resumen = new Map();

    pedidos.forEach((pedido) => {
        if (pedido.estado === 'cancelado') return;
        const acumulado = resumen.get(pedido.cliente.id) ?? { pedidos: 0, gastado: 0, ultimoPedido: null };
        acumulado.pedidos += 1;
        if (ESTADOS_VENTA.includes(pedido.estado)) acumulado.gastado += pedido.total;
        if (!acumulado.ultimoPedido || pedido.fecha > acumulado.ultimoPedido) acumulado.ultimoPedido = pedido.fecha;
        resumen.set(pedido.cliente.id, acumulado);
    });

    return clientes.map((cliente) => {
        const datos = resumen.get(cliente.id) ?? { pedidos: 0, gastado: 0, ultimoPedido: null };
        const dias = datos.ultimoPedido ? (ahora - aFecha(datos.ultimoPedido).getTime()) / 86400000 : Infinity;
        const segmento = !datos.pedidos ? 'sin-pedidos'
            : dias > 60 ? 'inactivo'
                : datos.pedidos >= 3 ? 'recurrente'
                    : (ahora - aFecha(cliente.registro).getTime()) / 86400000 <= 30 ? 'nuevo'
                        : 'activo';
        return { ...cliente, ...datos, segmento };
    });
}

export const leerResenas = async () => (await cargarDatos()).resenas;

export async function moderarResena(id, cambios) {
    const datos = await cargarDatos();
    const resena = datos.resenas.find((candidata) => candidata.id === id);
    if (!resena) throw new ErrorApi(404, { mensaje: 'Esa reseña no existe.' });
    if (cambios.estado !== undefined && !ESTADOS_RESENA.includes(cambios.estado)) throw new ErrorApi(400, { errores: { estado: 'Elige un estado válido.' } });
    if (cambios.respuesta !== undefined && String(cambios.respuesta).length > 500) throw new ErrorApi(400, { errores: { respuesta: 'Máximo 500 caracteres.' } });

    if (cambios.estado !== undefined) resena.estado = cambios.estado;
    if (cambios.respuesta !== undefined) resena.respuesta = String(cambios.respuesta).trim();

    persistir({ resenas: { ...leerAlmacen().resenas, [id]: { estado: resena.estado, respuesta: resena.respuesta } } });
    return resena;
}

export const leerInventario = async () => {
    const { inventario, pedidos } = await cargarDatos();
    const enProceso = new Map();
    pedidos
        .filter((pedido) => pedido.estado === 'pagado' || pedido.estado === 'en_produccion')
        .forEach((pedido) => pedido.articulos.forEach((linea) => enProceso.set(linea.id, (enProceso.get(linea.id) ?? 0) + linea.cantidad)));
    return inventario.map((item) => ({ ...item, enProceso: enProceso.get(item.id) ?? 0 }));
};

export async function ajustarStock(id, stock) {
    const datos = await cargarDatos();
    const item = datos.inventario.find((candidato) => candidato.id === id);
    if (!item) throw new ErrorApi(404, { mensaje: 'Ese producto no existe.' });
    if (!Number.isInteger(stock) || stock < 0 || stock > 9999) throw new ErrorApi(400, { errores: { stock: 'Escribe un entero entre 0 y 9999.' } });

    item.stock = stock;
    persistir({ stock: { ...leerAlmacen().stock, [id]: stock } });
    return item;
}

export const leerContenido = async () => structuredClone((await cargarDatos()).contenido);

export async function guardarContenido(contenido) {
    const datos = await cargarDatos();
    datos.contenido = structuredClone(contenido);
    persistir({ contenido: datos.contenido });
    return structuredClone(datos.contenido);
}

export const leerConfiguracion = async () => structuredClone((await cargarDatos()).configuracion);

export async function guardarConfiguracion(configuracion) {
    const datos = await cargarDatos();
    datos.configuracion = structuredClone(configuracion);
    persistir({ configuracion: datos.configuracion });
    return structuredClone(datos.configuracion);
}