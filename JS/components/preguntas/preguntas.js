import { escapar } from '../../core/util.js';

const NUMERO_WHATSAPP = '525641964434';

const whatsapp = (mensaje, texto = 'WhatsApp') =>
    `<a href="https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(mensaje)}" target="_blank" rel="noopener noreferrer">${texto}</a>`;

const categorias = [
    { id: 'todas', nombre: 'Todas las preguntas' },
    { id: 'pedidos', nombre: 'Pedidos y pagos' },
    { id: 'envios', nombre: 'Envíos' },
    { id: 'devoluciones', nombre: 'Devoluciones' },
    { id: 'personalizadas', nombre: 'Piezas personalizadas' },
    { id: 'materiales', nombre: 'Materiales e impresión 3D' },
];

const preguntas = [
    {
        categoria: 'pedidos',
        pregunta: '¿Cómo puedo realizar un pedido?',
        respuesta: `Agrega las piezas que te gusten al carrito y entra a <a href="./carrito.html">tu carrito</a>. Desde ahí continúas a pagar: captura tus datos de contacto y de envío, elige cómo pagar y confirma. Si prefieres que te ayudemos, escríbenos por ${whatsapp('Hola, quiero hacer un pedido en IMP AL3D.')}.`,
    },
    {
        categoria: 'pedidos',
        pregunta: '¿Qué métodos de pago aceptan?',
        respuesta: 'Puedes pagar con tarjeta de crédito o débito, transferencia SPEI o en efectivo en OXXO. Las opciones aparecen en el último paso, antes de confirmar tu compra.',
    },
    {
        categoria: 'pedidos',
        pregunta: '¿Puedo usar un código de descuento?',
        respuesta: 'Sí. Escríbelo en tu carrito o en el resumen del pago y el descuento se aplica al momento. Solo se puede usar un código por pedido.',
    },
    {
        categoria: 'pedidos',
        pregunta: '¿Puedo modificar mi pedido después de realizarlo?',
        respuesta: `Escríbenos por ${whatsapp('Hola, quiero modificar mi pedido.')} lo antes posible y ten a la mano tu número de pedido (empieza con IMP-). Revisamos si todavía es posible hacer el cambio.`,
    },
    {
        categoria: 'envios',
        pregunta: '¿Realizan envíos a todo México?',
        respuesta: 'Puedes capturar direcciones de cualquier estado de la república. Las opciones de envío disponibles aparecen en el segundo paso de tu compra.',
    },
    {
        categoria: 'envios',
        pregunta: '¿Cuánto cuesta el envío?',
        respuesta: `El costo se muestra en el paso de envío, antes de pagar. Cuando tu pedido llega al monto de envío gratis, el envío estándar no tiene costo; en tu carrito ves cuánto te falta.`,
    },
    {
        categoria: 'envios',
        pregunta: '¿Cuánto tarda en llegar mi pedido?',
        respuesta: 'Depende de si la pieza está lista o se fabrica bajo pedido, y del destino. Al elegir el método de envío verás el plazo estimado de cada opción.',
    },
    {
        categoria: 'envios',
        pregunta: '¿Cómo puedo conocer el estado de mi pedido?',
        respuesta: `Escríbenos por ${whatsapp('Hola, quiero saber el estado de mi pedido.')} con tu número de pedido (empieza con IMP-) y te decimos en qué etapa va.`,
    },
    {
        categoria: 'devoluciones',
        pregunta: '¿Puedo solicitar un cambio o devolución?',
        respuesta: `Cada solicitud se revisa según las condiciones de compra y las características de la pieza. <a href="./contacto.html">Contáctanos</a> y te orientamos.`,
    },
    {
        categoria: 'devoluciones',
        pregunta: '¿Qué hago si mi producto llega dañado?',
        respuesta: `Escríbenos por ${whatsapp('Hola, mi pedido llegó dañado.')} y comparte fotografías de la pieza y del empaque para que podamos revisar tu caso.`,
    },
    {
        categoria: 'personalizadas',
        pregunta: '¿Puedo solicitar una pieza personalizada?',
        respuesta: '¡Sí! Cuéntanos tu idea, diseño o referencia desde <a href="./contacto.html">la página de contacto</a> y revisamos las posibilidades de fabricación.',
    },
    {
        categoria: 'personalizadas',
        pregunta: '¿Puedo solicitar un diseño desde cero?',
        respuesta: 'Sí. Compártenos tu propuesta para evaluar si se puede fabricar y qué características necesita la pieza.',
    },
    {
        categoria: 'personalizadas',
        pregunta: '¿Cómo se cotiza una pieza personalizada?',
        respuesta: `El precio y el tiempo dependen del tamaño, el material y el trabajo de diseño o acabado que requiera. Envíanos tu idea por ${whatsapp('Hola, me gustaría cotizar una pieza personalizada.')} o por el formulario de contacto y te damos una cotización.`,
    },
    {
        categoria: 'materiales',
        pregunta: '¿Qué materiales utilizan para imprimir?',
        respuesta: 'Trabajamos con PLA, PLA+ seda, PETG y resina. El material de cada pieza aparece en su ficha; si pides algo personalizado, te ayudamos a elegir el más adecuado.',
    },
    {
        categoria: 'materiales',
        pregunta: '¿Qué diferencia hay entre PLA, PETG y resina?',
        respuesta: 'El PLA es rígido y da buenos acabados, ideal para decoración. El PETG resiste mejor los golpes y la humedad. La resina permite detalles muy finos y superficies lisas, pero la pieza es más frágil.',
    },
    {
        categoria: 'materiales',
        pregunta: '¿Las piezas impresas en 3D son resistentes?',
        respuesta: 'La resistencia depende del material, el diseño y los parámetros de impresión de cada pieza. Si la vas a usar en exteriores o con carga, avísanos para recomendarte la mejor opción.',
    },
];

