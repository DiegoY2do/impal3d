const CLAVE = 'impal3d-favoritos';

function leer() {
    try {
        return new Set((JSON.parse(localStorage.getItem(CLAVE)) ?? []).map(String));
    } catch {
        return new Set();
    }
}

export const listarFavoritos = () => [...leer()];

export const esFavorito = (id) => leer().has(String(id));

export function alternarFavorito(id) {
    const favoritos = leer();
    const clave = String(id);
    const activo = !favoritos.has(clave);

    if (activo) favoritos.add(clave);
    else favoritos.delete(clave);

    try {
        localStorage.setItem(CLAVE, JSON.stringify([...favoritos]));
    } catch {}

    document.dispatchEvent(new CustomEvent('favoritos:cambio', { detail: { id: clave, activo, total: favoritos.size } }));
    return activo;
}
