const REEMPLAZOS = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const escapar = (texto) => String(texto ?? '').replace(/[&<>"']/g, (caracter) => REEMPLAZOS[caracter]);

export const formatoPrecio = new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    maximumFractionDigits: 0,
});

const conDecimales = new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

export const moneda = (valor) => (Number.isInteger(valor) ? formatoPrecio : conDecimales).format(valor);
