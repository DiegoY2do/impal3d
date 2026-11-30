export function renderCarritoEncabezado() {
    return `
        <section class="carritoheader-container">
            <nav class="carritoheader-breadcrumb" aria-label="Ruta de navegación">
                <a href="index.html">Inicio</a>
                <span>/</span>
                <span class="carritoheader-actual">Carrito</span>
            </nav>

            <div class="carritoheader-titulo">
                <h1>Tu carrito</h1>
                <p>4 productos</p>
            </div>
        </section>

        <section class="enviogratis-container">
            <div class="enviogratis-icono">
                <i class="bi bi-truck"></i>
            </div>
            <div class="enviogratis-info">
                <p class="enviogratis-titulo">¡Ya tienes envío gratis en este pedido!</p>
                <div class="enviogratis-barra">
                    <div class="enviogratis-progreso"></div>
                </div>
            </div>
            <p class="enviogratis-texto">Envío gratis desde $999 MXN</p>
        </section>
    `;
}