const ICONOS = {
    buscar: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    cerrar: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    flecha: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
};

const normalizar = (texto) => texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

const sinHtml = (texto) => texto.replace(/<[^>]*>/g, ' ');

const buscable = preguntas.map((item) => normalizar(`${item.pregunta} ${sinHtml(item.respuesta)}`));

export function renderPreguntas() {
    return `
        <section class="faq-hero" aria-labelledby="faq-h1">
            <img src="./assets/img/faq/faq-hero-1.webp" alt="" width="454" height="520" class="faq-hero-imagen faq-hero-imagen--izquierda" aria-hidden="true">
            <img src="./assets/img/faq/faq-hero-2.webp" alt="" width="344" height="520" class="faq-hero-imagen faq-hero-imagen--derecha" aria-hidden="true">

            <div class="faq-hero-contenido">
                <span class="faq-etiqueta">CENTRO DE AYUDA · IMP AL3D</span>

                <h1 id="faq-h1">¿En qué podemos ayudarte?</h1>

                <p>Encuentra respuestas sobre nuestros productos, pedidos y servicios de impresión 3D.</p>

                <form class="faq-buscador" role="search" id="faq-form" aria-label="Buscar preguntas frecuentes">
                    ${ICONOS.buscar}
                    <input type="search" id="faq-search" placeholder="Busca una pregunta..." aria-label="Buscar preguntas frecuentes" autocomplete="off">
                    <button id="faq-clear" type="button" aria-label="Limpiar búsqueda" hidden>${ICONOS.cerrar}</button>
                </form>
            </div>
        </section>

        <section class="faq-contenedor container-max" aria-label="Preguntas frecuentes">
            <div class="faq-layout">

                <nav class="faq-categorias" aria-labelledby="faq-categorias-titulo">
                    <h2 id="faq-categorias-titulo">Categorías</h2>

                    <div class="faq-lista-categorias">
                        ${categorias.map((categoria) => `
                            <button class="faq-categoria" data-categoria="${categoria.id}" type="button" aria-pressed="false">
                                <span>${categoria.nombre}</span>
                                ${ICONOS.flecha}
                            </button>`).join('')}
                    </div>
                </nav>

                <div class="faq-resultados">
                    <div class="faq-resultados-info" aria-live="polite">
                        <h2 id="faq-titulo">Todas las preguntas</h2>
                        <span id="faq-contador"></span>
                    </div>

                    <div id="faq-acordeon" class="faq-acordeon"></div>

                    <p id="faq-vacio" class="faq-vacio" hidden>
                        No encontramos preguntas relacionadas. Prueba con otra palabra o escríbenos y te ayudamos.
                    </p>
                </div>

            </div>
        </section>

        <section class="faq-contacto container-max" aria-labelledby="faq-contacto-titulo">
            <div class="faq-contacto-contenido">
                <span class="faq-etiqueta">ESTAMOS PARA AYUDARTE</span>

                <h2 id="faq-contacto-titulo">¿No encontraste lo que buscabas?</h2>

                <p>Nuestro equipo puede ayudarte con tus dudas y orientarte sobre tu próximo proyecto.</p>

                <div class="faq-contacto-botones">
                    <a href="./contacto.html" class="faq-btn-principal">Ir a contacto</a>

                    <a href="https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent('Hola, tengo una duda sobre IMP AL3D.')}" target="_blank" rel="noopener noreferrer" class="faq-btn-secundario">
                        Escribir por WhatsApp
                    </a>
                </div>
            </div>
        </section>
    `;
}

