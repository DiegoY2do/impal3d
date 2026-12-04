import { leerConfiguracion, guardarConfiguracion, restablecerDemo } from '../../api/admin-demo.js';
import { esCorreoValido, normalizarTelefono } from '../../components/auth/auth-validation.js';
import { icono } from '../components/iconos.js';
import { montarTopbar } from '../components/topbar.js';
import { toast } from '../components/toast.js';
import { esc } from '../components/util.js';
import { recargar } from '../router.js';
import { avisoDemo, campoError, iniciales, limpiarError, mostrarErrores, pillSimple } from './kit.js';

const ROLES = ['Operaciones', 'Soporte', 'Contenido'];
const ROL_PROPIETARIO = 'Propietario';
const MAX_ENVIO = 5000;
const MAX_GRATIS = 100000;

const METODOS_PAGO = [
    { clave: 'card', texto: 'Tarjeta de crédito o débito' },
    { clave: 'transfer', texto: 'Transferencia SPEI' },
    { clave: 'oxxo', texto: 'Pago en OXXO' },
];

const AVISOS = [
    { clave: 'nuevoPedido', texto: 'Cuando entre un pedido nuevo' },
    { clave: 'resenaPendiente', texto: 'Cuando haya una reseña por moderar' },
    { clave: 'stockBajo', texto: 'Cuando un producto llegue a stock bajo' },
];

function campoTexto({ id, nombre, etiqueta, valor, ayuda = '', atributos = '' }) {
    return `
        <div class="pn-campo">
            <label for="${id}">${etiqueta}</label>
            <input class="pn-input" id="${id}" name="${nombre}" autocomplete="off" value="${esc(valor)}" ${atributos}>
            ${ayuda ? `<p class="pn-hint">${ayuda}</p>` : ''}
            ${campoError(nombre)}
        </div>`;
}

function campoDinero({ id, nombre, etiqueta, valor, ayuda = '' }) {
    return `
        <div class="pn-campo">
            <label for="${id}">${etiqueta}</label>
            <div class="pk-prefijo"><span>$</span><input class="pn-input" id="${id}" name="${nombre}" inputmode="numeric" autocomplete="off" value="${esc(valor)}"></div>
            ${ayuda ? `<p class="pn-hint">${ayuda}</p>` : ''}
            ${campoError(nombre)}
        </div>`;
}

const pie = (texto) => `
    <div class="cf-pie">
        <button type="submit" class="pn-btn pn-btn--primario">${esc(texto)}</button>
    </div>`;

const interruptor = ({ nombre, texto, activo }) => `
    <label class="pn-toggle">
        <span>${esc(texto)}</span>
        <input type="checkbox" name="${nombre}" ${activo ? 'checked' : ''}>
        <i></i>
    </label>`;

function tarjetaTienda({ tienda }) {
    return `
        <section class="pn-card cf-tarjeta">
            <div class="pn-card__cab"><h2>Tienda</h2><span class="pk-subtitulo">Datos de contacto</span></div>
            <form class="pk-form" data-form="tienda" novalidate>
                ${campoTexto({ id: 'cf-nombre', nombre: 'nombre', etiqueta: 'Nombre de la tienda', valor: tienda.nombre, atributos: 'maxlength="60"' })}
                ${campoTexto({ id: 'cf-correo', nombre: 'correo', etiqueta: 'Correo de contacto', valor: tienda.correo, atributos: 'type="email" maxlength="120" spellcheck="false"' })}
                <div class="pn-grid-2">
                    ${campoTexto({ id: 'cf-telefono', nombre: 'telefono', etiqueta: 'Teléfono', valor: tienda.telefono, atributos: 'inputmode="tel" maxlength="20"' })}
                    ${campoTexto({ id: 'cf-whatsapp', nombre: 'whatsapp', etiqueta: 'WhatsApp', valor: tienda.whatsapp, atributos: 'inputmode="tel" maxlength="20"' })}
                </div>
                ${pie('Guardar tienda')}
            </form>
        </section>`;
}

