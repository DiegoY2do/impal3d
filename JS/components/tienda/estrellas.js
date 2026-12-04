export function renderEstrellas(calificacion) {
    const llenas = Math.max(0, Math.min(5, Math.round(Number(calificacion) || 0)));
    return `<span aria-hidden="true">${'★'.repeat(llenas)}<span class="estrella-vacia">${'★'.repeat(5 - llenas)}</span></span>`;
}

export const textoResenas = (total) => `${total} ${total === 1 ? 'reseña' : 'reseñas'}`;
