import { moneda } from '../../core/util.js';
import { esc } from '../components/util.js';

export const normalizar = (texto) => String(texto ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export const ESTADOS_PEDIDO_UI = {
    pendiente_pago: { texto: 'Pendiente de pago', corto: 'Por pagar', tono: 'aviso' },
    pagado: { texto: 'Pagado', corto: 'Pagados', tono: 'info' },
    en_produccion: { texto: 'En producción', corto: 'En producción', tono: 'acento' },
    enviado: { texto: 'Enviado', corto: 'Enviados', tono: 'cian' },
    entregado: { texto: 'Entregado', corto: 'Entregados', tono: 'ok' },
    cancelado: { texto: 'Cancelado', corto: 'Cancelados', tono: 'peligro' },
};

export const ESTADOS_CUPON_UI = {
    activo: { texto: 'Activo', tono: 'ok' },
    pausado: { texto: 'Pausado', tono: 'tenue' },
    programado: { texto: 'Programado', tono: 'info' },
    vencido: { texto: 'Vencido', tono: 'peligro' },
    agotado: { texto: 'Agotado', tono: 'aviso' },
};

export const METODOS_PAGO_UI = { card: 'Tarjeta', transfer: 'Transferencia SPEI', oxxo: 'OXXO' };

const pill = (tono, texto) => `<span class="pn-pill pn-pill--${tono}">${esc(texto)}</span>`;

export const textoEstadoPedido = (estado) => ESTADOS_PEDIDO_UI[estado]?.texto ?? estado;
export const pillPedido = (estado) => pill(ESTADOS_PEDIDO_UI[estado]?.tono ?? 'tenue', textoEstadoPedido(estado));
export const pillCupon = (estado) => pill(ESTADOS_CUPON_UI[estado]?.tono ?? 'tenue', ESTADOS_CUPON_UI[estado]?.texto ?? estado);
export const pillSimple = pill;

export const iniciales = (nombre) => String(nombre ?? '').trim().split(/\s+/).slice(0, 2).map((parte) => parte[0] ?? '').join('').toUpperCase();

const ESTRELLA = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>';

export function estrellas(valor) {
    const llenas = Math.round(Number(valor) || 0);
    const iconos = Array.from({ length: 5 }, (_, indice) => `<span class="${indice < llenas ? '' : 'is-vacia'}">${ESTRELLA}</span>`).join('');
    return `<span class="pk-estrellas" role="img" aria-label="${llenas} de 5 estrellas">${iconos}</span>`;
}

export const compacto = (valor) => {
    const numero = Number(valor) || 0;
    if (Math.abs(numero) >= 1e6) return `${Number((numero / 1e6).toFixed(1))}M`;
    if (Math.abs(numero) >= 1e4) return `${Number((numero / 1e3).toFixed(1))}K`;
    return numero.toLocaleString('es-MX');
};

export const dineroCompacto = (valor) => (Math.abs(valor) >= 1e5 ? `$${compacto(valor)}` : moneda(valor));

export function calcularDelta(actual, previo) {
    if (!previo) return null;
    const porcentaje = ((actual - previo) / previo) * 100;
    const redondeado = Math.round(porcentaje);
    if (redondeado === 0) return { clase: 'igual', texto: '0%' };
    return { clase: redondeado > 0 ? 'sube' : 'baja', texto: `${redondeado > 0 ? '+' : '−'}${Math.abs(redondeado)}%` };
}

const FLECHAS = {
    sube: '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M5 1l4 7H1z"/></svg>',
    baja: '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M5 9L1 2h8z"/></svg>',
    igual: '',
};

function htmlDelta(delta, neutro = false) {
    const clase = neutro && delta.clase !== 'igual' ? 'neutro' : delta.clase;
    return `<span class="pk-delta is-${clase}">${FLECHAS[delta.clase]}${esc(delta.texto)}</span>`;
}

function sparkline(valores) {
    const ancho = 84;
    const alto = 32;
    const margen = 4;
    const maximo = Math.max(...valores);
    const minimo = Math.min(...valores);
    const rango = maximo - minimo || 1;
    const puntos = valores.map((valor, indice) => [
        margen + (indice * (ancho - margen * 2)) / Math.max(valores.length - 1, 1),
        alto - margen - ((valor - minimo) / rango) * (alto - margen * 2),
    ]);
    const lista = (conjunto) => conjunto.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    const [ultimoX, ultimoY] = puntos[puntos.length - 1];

    return `<svg viewBox="0 0 ${ancho} ${alto}" focusable="false">
        <polyline points="${lista(puntos)}" fill="none" stroke="var(--pn-gris-datos)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        ${puntos.length > 1 ? `<polyline points="${lista(puntos.slice(-2))}" fill="none" stroke="var(--pn-acento)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
        <circle cx="${ultimoX.toFixed(1)}" cy="${ultimoY.toFixed(1)}" r="4" fill="var(--pn-acento)" stroke="#fff" stroke-width="2"/>
    </svg>`;
}

export function kpi({ etiqueta, valor, delta = null, pie = '', tendencia = null, neutro = false }) {
    const detalle = `${delta ? htmlDelta(delta, neutro) : ''}${pie ? `<span>${esc(pie)}</span>` : ''}`;
    return `
        <article class="pk-kpi">
            <p class="pk-kpi__etiqueta">${esc(etiqueta)}</p>
            <div class="pk-kpi__fila">
                <strong class="pk-kpi__valor">${esc(valor)}</strong>
                ${tendencia && tendencia.length > 1 ? `<span class="pk-kpi__tendencia" aria-hidden="true">${sparkline(tendencia)}</span>` : ''}
            </div>
            ${detalle ? `<p class="pk-kpi__pie">${detalle}</p>` : ''}
        </article>`;
}

export const avisoDemo = (texto = 'Todo lo que ves aquí es ficticio y los cambios se guardan solo en este navegador.', titulo = 'Datos de demostración.') => `
    <p class="pk-aviso-demo" role="note"><span><strong>${esc(titulo)}</strong> ${esc(texto)}</span></p>`;

export function segmentos({ opciones, activo, etiqueta, nombre = 'segmento' }) {
    return `
        <div class="pk-segmentos" role="group" aria-label="${esc(etiqueta)}">
            ${opciones.map((opcion) => `<button type="button" class="pk-segmento${String(opcion.valor) === String(activo) ? ' is-activo' : ''}" data-${nombre}="${esc(opcion.valor)}" aria-pressed="${String(opcion.valor) === String(activo)}">${esc(opcion.texto)}</button>`).join('')}
        </div>`;
}

export function chips({ opciones, activo, etiqueta, nombre = 'chip' }) {
    return `
        <div class="pk-chips" role="group" aria-label="${esc(etiqueta)}">
            ${opciones.map((opcion) => `<button type="button" class="pk-chip${String(opcion.valor) === String(activo) ? ' is-activo' : ''}" data-${nombre}="${esc(opcion.valor)}" aria-pressed="${String(opcion.valor) === String(activo)}">${esc(opcion.texto)}${opcion.cantidad === undefined ? '' : ` <small>${opcion.cantidad}</small>`}</button>`).join('')}
        </div>`;
}

function selectorDe(elemento) {
    const atributo = [...elemento.attributes].find((candidato) => candidato.name.startsWith('data-'));
    return atributo ? `[${atributo.name}="${CSS.escape(atributo.value)}"]` : '';
}

export function pintarConFoco(caja, html) {
    const activo = document.activeElement;
    let selector = '';
    if (activo && activo !== caja && caja.contains(activo)) {
        const propio = selectorDe(activo);
        if (propio) {
            let contexto = '';
            for (let ancestro = activo.parentElement; ancestro && ancestro !== caja && !contexto; ancestro = ancestro.parentElement) contexto = selectorDe(ancestro);
            selector = `${contexto} ${propio}`.trim();
        }
    }
    caja.innerHTML = html;
    if (!selector) return;
    const mismo = caja.querySelector(selector);
    const destino = mismo && !mismo.disabled ? mismo : caja.querySelector('button:not([disabled]), input:not([disabled])');
    destino?.focus({ preventScroll: true });
}

export function paginar(lista, pagina, porPagina) {
    const paginas = Math.max(1, Math.ceil(lista.length / porPagina));
    const actual = Math.min(Math.max(1, pagina), paginas);
    const inicio = (actual - 1) * porPagina;
    return {
        items: lista.slice(inicio, inicio + porPagina),
        pagina: actual,
        paginas,
        total: lista.length,
        desde: lista.length ? inicio + 1 : 0,
        hasta: Math.min(inicio + porPagina, lista.length),
    };
}

export function pieTabla(pagina, nombre) {
    if (!pagina.total) return '';
    return `
        <div class="pk-pie-tabla">
            <span>Mostrando ${pagina.desde}–${pagina.hasta} de ${pagina.total} ${esc(nombre)}</span>
            ${pagina.paginas > 1 ? `
            <div class="pk-paginas">
                <button type="button" class="pn-btn pn-btn--secundario pn-btn--sm" data-pagina="anterior" ${pagina.pagina <= 1 ? 'disabled' : ''}>Anterior</button>
                <button type="button" class="pn-btn pn-btn--secundario pn-btn--sm" data-pagina="siguiente" ${pagina.pagina >= pagina.paginas ? 'disabled' : ''}>Siguiente</button>
            </div>` : ''}
        </div>`;
}

export function ranking(items, { formato = (valor) => String(valor) } = {}) {
    const maximo = Math.max(...items.map((item) => item.valor), 0);
    if (!items.length || maximo <= 0) return '<p class="pn-hint">Sin datos en este periodo.</p>';

    return `
        <ol class="pk-ranking">
            ${items.map((item) => `
            <li>
                <span class="pk-ranking__nombre" title="${esc(item.nombre)}">${esc(item.nombre)}</span>
                <span class="pk-ranking__pista"><i style="width:${Math.max((item.valor / maximo) * 100, 0.5).toFixed(1)}%"></i></span>
                <span class="pk-ranking__valor">${esc(formato(item.valor))}${item.nota ? `<small>${esc(item.nota)}</small>` : ''}</span>
            </li>`).join('')}
        </ol>`;
}

export const campoError = (nombre) => `<p class="pn-error" data-error="${nombre}"></p>`;

export function mostrarErrores(form, errores = {}) {
    form.querySelectorAll('[data-error]').forEach((el) => { el.textContent = errores[el.dataset.error] ?? ''; });
    form.querySelectorAll('[name]').forEach((campo) => {
        if (campo.type === 'radio' || campo.type === 'checkbox') return;
        campo.setAttribute('aria-invalid', String(Boolean(errores[campo.name])));
    });
    form.querySelector('[aria-invalid="true"]')?.focus();
}

export function limpiarError(campo) {
    const mensaje = campo.closest('.pn-campo')?.querySelector('[data-error]');
    if (mensaje) mensaje.textContent = '';
    campo.removeAttribute?.('aria-invalid');
}

export function descargarCsv(nombre, encabezados, filas) {
    const celda = (valor) => {
        let texto = String(valor ?? '');
        if (typeof valor === 'string' && /^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;
        return /[",\n\r]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
    };
    const contenido = `\ufeff${[encabezados, ...filas].map((fila) => fila.map(celda).join(',')).join('\r\n')}`;
    const url = URL.createObjectURL(new Blob([contenido], { type: 'text/csv;charset=utf-8' }));
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    document.body.append(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const MARGEN = { arriba: 24, derecha: 10, abajo: 28, izquierda: 52 };
const ALTO_GRAFICA = 236;

function escala(maximo) {
    if (maximo <= 0) return { tope: 1, paso: 1 };
    const crudo = maximo / 4;
    const potencia = 10 ** Math.floor(Math.log10(crudo));
    const fraccion = crudo / potencia;
    const base = fraccion <= 1 ? 1 : fraccion <= 2 ? 2 : fraccion <= 2.5 ? 2.5 : fraccion <= 5 ? 5 : 10;
    const paso = base * potencia;
    return { paso, tope: Math.ceil(maximo / paso - 1e-9) * paso };
}

const etiquetaEje = (valor) => `$${compacto(valor)}`;

function trazoBarra(x, y, ancho, alto) {
    const radio = Math.min(4, ancho / 2, alto);
    const n = (valor) => Number(valor.toFixed(2));
    return `M${n(x)},${n(y + alto)}V${n(y + radio)}Q${n(x)},${n(y)} ${n(x + radio)},${n(y)}H${n(x + ancho - radio)}Q${n(x + ancho)},${n(y)} ${n(x + ancho)},${n(y + radio)}V${n(y + alto)}Z`;
}

export function graficaColumnas(raiz, { titulo, subtitulo = '', datos, encabezados, formatoValor = moneda, vacio = 'Sin datos en este periodo.' }) {
    let actuales = datos;
    let anchoPrevio = 0;
    let altoPrevio = 0;
    let activo = -1;
    let geometria = null;

    raiz.classList.add('pk-grafica');
    raiz.innerHTML = `
        <div class="pk-grafica__cab">
            <div>
                <h2>${esc(titulo)}</h2>
                <p class="pk-subtitulo" data-subtitulo>${esc(subtitulo)}</p>
            </div>
            <div class="pk-segmentos" role="group" aria-label="Forma de ver los datos">
                <button type="button" class="pk-segmento is-activo" data-vista="grafica" aria-pressed="true">Gráfica</button>
                <button type="button" class="pk-segmento" data-vista="tabla" aria-pressed="false">Tabla</button>
            </div>
        </div>
        <div class="pk-grafica__cuerpo" data-cuerpo></div>
        <div class="pk-tabla-datos" data-tabla hidden tabindex="0" role="region" aria-label="Datos de la gráfica"></div>
        <p class="pn-oculto" aria-live="polite" data-vivo></p>`;

    const cuerpo = raiz.querySelector('[data-cuerpo]');
    const tabla = raiz.querySelector('[data-tabla]');
    const vivo = raiz.querySelector('[data-vivo]');

    function pintarTabla() {
        tabla.innerHTML = `
            <table class="pk-tabla">
                <thead><tr>${encabezados.map((texto, indice) => `<th${indice ? ' class="is-num"' : ''}>${esc(texto)}</th>`).join('')}</tr></thead>
                <tbody>${actuales.map((dato) => `<tr><td>${esc(dato.completa ?? dato.etiqueta)}</td><td class="is-num">${esc(formatoValor(dato.valor))}</td>${encabezados.length > 2 ? `<td class="is-num">${esc(dato.extra ?? '')}</td>` : ''}</tr>`).join('')}</tbody>
            </table>`;
    }

    function ocultarTooltip() {
        activo = -1;
        cuerpo.querySelector('.pk-tooltip')?.remove();
        cuerpo.querySelector('.pk-grafica__resalte')?.setAttribute('width', '0');
        cuerpo.querySelectorAll('.pk-grafica__barra.is-activa').forEach((barra) => barra.classList.remove('is-activa'));
    }

    function mostrar(indice, { anunciar = false } = {}) {
        if (!geometria || indice < 0 || indice >= actuales.length) return;
        ocultarTooltip();
        activo = indice;

        const dato = actuales[indice];
        const { izquierda, paso, ancho, altoPlot, arriba, tope } = geometria;
        const centro = izquierda + paso * indice + paso / 2;
        const alturaBarra = (dato.valor / tope) * altoPlot;
        const y = arriba + altoPlot - alturaBarra;

        const resalte = cuerpo.querySelector('.pk-grafica__resalte');
        resalte.setAttribute('x', String(izquierda + paso * indice));
        resalte.setAttribute('width', String(paso));
        cuerpo.querySelector(`[data-indice="${indice}"]`)?.classList.add('is-activa');

        const tip = document.createElement('div');
        tip.className = 'pk-tooltip';
        tip.setAttribute('role', 'presentation');
        const valor = document.createElement('strong');
        valor.textContent = formatoValor(dato.valor);
        const nombre = document.createElement('span');
        nombre.textContent = dato.completa ?? dato.etiqueta;
        tip.append(valor, nombre);
        if (dato.extra) {
            const extra = document.createElement('span');
            extra.textContent = dato.extra;
            tip.append(extra);
        }
        tip.style.left = `${Math.min(Math.max(centro, 70), ancho - 70)}px`;
        tip.style.top = `${Math.max(y, 76) - 8}px`;
        cuerpo.append(tip);

        if (anunciar) vivo.textContent = `${dato.completa ?? dato.etiqueta}: ${formatoValor(dato.valor)}${dato.extra ? `, ${dato.extra}` : ''}`;
    }

    function dibujar() {
        const ancho = Math.floor(cuerpo.clientWidth);
        const alto = Math.max(Math.floor(cuerpo.clientHeight), ALTO_GRAFICA);
        if (!ancho) return;
        anchoPrevio = ancho;
        altoPrevio = alto;
        ocultarTooltip();

        const maximoDato = Math.max(...actuales.map((dato) => dato.valor), 0);
        if (!actuales.length || maximoDato <= 0) {
            geometria = null;
            cuerpo.innerHTML = `<p class="pk-vacio">${esc(vacio)}</p>`;
            return;
        }

        const { paso: pasoEscala, tope } = escala(maximoDato);
        const izquierda = MARGEN.izquierda;
        const arriba = MARGEN.arriba;
        const anchoPlot = Math.max(ancho - izquierda - MARGEN.derecha, 40);
        const altoPlot = alto - arriba - MARGEN.abajo;
        const paso = anchoPlot / actuales.length;
        const grosor = Math.min(24, Math.max(2, paso - 2));
        const base = arriba + altoPlot;

        const marcas = [];
        for (let valor = 0; valor <= tope + 1e-9; valor += pasoEscala) marcas.push(valor);

        const lineas = marcas.map((valor) => {
            const y = (base - (valor / tope) * altoPlot).toFixed(1);
            return `${valor > 0 ? `<line class="pk-grafica__linea" x1="${izquierda}" x2="${ancho - MARGEN.derecha}" y1="${y}" y2="${y}"/>` : ''}<text class="pk-grafica__texto" x="${izquierda - 8}" y="${(Number(y) + 4).toFixed(1)}" text-anchor="end">${esc(etiquetaEje(valor))}</text>`;
        }).join('');

        const barras = actuales.map((dato, indice) => {
            if (dato.valor <= 0) return '';
            const alto = Math.max((dato.valor / tope) * altoPlot, 1);
            const x = izquierda + paso * indice + (paso - grosor) / 2;
            return `<path class="pk-grafica__barra" data-indice="${indice}" d="${trazoBarra(x, base - alto, grosor, alto)}"/>`;
        }).join('');

        const cada = Math.max(1, Math.ceil(64 / paso));
        const etiquetas = actuales.map((dato, indice) => {
            if (indice % cada !== 0 && indice !== actuales.length - 1) return '';
            if (indice !== actuales.length - 1 && actuales.length - 1 - indice < cada / 2) return '';
            const centro = izquierda + paso * indice + paso / 2;
            const alFinal = centro > ancho - 28;
            return `<text class="pk-grafica__texto" x="${(alFinal ? ancho - MARGEN.derecha : centro).toFixed(1)}" y="${base + 18}" text-anchor="${alFinal ? 'end' : 'middle'}">${esc(dato.etiqueta)}</text>`;
        }).join('');

        const indiceMaximo = actuales.reduce((mejor, dato, indice) => (dato.valor > actuales[mejor].valor ? indice : mejor), 0);
        const centroMaximo = izquierda + paso * indiceMaximo + paso / 2;
        const yMaximo = base - (actuales[indiceMaximo].valor / tope) * altoPlot;
        const etiquetaMaximo = `<text class="pk-grafica__valor" x="${Math.min(Math.max(centroMaximo, izquierda + 24), ancho - 30).toFixed(1)}" y="${(yMaximo - 6).toFixed(1)}" text-anchor="middle">${esc(formatoValor(actuales[indiceMaximo].valor))}</text>`;

        geometria = { izquierda, paso, ancho, altoPlot, arriba, tope };

        cuerpo.innerHTML = `
            <svg class="pk-grafica__svg" viewBox="0 0 ${ancho} ${alto}" width="${ancho}" height="${alto}" role="group" aria-label="${esc(`${titulo}. Usa las flechas para recorrer los datos.`)}" tabindex="0">
                <rect class="pk-grafica__resalte" x="0" y="${arriba}" width="0" height="${altoPlot}"/>
                ${lineas}
                <line class="pk-grafica__base" x1="${izquierda}" x2="${ancho - MARGEN.derecha}" y1="${base}" y2="${base}"/>
                ${barras}
                ${etiquetaMaximo}
                ${etiquetas}
            </svg>`;
    }

    cuerpo.addEventListener('pointermove', (evento) => {
        if (!geometria) return;
        const caja = cuerpo.getBoundingClientRect();
        const x = evento.clientX - caja.left - geometria.izquierda;
        const indice = Math.floor(x / geometria.paso);
        if (x < 0 || indice < 0 || indice >= actuales.length) {
            ocultarTooltip();
            return;
        }
        if (indice !== activo) mostrar(indice);
    });
    cuerpo.addEventListener('pointerleave', () => {
        if (document.activeElement?.closest?.('.pk-grafica__svg')) return;
        ocultarTooltip();
    });
    cuerpo.addEventListener('focusin', (evento) => {
        if (!evento.target.matches('.pk-grafica__svg') || !geometria) return;
        mostrar(activo >= 0 ? activo : actuales.length - 1, { anunciar: true });
    });
    cuerpo.addEventListener('focusout', () => ocultarTooltip());
    cuerpo.addEventListener('keydown', (evento) => {
        if (!geometria) return;
        const ultimo = actuales.length - 1;
        const siguiente = {
            ArrowLeft: Math.max(0, (activo < 0 ? ultimo : activo) - 1),
            ArrowRight: Math.min(ultimo, (activo < 0 ? ultimo : activo) + 1),
            Home: 0,
            End: ultimo,
        }[evento.key];
        if (siguiente === undefined) return;
        evento.preventDefault();
        mostrar(siguiente, { anunciar: true });
    });

    raiz.querySelector('.pk-grafica__cab').addEventListener('click', (evento) => {
        const boton = evento.target.closest('[data-vista]');
        if (!boton) return;
        const verTabla = boton.dataset.vista === 'tabla';
        raiz.querySelectorAll('[data-vista]').forEach((candidato) => {
            const esActivo = candidato === boton;
            candidato.classList.toggle('is-activo', esActivo);
            candidato.setAttribute('aria-pressed', String(esActivo));
        });
        cuerpo.hidden = verTabla;
        tabla.hidden = !verTabla;
        if (!verTabla) dibujar();
    });

    const observador = new ResizeObserver(() => {
        if (!raiz.isConnected) {
            observador.disconnect();
            return;
        }
        if (cuerpo.hidden) return;
        const ancho = Math.floor(cuerpo.clientWidth);
        const alto = Math.max(Math.floor(cuerpo.clientHeight), ALTO_GRAFICA);
        if (ancho && (ancho !== anchoPrevio || alto !== altoPrevio)) dibujar();
    });
    observador.observe(cuerpo);

    pintarTabla();
    dibujar();

    return {
        actualizar({ datos: nuevos, subtitulo: nuevoSubtitulo }) {
            actuales = nuevos;
            if (nuevoSubtitulo !== undefined) raiz.querySelector('[data-subtitulo]').textContent = nuevoSubtitulo;
            pintarTabla();
            dibujar();
        },
    };
}