export function initPreguntas() {
    const formulario = document.querySelector('#faq-form');
    const buscador = document.querySelector('#faq-search');
    const limpiar = document.querySelector('#faq-clear');
    const acordeon = document.querySelector('#faq-acordeon');
    const titulo = document.querySelector('#faq-titulo');
    const contador = document.querySelector('#faq-contador');
    const vacio = document.querySelector('#faq-vacio');
    const botones = document.querySelectorAll('.faq-categoria');

    if (!buscador || !acordeon) return;

    const idsValidos = categorias.map((categoria) => categoria.id);
    const inicial = window.location.hash.slice(1);

    let categoriaActual = idsValidos.includes(inicial) ? inicial : 'todas';
    let busquedaActual = '';

    function pintarCategorias() {
        botones.forEach((boton) => {
            const activa = !busquedaActual && boton.dataset.categoria === categoriaActual;
            boton.classList.toggle('active', activa);
            boton.setAttribute('aria-pressed', String(activa));
        });
    }

    function actualizarPreguntas() {
        const resultados = preguntas.filter((item, indice) => {
            if (busquedaActual) return buscable[indice].includes(busquedaActual);
            return categoriaActual === 'todas' || item.categoria === categoriaActual;
        });

        const nombreCategoria = categorias.find((categoria) => categoria.id === categoriaActual).nombre;

        titulo.textContent = busquedaActual ? `Resultados para “${buscador.value.trim()}”` : nombreCategoria;
        contador.textContent = `${resultados.length} ${resultados.length === 1 ? 'pregunta' : 'preguntas'}`;
        vacio.hidden = resultados.length > 0;
        limpiar.hidden = buscador.value === '';

        acordeon.innerHTML = resultados.map((item, indice) => `
            <article class="faq-item">
                <h3>
                    <button class="faq-pregunta" type="button" id="faq-p-${indice}" aria-expanded="false" aria-controls="faq-r-${indice}">
                        <span>${escapar(item.pregunta)}</span>
                        <span class="faq-icono" aria-hidden="true"></span>
                    </button>
                </h3>

                <div class="faq-respuesta" id="faq-r-${indice}" role="region" aria-labelledby="faq-p-${indice}" hidden>
                    <p>${item.respuesta}</p>
                </div>
            </article>`).join('');

        pintarCategorias();
    }

    acordeon.addEventListener('click', (evento) => {
        const boton = evento.target.closest('.faq-pregunta');
        if (!boton) return;

        const abrir = boton.getAttribute('aria-expanded') !== 'true';

        acordeon.querySelectorAll('.faq-pregunta').forEach((otro) => {
            otro.setAttribute('aria-expanded', 'false');
            document.getElementById(otro.getAttribute('aria-controls')).hidden = true;
        });

        if (abrir) {
            boton.setAttribute('aria-expanded', 'true');
            document.getElementById(boton.getAttribute('aria-controls')).hidden = false;
        }
    });

    botones.forEach((boton) => {
        boton.addEventListener('click', () => {
            categoriaActual = boton.dataset.categoria;
            busquedaActual = '';
            buscador.value = '';

            const hash = categoriaActual === 'todas' ? window.location.pathname + window.location.search : `#${categoriaActual}`;
            history.replaceState(null, '', hash);

            actualizarPreguntas();
        });
    });

    buscador.addEventListener('input', () => {
        busquedaActual = normalizar(buscador.value.trim());
        actualizarPreguntas();
    });

    formulario.addEventListener('submit', (evento) => evento.preventDefault());

    limpiar.addEventListener('click', () => {
        buscador.value = '';
        busquedaActual = '';
        buscador.focus();
        actualizarPreguntas();
    });

    actualizarPreguntas();
}
