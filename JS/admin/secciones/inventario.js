import { ajustarStock, leerInventario } from '../../api/admin-demo.js';
import { montarTopbar } from '../components/topbar.js';
import { toast } from '../components/toast.js';
import { esc } from '../components/util.js';
import { avisoDemo, chips, kpi, normalizar, pillSimple, pintarConFoco } from './kit.js';
import { estadoStock } from './metricas.js';

const MAX_STOCK = 9999;

const ESTADOS_STOCK_UI = {
    disponible: { texto: 'Disponible', tono: 'ok' },
    bajo: { texto: 'Stock bajo', tono: 'aviso' },
    agotado: { texto: 'Agotado', tono: 'peligro' },
};

const FILTROS = ['todos', 'reponer', 'disponible'];

const pillStock = (situacion) => pillSimple(ESTADOS_STOCK_UI[situacion].tono, ESTADOS_STOCK_UI[situacion].texto);

const piezas = (cantidad) => `${cantidad.toLocaleString('es-MX')} ${cantidad === 1 ? 'pieza' : 'piezas'}`;

function miniatura(item) {
    return item.imagen
        ? `<img class="pk-miniatura" src="${esc(item.imagen)}" alt="" width="44" height="44" loading="lazy">`
        : '<span class="pk-miniatura" aria-hidden="true"></span>';
}

function fila(item) {
    return `
        <tr data-id="${item.id}">
            <td>
                <div class="pk-producto">
                    ${miniatura(item)}
                    <div class="pk-celda-doble">
                        <strong>${esc(item.nombre)}</strong>
                        <small class="pk-mono">${esc(item.sku)}</small>
                    </div>
                </div>
            </td>
            <td>${esc(item.categoria)}</td>
            <td data-situacion>${pillStock(estadoStock(item))}</td>
            <td class="is-num">${item.enProceso}</td>
            <td class="is-fin">
                <div class="iv-ajuste">
                    <button type="button" class="pk-icono-btn" data-ajuste="-1" aria-label="Quitar una pieza de ${esc(item.nombre)}" ${item.stock <= 0 ? 'disabled' : ''}>−</button>
                    <input class="pn-input" type="text" inputmode="numeric" autocomplete="off" maxlength="4" value="${item.stock}" data-stock aria-label="Existencia de ${esc(item.nombre)}">
                    <button type="button" class="pk-icono-btn" data-ajuste="1" aria-label="Agregar una pieza a ${esc(item.nombre)}" ${item.stock >= MAX_STOCK ? 'disabled' : ''}>+</button>
                </div>
            </td>
        </tr>`;
}

