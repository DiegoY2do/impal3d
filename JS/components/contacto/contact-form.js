const CONTACTO = {
    telefono: '+52 56 4196 4434',
    telefonoHref: 'tel:+525641964434',
    correo: 'hola@impai3d.com',
    direccion: 'Utopía Tezontli, San Antonio, Iztapalapa, 09900 Ciudad de México, CDMX',
    mapa: 'https://maps.app.goo.gl/yRexSCVTCf5VjEx47',
    horario: 'Lunes a sábado, de 10:00 a 19:00',
    whatsapp: 'https://wa.me/525641964434?text=Hola%2C%20me%20gustar%C3%ADa%20solicitar%20una%20cotizaci%C3%B3n%20en%20IMP%20AL3D.',
    instagram: 'https://www.instagram.com/imp_al3d?srtk=MTI0bGZxc2FrMHVsOQ==',
    facebook: 'https://www.facebook.com/share/1F7bRgmSxr/',
};

const ICONOS = {
    ubicacion: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    correo: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/></svg>',
    horario: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    whatsapp: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.9L2 22l5.27-1.38A9.9 9.9 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.18-1.14l-.3-.18-3.13.82.84-3.05-.2-.31a8.2 8.2 0 1 1 6.97 3.86Zm4.5-6.14c-.25-.12-1.46-.72-1.69-.8-.23-.09-.39-.13-.56.12-.17.25-.64.8-.78.96-.14.17-.29.19-.54.06-.25-.12-1.04-.38-1.98-1.22-.73-.65-1.23-1.46-1.37-1.7-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.15.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.41-.56-.42h-.47c-.17 0-.43.06-.66.31-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.46-.6 1.67-1.18.2-.58.2-1.07.14-1.18-.06-.1-.23-.17-.48-.29Z"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>',
    facebook: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.7c0-.9.3-1.5 1.5-1.5h1.6V4.5c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.2H8v3h2.5V21h3Z"/></svg>',
};

function renderFormulario() {
    return `
            <form id="contactForm" class="contact-form" action="https://formspree.io/f/xdeeelej" method="POST">

                <div class="contact-field">
                    <label for="nombre" class="form-label">Nombre completo</label>
                    <input type="text" class="form-control" id="nombre"
                    name="nombre" placeholder="Tu nombre"
                    autocomplete="name" minlength="3" maxlength="100" required>
                    <div class="invalid-feedback">Ingresa tu nombre completo.</div>
                </div>

                <div class="contact-field">
                    <label for="correo" class="form-label">Correo electrónico</label>
                    <input type="email" class="form-control" id="correo"
                    name="correo" placeholder="tu@correo.com"
                    autocomplete="email" maxlength="150" required>
                    <div class="invalid-feedback">Ingresa un correo electrónico válido.</div>
                </div>

                <div class="contact-field">
                    <label for="telefono" class="form-label">Teléfono</label>
                    <input type="tel" class="form-control" id="telefono"
                    name="telefono" placeholder="55 0000 0000"
                    inputmode="numeric" pattern="[0-9]{10}" minlength="10"
                    maxlength="10" autocomplete="tel-national" required>
                    <div class="invalid-feedback">Ingresa un teléfono de 10 dígitos.</div>
                </div>

                <div class="contact-field">
                    <label for="asunto" class="form-label">Asunto</label>
                    <select class="form-select" id="asunto" name="asunto" required>
                        <option value="" selected disabled>Selecciona un asunto</option>
                        <option value="cotizacion">Cotización de pieza personalizada</option>
                        <option value="pedido">Seguimiento de pedido</option>
                        <option value="informacion">Información general</option>
                    </select>
                    <div class="invalid-feedback">Selecciona un asunto.</div>
                </div>

                <div class="contact-field contact-full">
                    <label for="mensaje" class="form-label">Mensaje</label>
                    <textarea class="form-control" id="mensaje"
                    name="mensaje" rows="5" minlength="10" maxlength="2000"
                    placeholder="Cuéntanos qué necesitas: medidas, material, cantidad..."
                    required></textarea>
                    <div class="invalid-feedback">Escribe un mensaje de al menos 10 caracteres.</div>
                    <p class="contact-ayuda">Para cotizar más rápido incluye medidas, material, cantidad y una imagen de referencia.</p>
                </div>

                <div class="contact-full">
                    <div class="form-check">
                        <input class="form-check-input" type="checkbox"
                        id="privacidad" name="privacidad" required>
                        <label class="form-check-label" for="privacidad">
                            Acepto el
                            <a href="privacidad.html" class="contact-privacy-link">aviso de privacidad</a>
                        </label>
                        <div class="invalid-feedback">Acepta el aviso de privacidad para continuar.</div>
                    </div>
                </div>

                <div class="contact-full contact-envio">
                    <button type="submit" class="btn contact-btn" id="contactSubmit">
                        Enviar mensaje
                    </button>
                    <p class="contact-respuesta">Respondemos en menos de un día hábil.</p>
                </div>

                <div class="contact-full">
                    <div id="contactStatus" class="contact-status"
                    role="status" aria-live="polite" hidden></div>
                </div>

            </form>`;
}

