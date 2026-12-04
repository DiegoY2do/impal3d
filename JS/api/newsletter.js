import { solicitar, usaApi } from './cliente.js';

const URL_EXTERNA = ['localhost', '127.0.0.1'].includes(location.hostname)
    ? 'http://localhost:3000'
    : 'https://moccasin-cattle-140361.hostingersite.com';

export async function suscribir(email) {
    if (usaApi('newsletter')) {
        await solicitar('POST', '/subscribe', { email });
        return;
    }

    const respuesta = await fetch(`${URL_EXTERNA}/api/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
    });

    if (!respuesta.ok) throw new Error('No se pudo suscribir');
}
