const teamMembers = [
    {
        name: 'Alejandro Cedeño',
        role: 'Ingeniero electricista',
        image: 'assets/img/team/equipo1.webp',
        position: '50% 25%'
    },
    {
        name: 'Nadia Cedeño',
        role: 'Ingeniera textil',
        image: 'assets/img/team/equipo2.webp',
        position: '50% 30%'
    }
];

export function renderTeam() {
    const members = teamMembers
        .map(member => `
            <article class="team-card">
                <img class="team-foto" src="${member.image}" alt="Retrato de ${member.name}" width="900" height="675" loading="lazy" decoding="async" draggable="false" style="object-position: ${member.position}">
                <div class="team-card-body">
                    <h3>${member.name}</h3>
                    <p>${member.role}</p>
                </div>
            </article>
        `)
        .join('');

    return `
        <section class="team-section" aria-labelledby="team-titulo">
            <div class="container-max">
                <header class="team-heading">
                    <div class="team-heading-titulo">
                        <h2 id="team-titulo">El equipo</h2>
                        <p>Las personas detrás de cada pieza.</p>
                    </div>

                    <div class="team-heading-texto">
                        <p class="team-lead">Con 10 años de experiencia en impresión 3D, Nadia y Alejandro crean juguetes y figuras originales: desde dragones y capibaras hasta miniaturas con tu propio rostro.</p>
                        <p>Trabajamos contigo en todo el proceso, desde tus dibujos o referencias hasta el modelado e impresión final, para que cada pieza refleje tu personalidad. Colores, tamaños y accesorios son totalmente personalizables, con materiales duraderos y ligeros.</p>
                    </div>
                </header>

                <div class="team-grid">
                    ${members}
                </div>
            </div>
        </section>
    `;
}
