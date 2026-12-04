const WHATSAPP = 'https://api.whatsapp.com/send/?phone=525641964434&text=Hola%2C+me+gustar%C3%ADa+solicitar+una+cotizaci%C3%B3n+en+IMP+AL3D.&type=phone_number&app_absent=0';

const FOTOS = [
    { src: 'assets/img/about/piezas-mascotas.webp', alt: 'Perros y un gato impresos en 3D, en colores marrón, negro y blanco', ancho: 1200, alto: 1200 },
    { src: 'assets/img/about/impresion-en-proceso.webp', alt: 'Impresora 3D fabricando una pieza amarilla capa por capa', ancho: 1200, alto: 800 },
    { src: 'assets/img/about/piezas-impresas.webp', alt: 'Mesa con figuras, jarrones y accesorios impresos en 3D de distintos colores', ancho: 1200, alto: 674 },
    { src: 'assets/img/about/pinguino.webp', alt: 'Pingüino de colores negro, blanco y naranja impreso en 3D', ancho: 687, alto: 1031 },
];

function renderFoto(foto, indice) {
    return `
    <li class="about-mosaico-item about-mosaico-item-${indice + 1}">
        <img src="${foto.src}" alt="${foto.alt}" width="${foto.ancho}" height="${foto.alto}" ${indice === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" draggable="false" onerror="this.remove()">
    </li>`;
}

export function renderAboutHero() {
    return `
    <section class="hero-about" aria-labelledby="hero-about-titulo">
        <div class="container-max">
            <div class="about-cabecera">
                <div class="about-text">
                    <span class="badge-morado">Sobre nosotros</span>
                    <h1 id="hero-about-titulo">Hacemos <span class="about-resalte">tangible</span> lo que imaginas.</h1>
                </div>

                <div class="about-apoyo">
                    <p class="about-lead">Imp al3D nace en Xaltocan, Tlaxcala, de la mano de los hermanos Nadia y Alejandro Cedeño.</p>
                    <div class="container-btn">
                        <a class="btn-primary" href="productos.html">Ver productos</a>
                        <a class="btn-secundary" href="${WHATSAPP}" target="_blank" rel="noopener noreferrer">Hablemos</a>
                    </div>
                </div>
            </div>

            <div class="about-galeria">
                <ul class="about-mosaico">${FOTOS.map(renderFoto).join('')}</ul>

            </div>
        </div>
    </section>
    `;
}
