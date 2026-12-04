import { aFecha, fechaIso, sumarDias } from '../core/fechas.js';
import { CUPONES_DEMO } from './demo.js';

const SEMILLA = 20261201;

const NOMBRES = ['Valeria', 'Mariana', 'Camila', 'Fernanda', 'Daniela', 'Regina', 'Ximena', 'Paola', 'Andrea', 'Sofía', 'Diego', 'Luis', 'Carlos', 'Mateo', 'Santiago', 'Emiliano', 'Sebastián', 'Ricardo', 'Jorge', 'Alan'];
const APELLIDOS = ['Hernández', 'García', 'Martínez', 'López', 'González', 'Pérez', 'Rodríguez', 'Sánchez', 'Ramírez', 'Cruz', 'Flores', 'Gómez', 'Morales', 'Vázquez', 'Reyes', 'Jiménez', 'Torres', 'Díaz', 'Gutiérrez', 'Ruiz', 'Mendoza', 'Aguilar', 'Ortega', 'Castillo'];

const LUGARES = [
    { calle: 'Calle Durango 118', colonia: 'Roma Norte', codigoPostal: '06700', ciudad: 'Cuauhtémoc', estado: 'Ciudad de México' },
    { calle: 'Av. Universidad 1450', colonia: 'Del Valle', codigoPostal: '03100', ciudad: 'Benito Juárez', estado: 'Ciudad de México' },
    { calle: 'Calle Francisco Sosa 32', colonia: 'Coyoacán', codigoPostal: '04100', ciudad: 'Coyoacán', estado: 'Ciudad de México' },
    { calle: 'Av. Chapultepec 789', colonia: 'Americana', codigoPostal: '44160', ciudad: 'Guadalajara', estado: 'Jalisco' },
    { calle: 'Av. Patria 2100', colonia: 'Jardines Universidad', codigoPostal: '45110', ciudad: 'Zapopan', estado: 'Jalisco' },
    { calle: 'Calle Padre Mier 540', colonia: 'Centro', codigoPostal: '64000', ciudad: 'Monterrey', estado: 'Nuevo León' },
    { calle: 'Av. Vasconcelos 310', colonia: 'Del Valle', codigoPostal: '66220', ciudad: 'San Pedro Garza García', estado: 'Nuevo León' },
    { calle: 'Calle 5 de Mayo 76', colonia: 'Centro', codigoPostal: '72000', ciudad: 'Puebla', estado: 'Puebla' },
    { calle: 'Av. Zaragoza 205', colonia: 'Centro', codigoPostal: '76000', ciudad: 'Querétaro', estado: 'Querétaro' },
    { calle: 'Calle Hidalgo 18', colonia: 'Satélite', codigoPostal: '53100', ciudad: 'Naucalpan', estado: 'Estado de México' },
    { calle: 'Blvd. López Mateos 920', colonia: 'Centro', codigoPostal: '37000', ciudad: 'León', estado: 'Guanajuato' },
    { calle: 'Calle 60 Norte 455', colonia: 'Centro', codigoPostal: '97000', ciudad: 'Mérida', estado: 'Yucatán' },
    { calle: 'Av. Revolución 1220', colonia: 'Zona Centro', codigoPostal: '22000', ciudad: 'Tijuana', estado: 'Baja California' },
    { calle: 'Calle Victoria 63', colonia: 'Centro', codigoPostal: '31000', ciudad: 'Chihuahua', estado: 'Chihuahua' },
    { calle: 'Av. 20 de Noviembre 410', colonia: 'Centro', codigoPostal: '91700', ciudad: 'Veracruz', estado: 'Veracruz' },
];

const PAQUETERIAS = ['Estafeta', 'DHL', 'Paquetexpress', 'Redpack'];

