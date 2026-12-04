const PASOS = [
    { titulo: 'Diseño', texto: 'Revisamos cada modelo para que sea imprimible y se vea bien.' },
    { titulo: 'Impresión', texto: 'Imprimimos con la altura de cada capa ideal para cada pieza.' },
    { titulo: 'Acabado', texto: 'Retiramos soportes, lijamos y corregimos los detalles a mano.' },
    { titulo: 'Revisión', texto: 'Revisamos cada pieza terminada antes de empacarla, para que llegue como la pediste.' },
];

function renderPasos() {
    return PASOS.map((paso, indice) => `
                    <li class="compromiso-card" style="--nivel:${indice + 1}">
                        <span class="compromiso-numero" aria-hidden="true">0${indice + 1}</span>
                        <div class="compromiso-texto">
                            <h3>${paso.titulo}</h3>
                            <p>${paso.texto}</p>
                        </div>
                    </li>`).join('');
}

export function renderCompromiso() {
    return `
        <section class="compromiso-container" aria-labelledby="compromiso-titulo">
            <div class="container-max">
                <header class="compromiso-heading">
                    <h2 id="compromiso-titulo" class="compromiso-title">Nuestro compromiso de calidad</h2>
                    <p>Cuatro pasos que cumplimos con cada pedido.</p>
                </header>

                <ol class="compromiso-cards">${renderPasos()}
                </ol>
            </div>
        </section>
    `;
}
