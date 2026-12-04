import { EN_DESARROLLO } from './cliente.js';
import { fechaRelativa } from '../core/fechas.js';

export const DEMO_ACTIVA = EN_DESARROLLO;

export const USUARIO_DEMO = {
    nombre: 'Ana López',
    correo: 'demo@impal3d.mx',
    telefono: '5512345678',
    passwordHash: 'b7588c7796997f1fc2115555b483ad990738db432ec4be3f5f2fa7ccfd57903b',
};

export const ADMIN_DEMO = {
    nombre: 'Diego Segundo',
    correo: 'admin@impal3d.mx',
    telefono: '',
    rol: 'admin',
    passwordHash: '8122cba12b897aa5546baf90b6c82c9f646f976b3555033cbc5e0b72d4f7a5bc',
};

export const USUARIOS_DEMO = [USUARIO_DEMO, ADMIN_DEMO];

export const DIRECCIONES_USUARIO_DEMO = [
    { id: 1, nombre: 'Casa', calle: 'Calle Durango 123, Depto 4', colonia: 'Roma Norte', codigoPostal: '06700', ciudad: 'Cuauhtémoc', estado: 'Ciudad de México', principal: true },
    { id: 2, nombre: 'Oficina', calle: 'Av. Chapultepec 789, Piso 2', colonia: 'Americana', codigoPostal: '44160', ciudad: 'Guadalajara', estado: 'Jalisco', principal: false },
];

const [casa] = DIRECCIONES_USUARIO_DEMO;

export const DIRECCION_ENTREGA_USUARIO_DEMO = {
    nombre: casa.nombre,
    calle: casa.calle,
    colonia: casa.colonia,
    codigoPostal: casa.codigoPostal,
    ciudad: casa.ciudad,
    estado: casa.estado,
};

export const esUsuarioDemo = (correo) => DEMO_ACTIVA && String(correo).toLowerCase() === USUARIO_DEMO.correo;

export const CUPONES_DEMO = [
    { code: 'BIENVENIDO10', description: 'Descuento de bienvenida', type: 'percent', value: 10, minSubtotal: 0, maxUses: null, uses: 148, startsAt: null, expiresAt: null, active: true },
    { code: 'NAVIDAD15', description: 'Campaña navideña', type: 'percent', value: 15, minSubtotal: 100, maxUses: 200, uses: 64, startsAt: fechaRelativa(-10), expiresAt: fechaRelativa(24), active: true },
    { code: 'AMIGOS50', description: 'Referidos de amigos', type: 'fixed', value: 50, minSubtotal: 150, maxUses: null, uses: 31, startsAt: null, expiresAt: null, active: true },
    { code: 'SORPRESA100', description: 'Lanzamiento de año nuevo', type: 'fixed', value: 100, minSubtotal: 600, maxUses: 80, uses: 0, startsAt: fechaRelativa(14), expiresAt: fechaRelativa(45), active: true },
    { code: 'TALLER10', description: 'Clientes de talleres', type: 'percent', value: 10, minSubtotal: 0, maxUses: null, uses: 12, startsAt: null, expiresAt: null, active: false },
    { code: 'VERANO20', description: 'Venta de verano', type: 'percent', value: 20, minSubtotal: 0, maxUses: 100, uses: 87, startsAt: fechaRelativa(-150), expiresAt: fechaRelativa(-60), active: true },
    { code: 'PRUEBA25', description: 'Cupón de prueba con límite alcanzado', type: 'percent', value: 25, minSubtotal: 0, maxUses: 50, uses: 50, startsAt: null, expiresAt: null, active: true },
];