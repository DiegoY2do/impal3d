import { icono } from './iconos.js';
import { esc } from './util.js';

const FOCO = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const FONDO = ['.panel-sidebar', '.panel-main'];

let abierto = null;

const enfocables = (raiz) => [...raiz.querySelectorAll(FOCO)].filter((el) => !el.hidden && el.offsetParent !== null);

export function cerrarCajon() {
    abierto?.cerrar();
}

export function abrirCajon({ titulo, subtitulo = '', contenido = '', pie = '', ancho = false, alCerrar, volverA }) {
    abierto?.cerrar();

    const origen = document.activeElement;
    const capa = document.createElement('div');
    capa.className = 'pk-cajon-capa';
    capa.innerHTML = `
        <div class="pk-cajon-fondo" data-cajon-cerrar></div>
        <div class="pk-cajon${ancho ? ' pk-cajon--ancho' : ''}" role="dialog" aria-modal="true" aria-labelledby="pk-cajon-titulo" tabindex="-1">
            <header class="pk-cajon__cab">
                <div>
                    <h2 id="pk-cajon-titulo">${esc(titulo)}</h2>
                    <p data-cajon-subtitulo ${subtitulo ? '' : 'hidden'}>${esc(subtitulo)}</p>
                </div>
                <button type="button" class="pk-icono-btn" data-cajon-cerrar aria-label="Cerrar">${icono('x', 20)}</button>
            </header>
            <div class="pk-cajon__cuerpo" data-cajon-cuerpo>${contenido}</div>
            <footer class="pk-cajon__pie" data-cajon-pie ${pie ? '' : 'hidden'}>${pie}</footer>
        </div>`;

    document.body.append(capa);
    document.body.classList.add('pk-sin-scroll');
    FONDO.forEach((selector) => document.querySelector(selector)?.setAttribute('inert', ''));

    const panel = capa.querySelector('.pk-cajon');
    let cerrado = false;

    const alTeclear = (evento) => {
        if (evento.key === 'Escape') {
            evento.preventDefault();
            controlador.cerrar();
            return;
        }
        if (evento.key !== 'Tab') return;
        const lista = enfocables(panel);
        if (!lista.length) {
            evento.preventDefault();
            panel.focus();
            return;
        }
        const primero = lista[0];
        const ultimo = lista[lista.length - 1];
        if (evento.shiftKey && (document.activeElement === primero || document.activeElement === panel)) {
            evento.preventDefault();
            ultimo.focus();
        } else if (!evento.shiftKey && document.activeElement === ultimo) {
            evento.preventDefault();
            primero.focus();
        }
    };

    const alCambiarRuta = () => controlador.cerrar();

    capa.addEventListener('click', (evento) => {
        if (evento.target.closest('[data-cajon-cerrar]')) controlador.cerrar();
    });
    document.addEventListener('keydown', alTeclear);
    window.addEventListener('hashchange', alCambiarRuta);

    const controlador = {
        raiz: capa,
        panel,
        cuerpo: capa.querySelector('[data-cajon-cuerpo]'),
        pie: capa.querySelector('[data-cajon-pie]'),
        titulo(texto, detalle = '') {
            capa.querySelector('#pk-cajon-titulo').textContent = texto;
            const sub = capa.querySelector('[data-cajon-subtitulo]');
            sub.textContent = detalle;
            sub.hidden = !detalle;
        },
        enfocarPrimero() {
            (enfocables(controlador.cuerpo)[0] ?? panel).focus();
        },
        cerrar() {
            if (cerrado) return;
            cerrado = true;
            document.removeEventListener('keydown', alTeclear);
            window.removeEventListener('hashchange', alCambiarRuta);
            capa.classList.remove('is-abierto');
            FONDO.forEach((selector) => document.querySelector(selector)?.removeAttribute('inert'));
            document.body.classList.remove('pk-sin-scroll');
            if (abierto === controlador) abierto = null;
            const quitar = () => capa.remove();
            setTimeout(quitar, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 230);
            const destino = origen && origen.isConnected ? origen : volverA?.();
            if (destino && typeof destino.focus === 'function') destino.focus();
            alCerrar?.();
        },
    };

    abierto = controlador;
    requestAnimationFrame(() => {
        if (cerrado) return;
        capa.classList.add('is-abierto');
        controlador.enfocarPrimero();
    });

    return controlador;
}