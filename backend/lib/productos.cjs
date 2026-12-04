const path = require('path');

const LIMITES = {
    nombre: 120,
    categoria: 60,
    tema: 60,
    coleccion: 40,
    descripcion: 2000,
    tamano: 40,
    imagen: 500,
    imagenes: 10,
    precio: 1000000,
};

const texto = (valor) => typeof valor === 'string' && valor.trim() !== '';
const opcional = (valor) => valor === undefined || valor === null;

function validarProducto(entrada) {
    if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) {
        return { errores: { cuerpo: 'Cuerpo inválido.' }, valor: null };
    }

    const errores = {};

    if (!texto(entrada.name)) errores.name = 'El nombre es obligatorio.';
    else if (entrada.name.trim().length > LIMITES.nombre) errores.name = `Máximo ${LIMITES.nombre} caracteres.`;

    if (!texto(entrada.description)) errores.description = 'La descripción es obligatoria.';
    else if (entrada.description.trim().length > LIMITES.descripcion) errores.description = `Máximo ${LIMITES.descripcion} caracteres.`;

    if (!texto(entrada.category)) errores.category = 'La categoría es obligatoria.';
    else if (entrada.category.trim().length > LIMITES.categoria) errores.category = `Máximo ${LIMITES.categoria} caracteres.`;

    if (!texto(entrada.theme)) errores.theme = 'El tema es obligatorio.';
    else if (entrada.theme.trim().length > LIMITES.tema) errores.theme = `Máximo ${LIMITES.tema} caracteres.`;

    const colecciones = opcional(entrada.collections) ? [] : entrada.collections;
    if (!Array.isArray(colecciones) || !colecciones.every((item) => texto(item) && item.trim().length <= LIMITES.coleccion)) {
        errores.collections = 'Las colecciones no son válidas.';
    }

    if (typeof entrada.price !== 'number' || !Number.isFinite(entrada.price) || entrada.price <= 0 || entrada.price > LIMITES.precio) {
        errores.price = 'El precio debe ser mayor a 0.';
    }

    if (!opcional(entrada.discount) && !(Number.isInteger(entrada.discount) && entrada.discount >= 1 && entrada.discount <= 99)) {
        errores.discount = 'El descuento debe ser un entero entre 1 y 99.';
    }

    if (!opcional(entrada.offerEndsAt) && (typeof entrada.offerEndsAt !== 'string' || Number.isNaN(Date.parse(entrada.offerEndsAt)))) {
        errores.offerEndsAt = 'La fecha de fin de oferta no es válida.';
    }

    if (!opcional(entrada.size) && (typeof entrada.size !== 'string' || entrada.size.trim().length > LIMITES.tamano)) {
        errores.size = `El tamaño debe ser texto de máximo ${LIMITES.tamano} caracteres.`;
    }

    const imagenes = entrada.images;
    if (!Array.isArray(imagenes) || imagenes.length < 1 || imagenes.length > LIMITES.imagenes
        || !imagenes.every((item) => texto(item) && item.trim().length <= LIMITES.imagen)) {
        errores.images = `Agrega de 1 a ${LIMITES.imagenes} imágenes.`;
    }

    for (const clave of ['isNew', 'soldOut']) {
        if (!opcional(entrada[clave]) && typeof entrada[clave] !== 'boolean') errores[clave] = 'Debe ser verdadero o falso.';
    }

    if (!errores.collections && !errores.discount && colecciones.includes('ofertas') && opcional(entrada.discount)) {
        errores.discount = 'Si está en «ofertas» necesita descuento.';
    }

    if (Object.keys(errores).length) return { errores, valor: null };

    return {
        errores: null,
        valor: {
            name: entrada.name.trim(),
            description: entrada.description.trim(),
            category: entrada.category.trim(),
            theme: entrada.theme.trim(),
            collections: [...new Set(colecciones.map((item) => item.trim()))],
            price: entrada.price,
            discount: opcional(entrada.discount) ? null : entrada.discount,
            offerEndsAt: opcional(entrada.offerEndsAt) || !entrada.offerEndsAt.trim() ? null : entrada.offerEndsAt.trim(),
            size: opcional(entrada.size) ? '' : entrada.size.trim(),
            images: imagenes.map((item) => item.trim()),
            isNew: entrada.isNew === true,
            soldOut: entrada.soldOut === true,
        },
    };
}

function armarProducto(valor, id, previo = null) {
    const producto = {
        id,
        name: valor.name,
        collections: valor.collections,
        category: valor.category,
        theme: valor.theme,
        price: valor.price,
        rating: previo?.rating ?? 0,
        reviewCount: previo?.reviewCount ?? 0,
    };

    if (valor.isNew) producto.isNew = true;
    if (valor.soldOut) producto.soldOut = true;
    if (valor.discount !== null) producto.discount = valor.discount;
    if (valor.offerEndsAt) producto.offerEndsAt = valor.offerEndsAt;
    producto.description = valor.description;
    if (valor.size) producto.size = valor.size;
    producto.images = valor.images;
    return producto;
}

function serializar(lista) {
    const json = JSON.stringify(lista, (clave, valor) => {
        if (clave === 'rating' && typeof valor === 'number') {
            const decimal = Math.abs(valor * 10 - Math.round(valor * 10)) < 1e-9 ? valor.toFixed(1) : String(valor);
            return `__R${decimal}__`;
        }
        return valor;
    }, 2);
    return json.replace(/"__R([\d.]+)__"/g, '$1') + '\n';
}

function esWebp(buffer) {
    return buffer.length > 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
}

function nombreBase(nombre) {
    const base = path.basename(String(nombre || 'imagen'))
        .replace(/\.[^.]*$/, '')
        .normalize('NFC')
        .replace(/[^\p{L}\p{N} ._-]/gu, '')
        .replace(/\s+/g, ' ')
        .replace(/^[. ]+|[. ]+$/g, '')
        .slice(0, 80);
    return base || 'imagen';
}

module.exports = { LIMITES, validarProducto, armarProducto, serializar, esWebp, nombreBase };
