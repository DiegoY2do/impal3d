import { solicitar, usaApi } from './cliente.js';

export async function enviarContacto(formulario) {
    if (usaApi('contacto')) {
        const datos = new FormData(formulario);
        const texto = (clave) => String(datos.get(clave) ?? '').trim();

        await solicitar('POST', '/contacto', {
            nombre: texto('nombre'),
            correo: texto('correo'),
            telefono: texto('telefono'),
            asunto: texto('asunto'),
            mensaje: texto('mensaje'),
            aceptaPrivacidad: datos.get('privacidad') !== null,
        });
        return;
    }

    const respuesta = await fetch(formulario.action, {
        method: 'POST',
        body: new FormData(formulario),
        headers: { Accept: 'application/json' },
    });

    if (!respuesta.ok) throw new Error('Error al enviar el formulario');
}