export async function montar(contenedor, vigente, parametros = new URLSearchParams()) {
    const items = await leerInventario();
    if (!vigente()) return;

    const inicial = parametros.get('filtro');
    const estado = { filtro: FILTROS.includes(inicial) ? inicial : 'todos', busqueda: '' };

    contenedor.innerHTML = `
        <div class="pk-pila">
            ${avisoDemo('Las existencias son ficticias: el catálogo todavía no guarda stock. Los ajustes se guardan solo en este navegador.')}
            <div class="pk-kpis" data-kpis></div>
            <section class="pn-card pk-card-tabla">
                <div class="pk-barra">
                    <input type="search" class="pn-input pk-buscar" placeholder="Buscar por producto, SKU o categoría" aria-label="Buscar en el inventario" data-buscar>
                    <div data-chips></div>
                </div>
                <div class="pk-tabla-wrap" data-tabla tabindex="0" role="region" aria-label="Existencias por producto"></div>
            </section>
            <p class="pn-oculto" aria-live="polite" data-vivo></p>
        </div>`;

    const raiz = contenedor.firstElementChild;
    const cajaKpis = contenedor.querySelector('[data-kpis]');
    const cajaChips = contenedor.querySelector('[data-chips]');
    const cajaTabla = contenedor.querySelector('[data-tabla]');
    const vivo = contenedor.querySelector('[data-vivo]');

    const conSituacion = () => items.map((item) => ({ item, situacion: estadoStock(item) }));

    function pintarTopbar() {
        const porReponer = items.filter((item) => estadoStock(item) !== 'disponible').length;
        montarTopbar({ titulo: 'Inventario', subtitulo: `${items.length} productos · ${porReponer} por reponer` });
    }

    function pintarKpis() {
        const lista = conSituacion();
        const existencia = items.reduce((suma, item) => suma + item.stock, 0);
        const comprometidas = items.reduce((suma, item) => suma + item.enProceso, 0);
        const minimo = items[0]?.minimo ?? 5;

        cajaKpis.innerHTML = [
            kpi({ etiqueta: 'Piezas en existencia', valor: existencia.toLocaleString('es-MX'), pie: `en ${items.length} productos` }),
            kpi({ etiqueta: 'Stock bajo', valor: String(lista.filter((dato) => dato.situacion === 'bajo').length), pie: `con ${minimo} ${minimo === 1 ? 'pieza' : 'piezas'} o menos` }),
            kpi({ etiqueta: 'Agotados', valor: String(lista.filter((dato) => dato.situacion === 'agotado').length), pie: 'sin piezas disponibles' }),
            kpi({ etiqueta: 'En pedidos abiertos', valor: comprometidas.toLocaleString('es-MX'), pie: 'piezas pagadas por producir' }),
        ].join('');
    }

    function pintarChips() {
        const lista = conSituacion();
        pintarConFoco(cajaChips, chips({
            etiqueta: 'Filtrar inventario',
            activo: estado.filtro,
            nombre: 'filtro',
            opciones: [
                { valor: 'todos', texto: 'Todos', cantidad: lista.length },
                { valor: 'reponer', texto: 'Por reponer', cantidad: lista.filter((dato) => dato.situacion !== 'disponible').length },
                { valor: 'disponible', texto: 'Disponibles', cantidad: lista.filter((dato) => dato.situacion === 'disponible').length },
            ],
        }));
    }

    function pintarTabla() {
        const termino = normalizar(estado.busqueda.trim());
        const visibles = conSituacion().filter(({ item, situacion }) => {
            const coincideFiltro = estado.filtro === 'todos'
                || (estado.filtro === 'reponer' ? situacion !== 'disponible' : situacion === 'disponible');
            return coincideFiltro && (!termino || normalizar(`${item.nombre} ${item.sku} ${item.categoria}`).includes(termino));
        });

        if (!visibles.length) {
            cajaTabla.innerHTML = '<div class="pk-vacio"><strong>No hay productos que coincidan</strong>Cambia el filtro o la búsqueda.</div>';
            return;
        }

        cajaTabla.innerHTML = `
            <table class="pk-tabla">
                <thead>
                    <tr>
                        <th>Producto</th>
                        <th>Categoría</th>
                        <th>Estado</th>
                        <th class="is-num" title="Piezas en pedidos pagados o en producción">En pedidos</th>
                        <th class="is-fin">Existencia</th>
                    </tr>
                </thead>
                <tbody>${visibles.map(({ item }) => fila(item)).join('')}</tbody>
            </table>`;
    }

    function actualizarFila(item) {
        const celda = cajaTabla.querySelector(`tr[data-id="${item.id}"]`);
        if (!celda) return;
        celda.querySelector('[data-stock]').value = String(item.stock);
        celda.querySelector('[data-situacion]').innerHTML = pillStock(estadoStock(item));
        const menos = celda.querySelector('[data-ajuste="-1"]');
        const mas = celda.querySelector('[data-ajuste="1"]');
        const enfocado = document.activeElement;
        menos.disabled = item.stock <= 0;
        mas.disabled = item.stock >= MAX_STOCK;
        if (enfocado === menos && menos.disabled) mas.focus();
        else if (enfocado === mas && mas.disabled) menos.focus();
    }

    async function guardar(item, entrada, campo) {
        const texto = String(entrada).trim();
        const valor = texto === '' ? Number.NaN : Number(texto);

        try {
            await ajustarStock(item.id, valor);
        } catch (error) {
            campo.value = String(item.stock);
            toast(error.datos?.errores?.stock ?? error.message, 'error');
            return;
        }

        item.stock = valor;
        actualizarFila(item);
        pintarTopbar();
        pintarKpis();
        pintarChips();
        vivo.textContent = `${item.nombre}: ${piezas(valor)} en existencia.`;
    }

    raiz.addEventListener('input', (evento) => {
        if (!evento.target.matches('[data-buscar]')) return;
        estado.busqueda = evento.target.value;
        pintarTabla();
    });

    raiz.addEventListener('click', (evento) => {
        const chip = evento.target.closest('[data-filtro]');
        if (chip) {
            estado.filtro = chip.dataset.filtro;
            pintarChips();
            pintarTabla();
            return;
        }

        const ajuste = evento.target.closest('[data-ajuste]');
        if (!ajuste) return;
        const celda = ajuste.closest('tr[data-id]');
        const item = items.find((candidato) => candidato.id === Number(celda.dataset.id));
        if (!item) return;
        guardar(item, Math.min(MAX_STOCK, Math.max(0, item.stock + Number(ajuste.dataset.ajuste))), celda.querySelector('[data-stock]'));
    });

    raiz.addEventListener('change', (evento) => {
        if (!evento.target.matches('[data-stock]')) return;
        const item = items.find((candidato) => candidato.id === Number(evento.target.closest('tr[data-id]').dataset.id));
        if (item) guardar(item, evento.target.value, evento.target);
    });

    pintarTopbar();
    pintarKpis();
    pintarChips();
    pintarTabla();
}