const COMENTARIOS = {
    5: [
        'Quedó idéntica a las fotos, el detalle del acabado es increíble.',
        'Viene muy bien empacada y las articulaciones se mueven perfecto.',
        'Se la regalé a mi hermano y le encantó, ya quiero pedir otra.',
        'Excelente calidad por el precio, la pintura se ve muy limpia.',
        'Me sorprendió lo bien terminada que viene, súper recomendable.',
        'Las líneas de impresión casi ni se notan. Muy contenta con mi compra.',
        'Atención muy amable y la figura es justo lo que buscaba.',
        'Quedó perfecta en mi escritorio, todos preguntan dónde la compré.',
    ],
    4: [
        'Muy buena pieza, solo esperaba el color un poco más oscuro.',
        'Buen acabado en general, un detalle pequeño en la base pero nada grave.',
        'Me gustó mucho, el tamaño es el que esperaba.',
        'Muy buena calidad. La volvería a comprar.',
        'Bonita y resistente, aunque la caja podría ser más firme.',
        'Muy bonito acabado y llegó bien protegida. Es un poco más grande de lo que imaginé.',
        'Me encantó el detalle de la pintura, solo le quitaría un poco de brillo.',
    ],
    3: [
        'Está bien por el precio, aunque se notan algunas capas.',
        'La pieza es bonita pero una articulación quedó algo dura.',
        'Cumple, esperaba un poco más de detalle en la cara.',
        'Buena pieza, aunque esperaba que la pintura fuera más uniforme.',
        'Es más chica de lo que pensé, pero el detalle está bien.',
    ],
    2: [
        'Una de las piezas llegó con una rebaba y tuve que lijarla.',
        'El color no coincide del todo con las fotos.',
        'La base no queda del todo firme y la figura se mueve un poco.',
    ],
    1: [
        'La figura tenía un defecto de impresión en la base. Espero que me ayuden con el cambio.',
        'Una parte de la pieza llegó desprendida. Ya escribí para que me ayuden con el cambio.',
    ],
};

const RESPUESTAS = [
    'Gracias por tu reseña, nos da mucho gusto que te haya gustado.',
    'Gracias por escribirnos. Ya te contactamos por correo para resolverlo.',
    'Gracias por tu comentario, lo tomamos en cuenta para mejorar cada pieza.',
];

