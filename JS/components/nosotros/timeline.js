const HITOS = [
    {
        anio: '2022',
        titulo: 'Nace la idea',
        texto: 'Todo empezó en casa, en Xaltocan, Tlaxcala, con una impresora 3D y muchas ganas de experimentar. Nadia y Alejandro probaron materiales, colores y modelos, y descubrieron lo que se puede crear capa por capa.',
        datos: ['Una impresora', 'Xaltocan, Tlaxcala'],
    },
    {
        anio: '2023',
        titulo: 'Primeras ventas',
        texto: 'Los primeros pedidos llegaron por recomendación. Cada pieza vendida nos enseñó a cuidar más los acabados y los tiempos de entrega, y a escuchar qué quería ver impreso la gente.',
        datos: ['Por recomendación'],
    },
    {
        anio: '2024',
        titulo: 'Tienda en línea',
        texto: 'Abrimos el catálogo y los envíos a todo el país. Desde entonces cualquiera puede elegir una pieza, personalizar colores, tamaños y accesorios, y recibirla en casa.',
        datos: ['Envíos a todo el país', 'Piezas desde $10'],
    },
    {
        anio: '2025',
        titulo: 'Crece el taller',
        texto: 'Sumamos más impresoras y materiales, y formamos un equipo dedicado al diseño, la impresión y el acabado de cada pedido, para responder más rápido sin perder el detalle.',
        datos: ['Más impresoras', 'Equipo dedicado'],
    },
    {
        anio: 'Hoy',
        titulo: 'Piezas con firma',
        texto: 'Hoy trabajamos con colecciones propias y proyectos personalizados: desde figuras con licencia hasta miniaturas con tu propio rostro, siempre con acabado a mano y hechas en México.',
        datos: ['Colecciones propias', 'Proyectos a tu medida'],
    },
];

function renderDatos(datos) {
    return `<ul class="timeline-datos">${datos.map((dato) => `<li>${dato}</li>`).join('')}</ul>`;
}

function renderHitos() {
    return HITOS.map((hito) => `
                    <li class="timeline-item${hito.anio === 'Hoy' ? ' timeline-item-hoy' : ''}">
                        <span class="timeline-year">${hito.anio}</span>
                        <span class="timeline-dot" aria-hidden="true"></span>
                        <div class="timeline-contenido">
                            <h3>${hito.titulo}</h3>
                            <p>${hito.texto}</p>
                            ${renderDatos(hito.datos)}
                        </div>
                    </li>`).join('');
}

export function renderTimeline() {
    return `
        <section class="historia" aria-labelledby="historia-titulo">
            <div class="container-max">
                <div class="historia-intro">
                    <h2 id="historia-titulo">Nuestra historia</h2>
                    <p class="historia-subtitulo">De una impresora en casa a un taller completo.</p>
                </div>

                <ol class="timeline">${renderHitos()}
                </ol>
            </div>
        </section>
    `;
}

export function initTimeline() {
    const timeline = document.querySelector('.historia .timeline');
    if (!timeline) return;

    const items = [...timeline.querySelectorAll('.timeline-item')];
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion || !('IntersectionObserver' in window)) {
        timeline.style.setProperty('--progreso', `${timeline.offsetHeight}px`);
        items.forEach((item) => item.classList.add('activo'));
        return;
    }

    timeline.classList.add('timeline-js');

    let pendiente = false;

    const actualizar = () => {
        pendiente = false;
        const linea = window.innerHeight * 0.55;
        const caja = timeline.getBoundingClientRect();
        const progreso = Math.min(Math.max(linea - caja.top, 0), caja.height);
        timeline.style.setProperty('--progreso', `${progreso}px`);

        items.forEach((item) => {
            const punto = item.querySelector('.timeline-dot').getBoundingClientRect();
            item.classList.toggle('activo', punto.top + punto.height / 2 <= linea);
        });
    };

    const pedirActualizacion = () => {
        if (pendiente) return;
        pendiente = true;
        requestAnimationFrame(actualizar);
    };

    const observador = new IntersectionObserver(([entrada]) => {
        if (entrada.isIntersecting) {
            window.addEventListener('scroll', pedirActualizacion, { passive: true });
            window.addEventListener('resize', pedirActualizacion);
            pedirActualizacion();
        } else {
            window.removeEventListener('scroll', pedirActualizacion);
            window.removeEventListener('resize', pedirActualizacion);
            pedirActualizacion();
        }
    }, { rootMargin: '200px 0px' });

    observador.observe(timeline);
    actualizar();
}