function renderSidebar() {
    return `
        <aside class="contact-sidebar" aria-label="Otras formas de contacto">

            <div class="contact-social-card">
                <h2>¿Prefieres escribirnos directo?</h2>
                <p>Resolvemos dudas y cotizamos por WhatsApp de lunes a sábado.</p>

                <a href="${CONTACTO.whatsapp}" target="_blank" rel="noopener noreferrer" class="contact-whatsapp-btn">
                    ${ICONOS.whatsapp}
                    Abrir WhatsApp
                </a>

                <div class="contact-social-pie">
                    <a href="${CONTACTO.telefonoHref}" class="contact-telefono">${CONTACTO.telefono}</a>
                    <div class="contact-social-buttons">
                        <a href="${CONTACTO.instagram}" aria-label="Instagram de IMP AL3D" target="_blank" rel="noopener noreferrer" class="contact-red">${ICONOS.instagram}</a>
                        <a href="${CONTACTO.facebook}" aria-label="Facebook de IMP AL3D" target="_blank" rel="noopener noreferrer" class="contact-red">${ICONOS.facebook}</a>
                    </div>
                </div>
            </div>

            <ul class="contact-info-list">
                <li>
                    <a href="${CONTACTO.mapa}" target="_blank" rel="noopener noreferrer" class="contact-info-item">
                        <span class="contact-icon">${ICONOS.ubicacion}</span>
                        <span class="contact-info-texto">
                            <strong>Taller y dirección</strong>
                            <span>${CONTACTO.direccion}</span>
                        </span>
                    </a>
                </li>
                <li>
                    <a href="mailto:${CONTACTO.correo}" class="contact-info-item">
                        <span class="contact-icon">${ICONOS.correo}</span>
                        <span class="contact-info-texto">
                            <strong>Correo</strong>
                            <span>${CONTACTO.correo}</span>
                        </span>
                    </a>
                </li>
                <li>
                    <div class="contact-info-item">
                        <span class="contact-icon">${ICONOS.horario}</span>
                        <span class="contact-info-texto">
                            <strong>Horario de atención</strong>
                            <span>${CONTACTO.horario}</span>
                        </span>
                    </div>
                </li>
            </ul>

        </aside>`;
}

export function renderContactForm() {
    return `
<section class="contact-section" aria-labelledby="contacto-titulo">
    <div class="container-max">

        <header class="contact-hero">
            <nav class="contact-breadcrumb" aria-label="Ruta de navegación">
                <a href="index.html">Inicio</a>
                <span aria-hidden="true">/</span>
                <span aria-current="page">Contacto</span>
            </nav>

            <h1 id="contacto-titulo">Hablemos de tu <span class="contact-resalte">próxima pieza</span></h1>
            <p>Cotizaciones, pedidos personalizados, dudas o soporte. Te respondemos en menos de un día hábil.</p>
        </header>

        <div class="contact-layout">

            <div class="contact-card">${renderFormulario()}
            </div>
${renderSidebar()}
        </div>
    </div>
</section>
`;
}
