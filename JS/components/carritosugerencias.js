export function renderCarritoSugerencias() {
    return `
        <section class="carritosugerencias-container">
            <h3 class="carritosugerencias-title">También te puede interesar</h3>
            <div class="row g-4">
                
                <!-- Tarjeta 1: Tráiler -->
                <div class="col-12 col-sm-6 col-md-3">
                    <div class="card product-card h-100">
                        <div class="product-card-img-wrapper">
                            <img src="./assets/img/productos/trailer-azul.webp" class="card-img-top" alt="Tráiler azul a escala">
                            <button type="button" class="product-card-fav" aria-label="Agregar a favoritos">
                                <i class="bi bi-heart"></i>
                            </button>
                        </div>
                        <div class="card-body d-flex flex-column justify-content-between">
                            <div>
                                <span class="product-card-category">Modelos a escala</span>
                                <h5 class="product-card-title">Tráiler azul a escala</h5>
                                <div class="product-card-rating">
                                    <span class="text-warning">★</span>
                                    <span class="product-card-score">4.7 (260)</span>
                                </div>
                            </div>
                            <div class="product-card-footer">
                                <span class="product-card-price">$149</span>
                                <button type="button" class="product-card-btn" aria-label="Agregar al carrito">
                                    <i class="bi bi-cart"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Tarjeta 2: Avión -->
                <div class="col-12 col-sm-6 col-md-3">
                    <div class="card product-card h-100">
                        <div class="product-card-img-wrapper">
                            <img src="./assets/img/productos/avion-a340.webp" class="card-img-top" alt="Avión a escala A340">
                            <button type="button" class="product-card-fav" aria-label="Agregar a favoritos">
                                <i class="bi bi-heart"></i>
                            </button>
                        </div>
                        <div class="card-body d-flex flex-column justify-content-between">
                            <div>
                                <span class="product-card-category">Modelos a escala</span>
                                <h5 class="product-card-title">Avión a escala A340</h5>
                                <div class="product-card-rating">
                                    <span class="text-warning">★</span>
                                    <span class="product-card-score">4.7 (98)</span>
                                </div>
                            </div>
                            <div class="product-card-footer">
                                <span class="product-card-price">$329</span>
                                <button type="button" class="product-card-btn" aria-label="Agregar al carrito">
                                    <i class="bi bi-cart"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Tarjeta 3: Zorro -->
                <div class="col-12 col-sm-6 col-md-3">
                    <div class="card product-card h-100">
                        <div class="product-card-img-wrapper">
                            <span class="product-card-badge">Nuevo</span>
                            <img src="./assets/img/productos/zorro-articulado.webp" class="card-img-top" alt="Zorro articulado para auto">
                            <button type="button" class="product-card-fav" aria-label="Agregar a favoritos">
                                <i class="bi bi-heart"></i>
                            </button>
                        </div>
                        <div class="card-body d-flex flex-column justify-content-between">
                            <div>
                                <span class="product-card-category">Figuras articuladas</span>
                                <h5 class="product-card-title">Zorro articulado para auto</h5>
                                <div class="product-card-rating">
                                    <span class="text-warning">★</span>
                                    <span class="product-card-score">4.8 (143)</span>
                                </div>
                            </div>
                            <div class="product-card-footer">
                                <span class="product-card-price">$259</span>
                                <button type="button" class="product-card-btn" aria-label="Agregar al carrito">
                                    <i class="bi bi-cart"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Tarjeta 4: Dragón -->
                <div class="col-12 col-sm-6 col-md-3">
                    <div class="card product-card h-100">
                        <div class="product-card-img-wrapper">
                            <span class="product-card-badge">Nuevo</span>
                            <img src="./assets/img/productos/dragon-azul.webp" class="card-img-top" alt="Dragón azul articulado">
                            <button type="button" class="product-card-fav" aria-label="Agregar a favoritos">
                                <i class="bi bi-heart"></i>
                            </button>
                        </div>
                        <div class="card-body d-flex flex-column justify-content-between">
                            <div>
                                <span class="product-card-category">Figuras articuladas</span>
                                <h5 class="product-card-title">Dragón azul articulado</h5>
                                <div class="product-card-rating">
                                    <span class="text-warning">★</span>
                                    <span class="product-card-score">4.9 (188)</span>
                                </div>
                            </div>
                            <div class="product-card-footer">
                                <span class="product-card-price">$299</span>
                                <button type="button" class="product-card-btn" aria-label="Agregar al carrito">
                                    <i class="bi bi-cart"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

            </div>
        </section>
    `;
}