function generador(semilla) {
    let estado = semilla >>> 0;
    return () => {
        estado = (estado + 0x6d2b79f5) >>> 0;
        let t = estado;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const entero = (rand, minimo, maximo) => minimo + Math.floor(rand() * (maximo - minimo + 1));
const elegir = (rand, lista) => lista[Math.floor(rand() * lista.length)];

function elegirPonderado(rand, opciones) {
    const suma = opciones.reduce((total, [, peso]) => total + peso, 0);
    let punto = rand() * suma;
    for (const [valor, peso] of opciones) {
        punto -= peso;
        if (punto <= 0) return valor;
    }
    return opciones[opciones.length - 1][0];
}

function barajar(rand, lista) {
    const copia = [...lista];
    for (let i = copia.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
}

const sinAcentos = (texto) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const precioFinal = (producto) => (producto.discount > 0 ? Math.round(producto.price * (100 - producto.discount) / 100) : producto.price);

function generarClientes(rand, hoy) {
    const pares = [];
    const usados = new Set();
    while (pares.length < 38) {
        const nombre = elegir(rand, NOMBRES);
        const apellido = elegir(rand, APELLIDOS);
        const apellido2 = elegir(rand, APELLIDOS);
        const clave = `${nombre}|${apellido}|${apellido2}`;
        if (usados.has(clave)) continue;
        usados.add(clave);
        pares.push({ nombre, apellidos: `${apellido} ${apellido2}` });
    }

    const correos = new Set();
    const rangos = barajar(rand, Array.from({ length: pares.length }, (_, indice) => indice));
    const inactivos = new Set(barajar(rand, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]).slice(0, 4));

    return pares.map((par, indice) => {
        const lugar = LUGARES[indice % LUGARES.length];
        let usuario = `${sinAcentos(par.nombre)}.${sinAcentos(par.apellidos.split(' ')[0])}`;
        if (correos.has(usuario)) usuario += entero(rand, 2, 99);
        correos.add(usuario);
        return {
            id: indice + 1,
            nombre: par.nombre,
            apellidos: par.apellidos,
            correo: `${usuario}@example.com`,
            telefono: `55${String(entero(rand, 50000000, 59999999))}`,
            direccion: { ...lugar, nombre: 'Casa' },
            registro: sumarDias(-Math.max(2, Math.round(160 - indice * 4.1 + entero(rand, -3, 3))), hoy),
            peso: inactivos.has(indice) ? Math.max(1 / (1 + rangos[indice] * 0.35), 0.3) : 1 / (1 + rangos[indice] * 0.35),
            hasta: inactivos.has(indice) ? sumarDias(-entero(rand, 66, 100), hoy) : null,
        };
    });
}

function calcularDescuento(subtotal, cupon) {
    if (!cupon) return 0;
    if (subtotal < cupon.minSubtotal) return 0;
    if (cupon.type === 'percent') return Math.round(subtotal * cupon.value) / 100;
    return Math.min(cupon.value, subtotal);
}

function estadoSegunEdad(rand, edad) {
    const grupo = edad <= 1
        ? [['pendiente_pago', 35], ['pagado', 40], ['en_produccion', 25]]
        : edad <= 6
            ? [['pendiente_pago', 6], ['pagado', 15], ['en_produccion', 35], ['enviado', 40], ['cancelado', 4]]
            : edad <= 20
                ? [['pendiente_pago', 3], ['en_produccion', 8], ['enviado', 22], ['entregado', 59], ['cancelado', 8]]
                : [['entregado', 91], ['cancelado', 9]];
    const elegido = elegirPonderado(rand, grupo);
    return elegido === 'pendiente_pago' && edad > 4 ? 'cancelado' : elegido;
}

const ORDEN_ESTADOS = ['pendiente_pago', 'pagado', 'en_produccion', 'enviado', 'entregado'];

function armarHistorial(rand, estadoFinal, creado, ahora) {
    const historial = [{ estado: 'pendiente_pago', fecha: creado.toISOString() }];
    if (estadoFinal === 'pendiente_pago') return historial;

    let momento = creado;
    const avanzar = (estado, horasMin, horasMax) => {
        momento = new Date(Math.min(momento.getTime() + entero(rand, horasMin, horasMax) * 3600000, ahora.getTime() - 60000));
        historial.push({ estado, fecha: momento.toISOString() });
    };

    if (estadoFinal === 'cancelado') {
        if (rand() < 0.4) avanzar('pagado', 1, 8);
        avanzar('cancelado', 6, 72);
        return historial;
    }

    const limite = ORDEN_ESTADOS.indexOf(estadoFinal);
    if (limite >= 1) avanzar('pagado', 1, 10);
    if (limite >= 2) avanzar('en_produccion', 4, 30);
    if (limite >= 3) avanzar('enviado', 24, 72);
    if (limite >= 4) avanzar('entregado', 48, 120);
    return historial;
}

function generarPedidos(rand, productos, clientes, hoy, ahora) {
    const disponibles = productos.filter((producto) => !producto.soldOut);
    const popularidad = disponibles.map((producto, indice) => [producto, 1 / (1 + indice * 0.55)]);
    const compradores = clientes.slice(0, 35);
    const total = 146;
    const crudos = [];

    for (let i = 0; i < total; i++) {
        const edad = Math.floor(Math.pow(rand(), 1.55) * 120);
        const fecha = sumarDias(-edad, hoy);
        fecha.setHours(entero(rand, 8, 22), entero(rand, 0, 59), entero(rand, 0, 59), 0);
        if (fecha > ahora) fecha.setTime(ahora.getTime() - entero(rand, 5, 240) * 60000);
        crudos.push({ edad, fecha });
    }

    crudos.sort((a, b) => a.fecha - b.fecha);

    return crudos.map(({ edad, fecha }, indice) => {
        const cliente = elegirPonderado(rand, compradores.filter((candidato) => candidato.registro <= fecha && (!candidato.hasta || fecha <= candidato.hasta)).map((candidato) => [candidato, candidato.peso]));
        const lineas = [];
        const cantidadDeLineas = elegirPonderado(rand, [[1, 62], [2, 28], [3, 10]]);

        while (lineas.length < cantidadDeLineas) {
            const producto = elegirPonderado(rand, popularidad);
            if (lineas.some((linea) => linea.id === producto.id)) continue;
            const cantidad = elegirPonderado(rand, [[1, 60], [2, 28], [3, 9], [4, 3]]);
            const precioUnitario = precioFinal(producto);
            lineas.push({
                id: producto.id,
                nombre: producto.name,
                cantidad,
                precioUnitario,
                subtotal: precioUnitario * cantidad,
                imagen: producto.images?.[0] ?? null,
            });
        }

        const subtotal = lineas.reduce((suma, linea) => suma + linea.subtotal, 0);
        const dia = fechaIso(fecha);
        const vigentes = CUPONES_DEMO.filter((candidato) => (!candidato.startsAt || candidato.startsAt <= dia) && (!candidato.expiresAt || candidato.expiresAt >= dia));
        const intento = rand() < 0.26;
        const cupon = intento && vigentes.length ? elegir(rand, vigentes) : null;
        const descuento = calcularDescuento(subtotal, cupon);
        const envioExpress = rand() < 0.14;
        const envio = envioExpress
            ? { nombre: 'Envío express', costo: 189 }
            : { nombre: 'Envío estándar', costo: subtotal >= 999 ? 0 : 99 };
        const estado = estadoSegunEdad(rand, edad);
        const metodo = elegirPonderado(rand, [['card', 55], ['oxxo', 24], ['transfer', 21]]);
        const historial = armarHistorial(rand, estado, fecha, ahora);
        const enviado = historial.some((paso) => paso.estado === 'enviado');

        return {
            numero: `IMP-${String(1001 + indice).padStart(6, '0')}`,
            fecha: fecha.toISOString(),
            estado,
            cliente: {
                id: cliente.id,
                nombre: `${cliente.nombre} ${cliente.apellidos}`,
                correo: cliente.correo,
                telefono: cliente.telefono,
            },
            articulos: lineas,
            subtotal,
            descuento,
            codigo: descuento > 0 ? cupon.code : null,
            envio,
            total: subtotal - descuento + envio.costo,
            direccion: { ...cliente.direccion },
            pago: { metodo, referencia: metodo === 'card' ? null : Array.from({ length: 14 }, () => entero(rand, 0, 9)).join('') },
            seguimiento: enviado
                ? { paqueteria: elegir(rand, PAQUETERIAS), guia: Array.from({ length: 10 }, () => entero(rand, 0, 9)).join(''), url: null }
                : null,
            historial,
        };
    });
}

function generarResenas(rand, productos, clientes, hoy) {
    const resenas = [];
    const usados = new Map();

    const elegirComentario = (producto, calificacion) => {
        const delProducto = usados.get(producto.id) ?? new Set();
        usados.set(producto.id, delProducto);
        const libres = COMENTARIOS[calificacion].filter((texto) => !delProducto.has(texto));
        const texto = elegir(rand, libres.length ? libres : COMENTARIOS[calificacion]);
        delProducto.add(texto);
        return texto;
    };

    const ponderados = productos.map((producto, indice) => [producto, 1 / (1 + indice * 0.4)]);

    for (let i = 0; i < 44; i++) {
        const producto = elegirPonderado(rand, ponderados);
        const cliente = elegir(rand, clientes);
        const calificacion = elegirPonderado(rand, [[5, 50], [4, 28], [3, 12], [2, 6], [1, 4]]);
        const edad = Math.floor(Math.pow(rand(), 1.3) * 100);
        const fecha = sumarDias(-edad, hoy);
        const estado = edad <= 9
            ? elegirPonderado(rand, [['pendiente', 75], ['publicada', 25]])
            : elegirPonderado(rand, [['publicada', 88], ['oculta', 12]]);

        resenas.push({
            id: 0,
            productoId: producto.id,
            productoNombre: producto.name,
            productoImagen: producto.images?.[0] ?? null,
            autor: `${cliente.nombre} ${cliente.apellidos.split(' ')[0]}`,
            correo: cliente.correo,
            calificacion,
            comentario: elegirComentario(producto, calificacion),
            fecha: fechaIso(fecha),
            estado,
            respuesta: estado === 'publicada' && calificacion <= 2 ? elegir(rand, RESPUESTAS.slice(1)) : estado === 'publicada' && rand() < 0.08 ? RESPUESTAS[0] : '',
        });
    }

    return resenas
        .sort((a, b) => aFecha(b.fecha) - aFecha(a.fecha))
        .map((resena, indice) => ({ ...resena, id: indice + 1 }));
}

const SIGLAS = { 'Figuras articuladas': 'FA', Decoración: 'DE', 'Modelos a escala': 'ME' };
const STOCK_BASE = [14, 3, 22, 9, 0, 17, 6, 2, 11, 8, 4];

function generarInventario(productos) {
    return productos.map((producto, indice) => ({
        id: producto.id,
        nombre: producto.name,
        categoria: producto.category,
        imagen: producto.images?.[0] ?? null,
        sku: `IMP-${SIGLAS[producto.category] ?? 'XX'}-${String(producto.id).padStart(3, '0')}`,
        stock: producto.soldOut ? 0 : STOCK_BASE[indice % STOCK_BASE.length],
        minimo: 5,
    }));
}

export function construirDatos({ productos, ahora = new Date() }) {
    const rand = generador(SEMILLA);
    const hoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
    const clientes = generarClientes(rand, hoy);
    const pedidos = generarPedidos(rand, productos, clientes, hoy, ahora);
    const resenas = generarResenas(rand, productos, clientes, hoy);
    const inventario = generarInventario(productos);

    return {
        clientes: clientes.map(({ peso, hasta, ...cliente }) => ({ ...cliente, registro: cliente.registro.toISOString() })),
        pedidos: pedidos.reverse(),
        resenas,
        inventario,
    };
}