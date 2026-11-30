export function renderCarritoContenido() {
    return `
        <section class="carritocontenido-layout">
            <div class="carritocontenido-izquierda">
                <section class="carritoproductos-container">
                    <div class="carritoproductos-cabecera">
                        <span>Producto</span>
                        <span>Precio</span>
                        <span>Cantidad</span>
                        <span>Total</span>
                    </div>

                    <div class="carritoproducto-card">
                        <div class="carritoproducto-info">
                            <img src="./assets/img/productos/calavera-voronoi.jpg" alt="Calavera Voronoi dorada">
                            <div class="carritoproducto-textos">
                                <h3>Calavera Voronoi dorada</h3>
                                <p>Dorado · Mediano (24 cm)</p>
                                <button type="button" class="carritoproducto-eliminar">Eliminar</button>
                            </div>
                        </div>
                        <p class="carritoproducto-precio">$449</p>
                        <div class="carritoproducto-cantidad">
                            <button type="button" aria-label="Quitar uno"><i class="bi bi-dash"></i></button>
                            <span>1</span>
                            <button type="button" aria-label="Agregar uno"><i class="bi bi-plus"></i></button>
                        </div>
                        <p class="carritoproducto-total">$449</p>
                    </div>

                    <div class="carritoproducto-card">
                        <div class="carritoproducto-info">
                            <img src="./assets/img/productos/posavasos-eeveelutions.jpg" alt="Posavasos Eeveelutions">
                            <div class="carritoproducto-textos">
                                <h3>Posavasos Eeveelutions (set de 8)</h3>
                                <p>Colores surtidos</p>
                                <button type="button" class="carritoproducto-eliminar">Eliminar</button>
                            </div>
                        </div>
                        <p class="carritoproducto-precio">$389</p>
                        <div class="carritoproducto-cantidad">
                            <button type="button" aria-label="Quitar uno"><i class="bi bi-dash"></i></button>
                            <span>2</span>
                            <button type="button" aria-label="Agregar uno"><i class="bi bi-plus"></i></button>
                        </div>
                        <p class="carritoproducto-total">$778</p>
                    </div>

                    <div class="carritoproducto-card">
                        <div class="carritoproducto-info">
                            <img src="./assets/img/productos/llavero-anime.jpg" alt="Llavero anime personalizado">
                            <div class="carritoproducto-textos">
                                <h3>Llavero anime personalizado</h3>
                                <p>Blanco y negro</p>
                                <button type="button" class="carritoproducto-eliminar">Eliminar</button>
                            </div>
                        </div>
                        <p class="carritoproducto-precio">$89</p>
                        <div class="carritoproducto-cantidad">
                            <button type="button" aria-label="Quitar uno"><i class="bi bi-dash"></i></button>
                            <span>1</span>
                            <button type="button" aria-label="Agregar uno"><i class="bi bi-plus"></i></button>
                        </div>
                        <p class="carritoproducto-total">$89</p>
                    </div>

                    <div class="carritoproductos-acciones">
                        <a href="index.html" class="carritoproductos-seguir"><i class="bi bi-arrow-left"></i> Seguir comprando</a>
                        <button type="button" class="carritoproductos-vaciar">Vaciar carrito</button>
                    </div>
                </section>

                <section class="codigodescuento-container">
                    <h2 class="codigodescuento-title">¿Tienes un código de descuento?</h2>

                    <div class="codigodescuento-form">
                        <input type="text" id="codigo-input" name="codigo" placeholder="Escribe tu código" aria-label="Código de descuento">
                        <button type="button" class="codigodescuento-btn">Aplicar</button>
                    </div>

                    <p class="codigodescuento-aplicado">BIENVENIDO10 aplicado · 10% de descuento</p>
                </section>
            </div>

            <div class="carritocontenido-derecha">
                <section class="resumenpedido-container">
                    <h2 class="resumenpedido-title">Resumen del pedido</h2>

                    <div class="resumenpedido-fila">
                        <span>Subtotal (4 productos)</span>
                        <span class="resumenpedido-valor">$1,316.00</span>
                    </div>
                    <div class="resumenpedido-fila">
                        <span>Descuento BIENVENIDO10</span>
                        <span class="resumenpedido-descuento">-$131.60</span>
                    </div>
                    <div class="resumenpedido-fila">
                        <span>Envío</span>
                        <span class="resumenpedido-gratis">Gratis</span>
                    </div>

                    <div class="resumenpedido-total">
                        <span class="resumenpedido-total-texto">Total</span>
                        <div class="resumenpedido-total-datos">
                            <p class="resumenpedido-total-precio">$1,184.40</p>
                            <p class="resumenpedido-nota">MXN · IVA incluido</p>
                        </div>
                    </div>

                    <button type="button" class="resumenpedido-btn">Ir a pagar</button>

                    <p class="resumenpedido-seguro"><i class="bi bi-lock"></i> Pago 100% seguro y encriptado</p>

                    <div class="resumenpedido-metodos">
                        <span>Visa</span>
                        <span>Mastercard</span>
                        <span>OXXO</span>
                        <span>SPEI</span>
                        <span>PayPal</span>
                    </div>
                </section>
            </div>
        </section>
    `;
}
