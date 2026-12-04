import { ErrorApi } from '../../api/cliente.js';
import { ESTADOS_RESENA, leerResenas, moderarResena } from '../../api/admin-demo.js';
import { formatoFecha } from '../../core/fechas.js';
import { montarTopbar } from '../components/topbar.js';
import { toast } from '../components/toast.js';
import { esc } from '../components/util.js';
import { avisoDemo, campoError, chips, estrellas, kpi, normalizar, paginar, pieTabla, pillSimple, pintarConFoco } from './kit.js';

const POR_PAGINA = 8;
const MAX_RESPUESTA = 500;

const ESTADOS_UI = {
    pendiente: { texto: 'Por moderar', tono: 'aviso' },
    publicada: { texto: 'Publicada', tono: 'ok' },
    oculta: { texto: 'Oculta', tono: 'tenue' },
};

const FILTROS = [
    { valor: 'pendiente', texto: 'Por moderar' },
    { valor: 'publicada', texto: 'Publicadas' },
    { valor: 'oculta', texto: 'Ocultas' },
    { valor: 'todas', texto: 'Todas' },
];

const promedio = (lista) => (lista.length ? lista.reduce((suma, resena) => suma + resena.calificacion, 0) / lista.length : 0);

function miniatura(resena) {
    return resena.productoImagen
        ? `<img class="pk-miniatura" src="${esc(resena.productoImagen)}" alt="" width="44" height="44" loading="lazy">`
        : '<span class="pk-miniatura" aria-hidden="true"></span>';
}

function acciones(resena) {
    const cambiarEstado = resena.estado === 'publicada'
        ? '<button type="button" class="pn-btn pn-btn--secundario pn-btn--sm" data-accion-resena="ocultar">Ocultar</button>'
        : '<button type="button" class="pn-btn pn-btn--primario pn-btn--sm" data-accion-resena="publicar">Publicar</button>';
    const responder = `<button type="button" class="pn-btn pn-btn--secundario pn-btn--sm" data-accion-resena="responder">${resena.respuesta ? 'Editar respuesta' : 'Responder'}</button>`;
    return `<div class="pk-acciones-fila">${cambiarEstado}${responder}</div>`;
}

function formularioRespuesta(resena) {
    return `
        <form class="rs-formulario" data-respuesta novalidate>
            <div class="pn-campo">
                <label for="rs-respuesta-${resena.id}">Tu respuesta pública</label>
                <textarea class="pn-input" id="rs-respuesta-${resena.id}" name="respuesta" maxlength="${MAX_RESPUESTA}" placeholder="Agradece o aclara lo que comentó la persona.">${esc(resena.respuesta)}</textarea>
                <div class="pn-pie-campo"><span class="pn-hint">Se muestra debajo de la reseña cuando está publicada.</span><span class="pn-contador" data-contador>${resena.respuesta.length}/${MAX_RESPUESTA}</span></div>
                ${campoError('respuesta')}
            </div>
            <div class="pk-acciones-fila">
                <button type="submit" class="pn-btn pn-btn--primario pn-btn--sm">Guardar respuesta</button>
                <button type="button" class="pn-btn pn-btn--secundario pn-btn--sm" data-accion-resena="cancelar">Cancelar</button>
            </div>
        </form>`;
}

function item(resena, editando) {
    const estadoUi = ESTADOS_UI[resena.estado];
    return `
        <li class="rs-item" data-id="${resena.id}">
            <div class="rs-item__cab">
                <div class="pk-producto">
                    ${miniatura(resena)}
                    <div class="pk-celda-doble">
                        <strong>${esc(resena.productoNombre)}</strong>
                        ${estrellas(resena.calificacion)}
                    </div>
                </div>
                ${pillSimple(estadoUi.tono, estadoUi.texto)}
            </div>
            <div class="rs-item__meta">
                <span>${esc(resena.autor)}</span>
                <span>${esc(resena.correo)}</span>
                <span>${esc(formatoFecha(resena.fecha))}</span>
            </div>
            <p class="rs-item__texto">${esc(resena.comentario)}</p>
            ${resena.respuesta && !editando ? `<div class="rs-respuesta"><strong>Respuesta de IMP AL3D</strong>${esc(resena.respuesta)}</div>` : ''}
            ${editando ? formularioRespuesta(resena) : acciones(resena)}
        </li>`;
}

