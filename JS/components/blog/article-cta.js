const WHATSAPP_URL = 'https://api.whatsapp.com/send/?phone=525641964434';

export function renderArticleCta() {
    return `
        <section class="article-cta container-max" aria-labelledby="article-cta-title">
            <div class="article-cta-card">
                <h2 id="article-cta-title">¿Tienes una pieza en mente?</h2>
                <p>Cuéntanos qué necesitas por WhatsApp o desde el formulario de contacto y te cotizamos.</p>
                <div class="container-btn">
                    <a class="btn-primary" href="${WHATSAPP_URL}" target="_blank" rel="noopener noreferrer">Cotizar por WhatsApp</a>
                    <a class="btn-secundary" href="productos.html">Ver productos</a>
                </div>
            </div>
        </section>
    `;
}