const PATRON_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const esCorreoValido = (correo) => PATRON_CORREO.test(correo);

export const esContrasenaValida = (contrasena) =>
    contrasena.length >= 8 && /[A-Z]/.test(contrasena) && /\d/.test(contrasena);

export function normalizarTelefono(telefono) {
    const digitos = telefono.replace(/\D/g, '');
    return digitos.length === 12 && digitos.startsWith('52') ? digitos.slice(2) : digitos;
}

export function validarRegistro({ nombre, correo, telefono, contrasena, confirmacion, terminos }) {
    const errores = [];

    if (!nombre.trim()) {
        errores.push({ campo: 'nombre', mensaje: 'Escribe tu nombre completo.' });
    }
    if (!esCorreoValido(correo)) {
        errores.push({ campo: 'correo', mensaje: 'Escribe un correo electrónico válido.' });
    }
    if (!/^\d{10}$/.test(normalizarTelefono(telefono))) {
        errores.push({ campo: 'telefono', mensaje: 'Escribe un teléfono válido de 10 dígitos, con código de país opcional.' });
    }
    if (!esContrasenaValida(contrasena)) {
        errores.push({ campo: 'contrasena', mensaje: 'La contraseña debe tener 8 caracteres, una mayúscula y un número.' });
    }
    if (contrasena !== confirmacion) {
        errores.push({ campo: 'confirmacion', mensaje: 'Las contraseñas no coinciden.' });
    }
    if (!terminos) {
        errores.push({ campo: 'terminos', mensaje: 'Debes aceptar los términos y el aviso de privacidad.' });
    }

    return errores;
}

export function validarInicioSesion({ correo, contrasena }) {
    const faltantes = [];
    if (!correo) faltantes.push('correo');
    if (!contrasena) faltantes.push('contrasena');

    if (faltantes.length) {
        return faltantes.map((campo) => ({ campo, mensaje: 'Escribe tu correo y contraseña.' }));
    }
    return esCorreoValido(correo) ? [] : [{ campo: 'correo', mensaje: 'Escribe un correo electrónico válido.' }];
}

export function validarRecuperacion({ correo }) {
    return esCorreoValido(correo) ? [] : [{ campo: 'correo', mensaje: 'Escribe un correo electrónico válido.' }];
}
