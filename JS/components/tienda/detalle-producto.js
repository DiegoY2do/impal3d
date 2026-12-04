import { MAX_POR_PRODUCTO, agregar, etiquetaVariante, nombreVariante, precioFinal } from '../../core/carrito-store.js';
import { alternarFavorito, esFavorito } from '../../core/favoritos.js';
import { escapar, moneda } from '../../core/util.js';
import { renderEstrellas, textoResenas } from './estrellas.js';

const NUMERO_WHATSAPP = '525641964434';

function renderPrecio(producto, variante = null) {
    const lista = variante?.price ?? producto.price;
    const final = precioFinal(producto, variante);
    const anterior = final < lista
        ? ` <s class="producto-precio-anterior">${moneda(lista)}</s>`
        : '';
    return `${moneda(final)}${anterior}`;
}

function renderVariantes(variantes) {
    if (!variantes.length) return '';

    const etiqueta = etiquetaVariante(variantes[0]);
    const elegir = etiqueta === 'Color' ? 'Elige un color' : 'Elige una opción';

    return `
        <fieldset id="producto-variantes" class="producto-variantes">
            <legend class="producto-medida">${etiqueta}: <strong id="variante-seleccionada">${elegir}</strong></legend>
            <div class="producto-variantes-lista">${variantes.map((variante) => `
                <label class="variante-opcion">
                    <input class="variante-input" type="radio" name="variante" value="${escapar(variante.id)}">
                    <span class="variante-etiqueta">${escapar(nombreVariante(variante))}</span>
                </label>
            `).join('')}</div>
            <p id="variante-error" class="producto-variantes-error" role="alert" hidden>${elegir} para continuar.</p>
        </fieldset>
    `;
}

function renderMiniaturas(producto, imagenes) {
    if (imagenes.length < 2) return '';

    return `<div id="producto-miniaturas" class="producto-miniaturas">${imagenes.map((imagen, indice) => `
        <img class="miniatura${indice === 0 ? ' activa' : ''}" src="${escapar(imagen)}" alt="${escapar(producto.name)} - imagen ${indice + 1}" data-imagen="${escapar(imagen)}">
    `).join('')}</div>`;
}

function renderCalificacion(promedio, total) {
    if (!total) return '<span id="producto-resenas">Sin reseñas todavía</span>';

    const nota = Number(promedio) || 0;
    return `
        <span class="estrellas" role="img" aria-label="${nota.toFixed(1)} de 5 estrellas">${renderEstrellas(nota)}</span>
        <span id="producto-calificacion">${nota.toFixed(1)}</span>
        <a id="producto-resenas" href="#resenas">(${textoResenas(total)})</a>
    `;
}

export function actualizarCalificacion({ average, total }) {
    const contenedor = document.querySelector('.detalle-producto .producto-rating');
    if (contenedor) contenedor.innerHTML = renderCalificacion(average, total);
}

export function renderProductoNoEncontrado() {
    return `
        <section class="detalle-producto producto-vacio">
            <h1>No encontramos este producto</h1>
            <p>Puede que ya no esté disponible o que el enlace esté incompleto.</p>
            <a class="btn-primary" href="productos.html">Ver el catálogo</a>
        </section>
    `;
}

export function renderProducto(producto) {
    const imagenes = producto.images ?? [];
    const nombre = escapar(producto.name);
    const marcado = esFavorito(producto.id);
    const tamano = String(producto.size ?? '').trim();
    const agotado = producto.soldOut === true;

    return `
        <div class="detalle-producto">
            <section class="producto-contenido">

                <div class="producto-galeria">
                    <div class="producto-imagen">
                        <img id="producto-imagen" src="${escapar(imagenes[0] ?? '')}" alt="${nombre}">
                    </div>
                    ${renderMiniaturas(producto, imagenes)}
                </div>

                <div class="producto-info">
                    <span id="producto-categoria" class="producto-categoria">${escapar(producto.category)}</span>
                    <h1 id="producto-nombre">${nombre}</h1>

                    <div class="producto-rating">${renderCalificacion(producto.rating, producto.reviewCount)}</div>

                    <h2 id="producto-precio" class="producto-precio">${renderPrecio(producto)}</h2>
                    <p id="producto-descripcion" class="producto-descripcion">${escapar(producto.description)}</p>
                    ${tamano ? `<p id="producto-tamano" class="producto-medida">Tamaño: <strong>${escapar(tamano)}</strong></p>` : ''}
                    ${renderVariantes(producto.variants ?? [])}

                    <div class="producto-acciones">
                        <div class="producto-cantidad">
                            <button id="cantidad-menos" type="button" aria-label="Disminuir cantidad"${agotado ? ' disabled' : ''}>−</button>
                            <span id="cantidad-valor" aria-live="polite">1</span>
                            <button id="cantidad-mas" type="button" aria-label="Aumentar cantidad"${agotado ? ' disabled' : ''}>+</button>
                        </div>

                        <button class="producto-btn" id="agregar-carrito" type="button"${agotado ? ' disabled' : ''}>${agotado ? 'Agotado' : 'Agregar al carrito'}</button>

                        <button class="producto-favorito${marcado ? ' activo' : ''}" id="producto-favorito" type="button" aria-label="${marcado ? 'Quitar de favoritos' : 'Agregar a favoritos'}" aria-pressed="${marcado}"${marcado ? ' style="color: #E63946;"' : ''}>
                            <svg class="icono-corazon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z"></path>
                            </svg>
                        </button>
                    </div>

                    <button class="producto-comprar" id="comprar-ahora" type="button"${agotado ? ' disabled' : ''}>Comprar ahora</button>

                    <div class="producto-disponibilidad">
                        <span class="disponibilidad-punto${agotado ? ' agotado' : ''}"></span>
                        <span><strong>${agotado ? 'Agotado' : 'En stock'}</strong></span>
                    </div>

                    <div class="producto-compartir">
                        <a id="compartir-whatsapp" href="#" target="_blank" rel="noopener noreferrer" aria-label="Consultar producto por WhatsApp">WA</a>
                        <a href="https://www.instagram.com/imp_al3d?srtk=MTI0bGZxc2FrMHVsOQ==" target="_blank" rel="noopener noreferrer" aria-label="Visitar Instagram de IMP AL3D">IG</a>
                        <a id="compartir-facebook" href="#" target="_blank" rel="noopener noreferrer" aria-label="Compartir producto en Facebook">FB</a>
                    </div>
                </div>
            </section>
        </div>
    `;
}

