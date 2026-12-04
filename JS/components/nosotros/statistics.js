export function renderStatics(){
    return `
        <section class="statics-container" aria-label="Nuestras cifras">
            <div class="container-max">
                <div class="statistics-cards">
                    <div class="statistics-card">
                        <p class="number-statistics">+ <span class="counter" data-target="12000">0</span></p>
                        <p class="statistics-label">Piezas impresas</p>
                    </div>
                    <div class="statistics-card">
                        <p class="number-statistics">+ <span class="counter" data-target="4800">0</span></p>
                        <p class="statistics-label">Clientes satisfechos</p>
                    </div>
                    <div class="statistics-card">
                        <p class="number-statistics">+ <span class="counter" data-target="10">0</span></p>
                        <p class="statistics-label">Impresoras</p>
                    </div>
                    <div class="statistics-card">
                        <p class="number-statistics"><span class="counter" data-target="4.95" data-decimals="2">0</span><span class="statistics-sobre"> / 5</span></p>
                        <p class="statistics-label">Calificación promedio</p>
                    </div>
                </div>
            </div>
        </section>
    `;
}

function formatValue(el, value) {
    const decimals = Number(el.dataset.decimals || 0);
    return value.toLocaleString('es-MX', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
    });
}

function animateCounter(el) {
    const target = Number(el.dataset.target);
    const duration = 2000;
    const startTime = performance.now();

    function update(now) {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = formatValue(el, eased * target);

        if (progress < 1) {
            requestAnimationFrame(update);
        } else {
            el.textContent = formatValue(el, target);
        }
    }

    requestAnimationFrame(update);
}

export function initStatics() {
    const counters = document.querySelectorAll('.statistics-card .counter');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion || !('IntersectionObserver' in window)) {
        counters.forEach((counter) => {
            counter.textContent = formatValue(counter, Number(counter.dataset.target));
        });
        return;
    }

    const observer = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                animateCounter(entry.target);
                obs.unobserve(entry.target);
            }
        });
    }, { threshold: 0.5 });

    counters.forEach(counter => observer.observe(counter));
}