function tarjetaEnvios({ envios }) {
    return `
        <section class="pn-card cf-tarjeta">
            <div class="pn-card__cab"><h2>Envíos</h2><span class="pk-subtitulo">Costos en pesos</span></div>
            <form class="pk-form" data-form="envios" novalidate>
                ${campoDinero({ id: 'cf-gratis', nombre: 'gratisDesde', etiqueta: 'Envío gratis desde', valor: envios.gratisDesde, ayuda: 'Escribe 0 si no ofreces envío gratis.' })}
                <div class="pn-grid-2">
                    ${campoDinero({ id: 'cf-estandar', nombre: 'estandar', etiqueta: 'Envío estándar', valor: envios.estandar })}
                    ${campoDinero({ id: 'cf-express', nombre: 'express', etiqueta: 'Envío express', valor: envios.express })}
                </div>
                ${pie('Guardar envíos')}
            </form>
        </section>`;
}

function tarjetaPagos({ pagos }) {
    return `
        <section class="pn-card cf-tarjeta">
            <div class="pn-card__cab"><h2>Métodos de pago</h2><span class="pk-subtitulo">Los que ve el cliente al pagar</span></div>
            <form class="pk-form" data-form="pagos" novalidate>
                <div class="pn-toggles">${METODOS_PAGO.map((metodo) => interruptor({ nombre: metodo.clave, texto: metodo.texto, activo: pagos[metodo.clave] })).join('')}</div>
                ${campoError('pagos')}
                ${pie('Guardar pagos')}
            </form>
        </section>`;
}

function tarjetaAvisos({ avisos }) {
    return `
        <section class="pn-card cf-tarjeta">
            <div class="pn-card__cab"><h2>Avisos por correo</h2><span class="pk-subtitulo">Para ti y tu equipo</span></div>
            <form class="pk-form" data-form="avisos" novalidate>
                ${campoTexto({ id: 'cf-avisos-correo', nombre: 'correo', etiqueta: 'Enviar avisos a', valor: avisos.correo, atributos: 'type="email" maxlength="120" spellcheck="false"' })}
                <div class="pn-toggles">${AVISOS.map((aviso) => interruptor({ nombre: aviso.clave, texto: aviso.texto, activo: avisos[aviso.clave] })).join('')}</div>
                ${pie('Guardar avisos')}
            </form>
        </section>`;
}

function listaEquipo(equipo) {
    return equipo.map((persona) => `
        <li data-id="${persona.id}">
            <span class="pk-avatar" aria-hidden="true">${esc(iniciales(persona.nombre))}</span>
            <div>
                <strong>${esc(persona.nombre)}</strong>
                <small>${esc(persona.correo)}</small>
            </div>
            ${persona.rol === ROL_PROPIETARIO
        ? pillSimple('acento', ROL_PROPIETARIO)
        : `${pillSimple('tenue', persona.rol)}<button type="button" class="pk-icono-btn pk-icono-btn--peligro" data-quitar aria-label="Quitar a ${esc(persona.nombre)} del equipo">${icono('papelera', 16)}</button>`}
        </li>`).join('');
}

function tarjetaEquipo({ equipo }) {
    return `
        <section class="pn-card cf-tarjeta cf-ancho">
            <div class="pn-card__cab"><h2>Equipo</h2><span class="pk-subtitulo">Quién puede entrar al panel</span></div>
            <ul class="cf-equipo" data-equipo>${listaEquipo(equipo)}</ul>
            <form class="pk-form" data-form="equipo" novalidate>
                <div class="cf-fila-equipo">
                    ${campoTexto({ id: 'cf-equipo-nombre', nombre: 'nombre', etiqueta: 'Nombre', valor: '', atributos: 'maxlength="60"' })}
                    ${campoTexto({ id: 'cf-equipo-correo', nombre: 'correo', etiqueta: 'Correo', valor: '', atributos: 'type="email" maxlength="120" spellcheck="false"' })}
                    <div class="pn-campo">
                        <label for="cf-equipo-rol">Rol</label>
                        <select class="pn-input" id="cf-equipo-rol" name="rol">${ROLES.map((rol) => `<option value="${esc(rol)}">${esc(rol)}</option>`).join('')}</select>
                    </div>
                </div>
                <div class="cf-pie">
                    <span class="pn-hint">Con el back conectado, la persona recibiría una invitación por correo.</span>
                    <button type="submit" class="pn-btn pn-btn--primario">Agregar al equipo</button>
                </div>
            </form>
        </section>`;
}

