const LICENCIAS = [
    { nombre: 'Disney', src: 'assets/img/licencias/disney.svg' },
    { nombre: 'Marvel', src: 'assets/img/licencias/marvel.svg' },
    { nombre: 'Pokémon', src: 'assets/img/licencias/pokemon.svg' },
    { nombre: 'Nintendo', src: 'assets/img/licencias/nintendo.svg' },
    { nombre: 'Minecraft', src: 'assets/img/licencias/minecraft.svg' },
];

function grupo(licencias, oculto) {
    return `
        <div class="brands-grupo"${oculto ? ' aria-hidden="true"' : ''}>
            ${licencias
                .map(
                    (l) => `
                <span class="brands-item">
                    <img class="brands-logo" src="${l.src}" alt="${oculto ? '' : l.nombre}" height="56" loading="lazy" decoding="async">
                </span>`
                )
                .join('')}
        </div>
    `;
}

export function renderBrands(licencias = LICENCIAS) {
    return `
        <section class="brands-container" aria-label="Licencias de nuestro catálogo">
            <div class="brands-marquee">
                <div class="brands-track">
                    ${grupo(licencias, false)}
                    ${grupo(licencias, true)}
                    ${grupo(licencias, true)}
                    ${grupo(licencias, true)}
                </div>
            </div>
        </section>
    `;
}