function iniciarGaleria(raiz) {
    const principal = raiz.querySelector('#producto-imagen');
    const miniaturas = raiz.querySelectorAll('.miniatura');

    miniaturas.forEach((miniatura) => {
        miniatura.addEventListener('click', () => {
            principal.src = miniatura.dataset.imagen;
            miniaturas.forEach((otra) => otra.classList.remove('activa'));
            miniatura.classList.add('activa');
        });
    });
}

function iniciarCompra(raiz, producto) {
    const valor = raiz.querySelector('#cantidad-valor');
    const grupo = raiz.querySelector('#producto-variantes');
    const variantes = producto.variants ?? [];
    let cantidad = 1;

    const mostrar = () => {
        valor.textContent = cantidad;
    };

    const varianteElegida = () => {
        const marcada = grupo?.querySelector('.variante-input:checked');
        return variantes.find((variante) => String(variante.id) === marcada?.value) ?? null;
    };

    const mostrarVariante = () => {
        const variante = varianteElegida();
        if (!variante) return;
        raiz.querySelector('#variante-seleccionada').textContent = nombreVariante(variante);
        raiz.querySelector('#producto-precio').innerHTML = renderPrecio(producto, variante);
        raiz.querySelector('#variante-error').hidden = true;
    };

    const confirmarVariante = () => {
        if (!grupo || varianteElegida()) return true;
        raiz.querySelector('#variante-error').hidden = false;
        grupo.scrollIntoView({ block: 'center' });
        grupo.querySelector('.variante-input').focus();
        return false;
    };

    raiz.querySelector('#cantidad-mas').addEventListener('click', () => {
        cantidad = Math.min(cantidad + 1, MAX_POR_PRODUCTO);
        mostrar();
    });

    raiz.querySelector('#cantidad-menos').addEventListener('click', () => {
        cantidad = Math.max(cantidad - 1, 1);
        mostrar();
    });

    if (grupo) {
        grupo.addEventListener('change', mostrarVariante);
        mostrarVariante();
    }

    raiz.querySelector('#agregar-carrito').addEventListener('click', () => {
        if (!confirmarVariante()) return;
        agregar(producto.id, cantidad, varianteElegida()?.id ?? null);
    });

    raiz.querySelector('#comprar-ahora').addEventListener('click', () => {
        if (!confirmarVariante()) return;
        agregar(producto.id, cantidad, varianteElegida()?.id ?? null);
        window.location.assign('checkout.html');
    });
}

function iniciarFavorito(raiz, producto) {
    const boton = raiz.querySelector('#producto-favorito');

    boton.addEventListener('click', () => {
        const activo = alternarFavorito(producto.id);

        boton.classList.toggle('activo', activo);
        boton.style.color = activo ? '#E63946' : '#17171F';
        boton.setAttribute('aria-pressed', String(activo));
        boton.setAttribute('aria-label', activo ? 'Quitar de favoritos' : 'Agregar a favoritos');
    });
}

function iniciarCompartir(raiz) {
    const enlace = window.location.href;
    const mensaje = `Hola, me gustaría solicitar información sobre este producto de IMP AL3D: ${enlace}`;

    raiz.querySelector('#compartir-whatsapp').href = `https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(mensaje)}`;
    raiz.querySelector('#compartir-facebook').href = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(enlace)}`;
}

export function initDetalleProducto(producto) {
    const raiz = document.querySelector('.detalle-producto');
    if (!raiz) return;

    iniciarGaleria(raiz);
    iniciarCompra(raiz, producto);
    iniciarFavorito(raiz, producto);
    iniciarCompartir(raiz);
}