const tarjetaDemostracion = () => `
    <section class="pn-card cf-tarjeta cf-ancho">
        <div class="pn-card__cab"><h2>Datos de demostración</h2></div>
        <p class="pn-hint">Vuelve a dejar pedidos, reseñas, existencias, contenido, configuración y cupones como estaban al empezar. No toca tus productos ni nada fuera de este navegador.</p>
        <div><button type="button" class="pn-btn pn-btn--secundario pk-btn-peligro" data-restablecer>Restablecer datos de demostración</button></div>
    </section>`;

const enteroEnRango = (texto, maximo) => (/^\d{1,6}$/.test(String(texto).trim()) && Number(texto) <= maximo ? Number(texto) : null);

function validarTelefono(texto, errores, campo, nombre) {
    const digitos = normalizarTelefono(texto);
    if (!texto.trim()) return '';
    if (digitos.length !== 10) {
        errores[campo] = `Escribe el ${nombre} a 10 dígitos.`;
        return texto;
    }
    return digitos;
}

export async function montar(contenedor, vigente) {
    const configuracion = await leerConfiguracion();
    if (!vigente()) return;

    montarTopbar({ titulo: 'Configuración', subtitulo: 'Tienda, envíos, pagos y equipo' });

    contenedor.innerHTML = `
        <div class="pk-pila">
            ${avisoDemo('Lo que guardes aquí se queda en este navegador y todavía no cambia la tienda. Con el back conectado, estos valores los leerá el checkout.')}
            <div class="pk-dos-col">
                ${tarjetaTienda(configuracion)}
                ${tarjetaEnvios(configuracion)}
                ${tarjetaPagos(configuracion)}
                ${tarjetaAvisos(configuracion)}
                ${tarjetaEquipo(configuracion)}
                ${tarjetaDemostracion()}
            </div>
        </div>`;

    const raiz = contenedor.firstElementChild;

    async function guardar(form, errores, aplicar, mensaje) {
        mostrarErrores(form, errores);
        if (Object.keys(errores).length) {
            toast('Revisa los campos marcados.', 'error');
            return false;
        }
        aplicar();
        try {
            await guardarConfiguracion(configuracion);
            toast(mensaje);
            return true;
        } catch (error) {
            toast(error.message, 'error');
            return false;
        }
    }

    const guardadores = {
        tienda(form) {
            const errores = {};
            const nombre = form.elements.nombre.value.trim();
            const correo = form.elements.correo.value.trim();
            if (!nombre) errores.nombre = 'Escribe el nombre de la tienda.';
            if (!correo) errores.correo = 'Escribe el correo de contacto.';
            else if (!esCorreoValido(correo)) errores.correo = 'Escribe un correo válido.';
            const telefono = validarTelefono(form.elements.telefono.value, errores, 'telefono', 'teléfono');
            const whatsapp = validarTelefono(form.elements.whatsapp.value, errores, 'whatsapp', 'número de WhatsApp');
            return guardar(form, errores, () => { configuracion.tienda = { nombre, correo, telefono, whatsapp }; }, 'Datos de la tienda guardados.');
        },

        envios(form) {
            const errores = {};
            const gratisDesde = enteroEnRango(form.elements.gratisDesde.value, MAX_GRATIS);
            const estandar = enteroEnRango(form.elements.estandar.value, MAX_ENVIO);
            const express = enteroEnRango(form.elements.express.value, MAX_ENVIO);
            if (gratisDesde === null) errores.gratisDesde = `Escribe un monto entero entre 0 y ${MAX_GRATIS.toLocaleString('es-MX')}.`;
            if (estandar === null) errores.estandar = `Escribe un monto entero entre 0 y ${MAX_ENVIO.toLocaleString('es-MX')}.`;
            if (express === null) errores.express = `Escribe un monto entero entre 0 y ${MAX_ENVIO.toLocaleString('es-MX')}.`;
            if (!errores.estandar && !errores.express && express < estandar) errores.express = 'El envío express debe costar igual o más que el estándar.';
            return guardar(form, errores, () => { configuracion.envios = { gratisDesde, estandar, express }; }, 'Costos de envío guardados.');
        },

        pagos(form) {
            const errores = {};
            const pagos = Object.fromEntries(METODOS_PAGO.map((metodo) => [metodo.clave, form.elements[metodo.clave].checked]));
            if (!Object.values(pagos).some(Boolean)) errores.pagos = 'Deja al menos un método de pago activo.';
            return guardar(form, errores, () => { configuracion.pagos = pagos; }, 'Métodos de pago guardados.');
        },

        avisos(form) {
            const errores = {};
            const correo = form.elements.correo.value.trim();
            const avisos = Object.fromEntries(AVISOS.map((aviso) => [aviso.clave, form.elements[aviso.clave].checked]));
            if (correo && !esCorreoValido(correo)) errores.correo = 'Escribe un correo válido.';
            if (!correo && Object.values(avisos).some(Boolean)) errores.correo = 'Escribe el correo al que llegarán los avisos.';
            return guardar(form, errores, () => { configuracion.avisos = { correo, ...avisos }; }, 'Avisos guardados.');
        },

        async equipo(form) {
            const errores = {};
            const nombre = form.elements.nombre.value.trim();
            const correo = form.elements.correo.value.trim();
            const rol = form.elements.rol.value;
            if (!nombre) errores.nombre = 'Escribe el nombre.';
            if (!correo) errores.correo = 'Escribe el correo.';
            else if (!esCorreoValido(correo)) errores.correo = 'Escribe un correo válido.';
            else if (configuracion.equipo.some((persona) => persona.correo.toLowerCase() === correo.toLowerCase())) errores.correo = 'Esa persona ya está en el equipo.';

            const guardado = await guardar(form, errores, () => {
                configuracion.equipo.push({ id: Math.max(0, ...configuracion.equipo.map((persona) => persona.id)) + 1, nombre, correo, rol });
            }, `${nombre} se agregó al equipo.`);

            if (!guardado) return;
            raiz.querySelector('[data-equipo]').innerHTML = listaEquipo(configuracion.equipo);
            form.reset();
        },
    };

    raiz.addEventListener('submit', (evento) => {
        const guardador = guardadores[evento.target.dataset.form];
        if (!guardador) return;
        evento.preventDefault();
        guardador(evento.target);
    });

    raiz.addEventListener('input', (evento) => {
        limpiarError(evento.target);
        const form = evento.target.closest('[data-form="pagos"]');
        if (form) form.querySelector('[data-error="pagos"]').textContent = '';
    });

    raiz.addEventListener('click', async (evento) => {
        const quitar = evento.target.closest('[data-quitar]');
        if (quitar) {
            const persona = configuracion.equipo.find((candidata) => candidata.id === Number(quitar.closest('[data-id]').dataset.id));
            if (!persona || !confirm(`¿Quitar a ${persona.nombre} del equipo?`)) return;

            const anterior = configuracion.equipo;
            configuracion.equipo = anterior.filter((candidata) => candidata.id !== persona.id);
            try {
                await guardarConfiguracion(configuracion);
            } catch (error) {
                configuracion.equipo = anterior;
                toast(error.message, 'error');
                return;
            }
            raiz.querySelector('[data-equipo]').innerHTML = listaEquipo(configuracion.equipo);
            toast(`${persona.nombre} salió del equipo.`);
            (raiz.querySelector('[data-equipo] [data-quitar]') ?? raiz.querySelector('#cf-equipo-nombre')).focus();
            return;
        }

        if (evento.target.closest('[data-restablecer]')) {
            if (!confirm('¿Restablecer los datos de demostración? Se pierden los cambios que hiciste en pedidos, reseñas, existencias, contenido, configuración y cupones.')) return;
            restablecerDemo();
            toast('Datos de demostración restablecidos.');
            recargar();
        }
    });
}
