const TALLER = {
    nombre: 'Taller IMP AL3D',
    direccion: ['Utopía Tezontli, San Antonio', 'Iztapalapa, 09900 Ciudad de México, CDMX'],
    horario: 'Lunes a sábado, de 10:00 a 19:00',
    ruta: 'https://www.google.com/maps/dir/?api=1&destination=19.309975,-99.078494',
    mapa: 'https://maps.app.goo.gl/yRexSCVTCf5VjEx47',
    embed: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3765.3646873505704!2d-99.07849431749304!3d19.309975135385574!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x85ce03d4db6ecbb7%3A0x73f7764cb1255d68!2sUtop%C3%ADa%20Tezontli!5e0!3m2!1ses-419!2smx!4v1793024572534!5m2!1ses-419!2smx',
};

const ICONOS = {
    ubicacion: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    horario: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
};

export function renderUbicacion() {
    return `
        <section class="ubicacion" id="ubicacion" aria-labelledby="ubicacion-titulo">
            <div class="container-max">
                <div class="ubicacion-grid">

                    <div class="ubicacion-info">
                        <h2 id="ubicacion-titulo" class="ubicacion-titulo">Visítanos en nuestro taller</h2>
                        <p class="ubicacion-lead">Ven por tu pedido o platícanos tu proyecto en persona.</p>

                        <ul class="ubicacion-datos">
                            <li>
                                <span class="ubicacion-icono">${ICONOS.ubicacion}</span>
                                <address class="ubicacion-texto">
                                    <strong>${TALLER.nombre}</strong>
                                    <span>${TALLER.direccion[0]}</span>
                                    <span>${TALLER.direccion[1]}</span>
                                </address>
                            </li>
                            <li>
                                <span class="ubicacion-icono">${ICONOS.horario}</span>
                                <div class="ubicacion-texto">
                                    <strong>Horario de atención</strong>
                                    <span>${TALLER.horario}</span>
                                </div>
                            </li>
                        </ul>

                        <div class="ubicacion-acciones">
                            <a class="ubicacion-btn" href="${TALLER.ruta}" target="_blank" rel="noopener noreferrer">Cómo llegar <span aria-hidden="true">→</span></a>
                            <a class="ubicacion-link" href="${TALLER.mapa}" target="_blank" rel="noopener noreferrer">Abrir en Google Maps</a>
                        </div>
                    </div>

                    <div class="ubicacion-mapa">
                        <iframe
                            src="${TALLER.embed}"
                            title="Ubicación del taller de IMP AL3D en Google Maps"
                            allowfullscreen
                            loading="lazy"
                            referrerpolicy="strict-origin-when-cross-origin">
                        </iframe>
                    </div>

                </div>
            </div>
        </section>
    `;
}
