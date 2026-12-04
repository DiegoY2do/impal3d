const dos = (numero) => String(numero).padStart(2, '0');

export const fechaIso = (fecha = new Date()) => `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;

export function sumarDias(dias, base = new Date()) {
    const fecha = new Date(base);
    fecha.setDate(fecha.getDate() + dias);
    return fecha;
}

export const fechaRelativa = (dias, base = new Date()) => fechaIso(sumarDias(dias, base));

export function aFecha(valor) {
    if (valor instanceof Date) return valor;
    const texto = String(valor ?? '');
    const solo = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto);
    return solo ? new Date(Number(solo[1]), Number(solo[2]) - 1, Number(solo[3])) : new Date(texto);
}

const corta = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
const conHora = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
const mesDia = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short' });
const larga = new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });

const valida = (fecha) => !Number.isNaN(fecha.getTime());

export const formatoFecha = (valor) => {
    const fecha = aFecha(valor);
    return valida(fecha) ? corta.format(fecha).replace(/\./g, '') : '';
};

export const formatoFechaHora = (valor) => {
    const fecha = aFecha(valor);
    return valida(fecha) ? conHora.format(fecha).replace(/\./g, '') : '';
};

export const formatoMesDia = (valor) => {
    const fecha = aFecha(valor);
    return valida(fecha) ? mesDia.format(fecha).replace(/\./g, '') : '';
};

export const formatoFechaLarga = (valor) => {
    const fecha = aFecha(valor);
    if (!valida(fecha)) return '';
    const texto = larga.format(fecha);
    return texto.charAt(0).toUpperCase() + texto.slice(1);
};

export function haceCuanto(valor, ahora = new Date()) {
    const fecha = aFecha(valor);
    if (!valida(fecha)) return '';
    const minutos = Math.round((ahora - fecha) / 60000);
    if (minutos < 1) return 'justo ahora';
    if (minutos < 60) return `hace ${minutos} min`;
    const horas = Math.round(minutos / 60);
    if (horas < 24) return `hace ${horas} ${horas === 1 ? 'hora' : 'horas'}`;
    const dias = Math.round(horas / 24);
    if (dias < 30) return `hace ${dias} ${dias === 1 ? 'día' : 'días'}`;
    return formatoFecha(fecha);
}