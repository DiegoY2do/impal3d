export { escapar as esc } from '../../core/util.js';

const formatoMXN = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 0, maximumFractionDigits: 2 });
export const dinero = (n) => formatoMXN.format(Number(n) || 0);