export async function montar(contenedor, vigente, parametros = new URLSearchParams()) {
    const resenas = await leerResenas();
    if (!vigente()) return;

    const inicial = parametros.get('estado');
    const pendientes = resenas.filter((resena) => resena.estado === 'pendiente').length;
    const estado = {
        filtro: ESTADOS_RESENA.includes(inicial) ? inicial : pendientes ? 'pendiente' : 'todas',
        producto: 'todos',
        busqueda: '',
        pagina: 1,
        editando: null,
    };

    const productos = [...new Map(resenas.map((resena) => [resena.productoId, resena.productoNombre])).entries()]
        .sort((a, b) => a[1].localeCompare(b[1], 'es'));

    contenedor.innerHTML = `
        <div class="pk-pila">
            ${avisoDemo('Las reseñas son ficticias. Publicar, ocultar y responder se guarda solo en este navegador y no cambia las reseñas de la tienda.')}
            <div class="pk-kpis" data-kpis></div>
            <section class="pn-card pk-card-tabla">
                <div class="pk-barra">
                    <input type="search" class="pn-input pk-buscar" placeholder="Buscar por comentario o autor" aria-label="Buscar reseñas" data-buscar>
                    <select class="pn-input pk-select" aria-label="Filtrar por producto" data-producto>
                        <option value="todos">Todos los productos</option>
                        ${productos.map(([id, nombre]) => `<option value="${id}">${esc(nombre)}</option>`).join('')}
                    </select>
                </div>
                <div class="pk-barra" data-chips></div>
                <div data-lista></div>
                <div data-pie></div>
            </section>
            <p class="pn-oculto" aria-live="polite" data-vivo></p>
        </div>`;

    const raiz = contenedor.firstElementChild;
    const cajaKpis = contenedor.querySelector('[data-kpis]');
    const cajaChips = contenedor.querySelector('[data-chips]');
    const cajaLista = contenedor.querySelector('[data-lista]');
    const cajaPie = contenedor.querySelector('[data-pie]');
    const vivo = contenedor.querySelector('[data-vivo]');

    const buscadas = () => {
        const termino = normalizar(estado.busqueda.trim());
        return resenas.filter((resena) => (estado.producto === 'todos' || String(resena.productoId) === estado.producto)
            && (!termino || normalizar(`${resena.comentario} ${resena.autor} ${resena.productoNombre}`).includes(termino)));
    };

    function pintarTopbar() {
        const porModerar = resenas.filter((resena) => resena.estado === 'pendiente').length;
        montarTopbar({ titulo: 'Reseñas', subtitulo: `${resenas.length} reseñas · ${porModerar} por moderar` });
    }

    function pintarKpis() {
        const publicadas = resenas.filter((resena) => resena.estado === 'publicada');
        const nota = promedio(publicadas);
        cajaKpis.innerHTML = [
            kpi({ etiqueta: 'Calificación promedio', valor: nota ? nota.toFixed(1).replace('.', ',') : '—', pie: `de ${publicadas.length} publicadas` }),
            kpi({ etiqueta: 'Publicadas', valor: String(publicadas.length), pie: 'visibles en la tienda' }),
            kpi({ etiqueta: 'Por moderar', valor: String(resenas.filter((resena) => resena.estado === 'pendiente').length), pie: 'esperan tu decisión' }),
            kpi({ etiqueta: 'Ocultas', valor: String(resenas.filter((resena) => resena.estado === 'oculta').length), pie: 'no se muestran' }),
        ].join('');
    }

    function pintarChips() {
        const lista = buscadas();
        pintarConFoco(cajaChips, chips({
            etiqueta: 'Filtrar por estado',
            activo: estado.filtro,
            nombre: 'filtro',
            opciones: FILTROS.map((filtro) => ({
                ...filtro,
                cantidad: filtro.valor === 'todas' ? lista.length : lista.filter((resena) => resena.estado === filtro.valor).length,
            })),
        }));
    }

    function pintarLista() {
        const lista = buscadas().filter((resena) => estado.filtro === 'todas' || resena.estado === estado.filtro);
        const pagina = paginar(lista, estado.pagina, POR_PAGINA);
        estado.pagina = pagina.pagina;

        if (!lista.length) {
            cajaLista.innerHTML = `<div class="pk-vacio"><strong>${estado.filtro === 'pendiente' ? 'No tienes reseñas por moderar' : 'No hay reseñas que coincidan'}</strong>${estado.filtro === 'pendiente' ? 'Cuando llegue una nueva, aparecerá aquí.' : 'Cambia el estado, el producto o la búsqueda.'}</div>`;
            cajaPie.innerHTML = '';
            return;
        }

        cajaLista.innerHTML = `<ul class="rs-lista">${pagina.items.map((resena) => item(resena, resena.id === estado.editando)).join('')}</ul>`;
        pintarConFoco(cajaPie, pieTabla(pagina, 'reseñas'));
    }

    function pintarTodo() {
        pintarTopbar();
        pintarKpis();
        pintarChips();
        pintarLista();
    }

    function enfocarDespuesDeCambio(posicion) {
        const restantes = [...cajaLista.querySelectorAll('.rs-item')];
        const vecina = restantes[Math.min(posicion, restantes.length - 1)];
        (vecina?.querySelector('[data-accion-resena]') ?? cajaChips.querySelector('.is-activo'))?.focus({ preventScroll: true });
    }

    async function cambiarEstado(resena, nuevo) {
        const posicion = [...cajaLista.querySelectorAll('.rs-item')].findIndex((nodo) => Number(nodo.dataset.id) === resena.id);
        try {
            await moderarResena(resena.id, { estado: nuevo });
        } catch (error) {
            toast(error.message, 'error');
            return;
        }
        toast(nuevo === 'publicada' ? 'Reseña publicada.' : 'Reseña oculta.');
        vivo.textContent = nuevo === 'publicada' ? 'Reseña publicada.' : 'Reseña oculta.';
        pintarTodo();
        enfocarDespuesDeCambio(Math.max(posicion, 0));
    }

    function enfocarRespuesta(id) {
        raiz.querySelector(`[data-id="${id}"] [data-accion-resena="responder"]`)?.focus({ preventScroll: true });
    }

    raiz.addEventListener('input', (evento) => {
        if (evento.target.matches('[data-buscar]')) {
            estado.busqueda = evento.target.value;
            estado.pagina = 1;
            estado.editando = null;
            pintarChips();
            pintarLista();
            return;
        }

        if (evento.target.name === 'respuesta') {
            raiz.querySelector('[data-contador]').textContent = `${evento.target.value.length}/${MAX_RESPUESTA}`;
            evento.target.closest('.pn-campo').querySelector('[data-error]').textContent = '';
        }
    });

    raiz.addEventListener('change', (evento) => {
        if (!evento.target.matches('[data-producto]')) return;
        estado.producto = evento.target.value;
        estado.pagina = 1;
        estado.editando = null;
        pintarChips();
        pintarLista();
    });

    raiz.addEventListener('click', (evento) => {
        const chip = evento.target.closest('[data-filtro]');
        if (chip) {
            estado.filtro = chip.dataset.filtro;
            estado.pagina = 1;
            estado.editando = null;
            pintarChips();
            pintarLista();
            return;
        }

        const pagina = evento.target.closest('[data-pagina]');
        if (pagina) {
            estado.pagina += pagina.dataset.pagina === 'siguiente' ? 1 : -1;
            estado.editando = null;
            pintarLista();
            window.scrollTo(0, 0);
            return;
        }

        const boton = evento.target.closest('[data-accion-resena]');
        if (!boton) return;
        const resena = resenas.find((candidata) => candidata.id === Number(boton.closest('[data-id]').dataset.id));
        if (!resena) return;

        const accion = boton.dataset.accionResena;
        if (accion === 'publicar') cambiarEstado(resena, 'publicada');
        else if (accion === 'ocultar') cambiarEstado(resena, 'oculta');
        else if (accion === 'responder') {
            estado.editando = resena.id;
            pintarLista();
            raiz.querySelector(`[data-id="${resena.id}"] textarea`)?.focus();
        } else if (accion === 'cancelar') {
            estado.editando = null;
            pintarLista();
            enfocarRespuesta(resena.id);
        }
    });

    raiz.addEventListener('submit', async (evento) => {
        if (!evento.target.matches('[data-respuesta]')) return;
        evento.preventDefault();
        const form = evento.target;
        const resena = resenas.find((candidata) => candidata.id === Number(form.closest('[data-id]').dataset.id));
        if (!resena) return;

        try {
            await moderarResena(resena.id, { respuesta: form.elements.respuesta.value });
        } catch (error) {
            if (error instanceof ErrorApi && error.estado === 400 && error.datos?.errores?.respuesta) {
                form.querySelector('[data-error]').textContent = error.datos.errores.respuesta;
                form.elements.respuesta.focus();
            } else {
                toast(error.message, 'error');
            }
            return;
        }

        estado.editando = null;
        toast(resena.respuesta ? 'Respuesta guardada.' : 'Respuesta eliminada.');
        pintarLista();
        enfocarRespuesta(resena.id);
    });

    pintarTodo();
}
