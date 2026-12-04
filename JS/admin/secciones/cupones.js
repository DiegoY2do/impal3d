import { ErrorApi, esLocal } from '../../api/cliente.js';
import { DIAS_POR_VENCER, actualizarCupon, crearCupon, cuponesPorVencer, eliminarCupon, estadoCupon, generarCodigo, leerCupones, validarCupon } from '../../api/cupones.js';
import { formatoFecha } from '../../core/fechas.js';
import { moneda } from '../../core/util.js';
import { abrirCajon } from '../components/cajon.js';
import { icono } from '../components/iconos.js';
import { montarTopbar } from '../components/topbar.js';
import { toast } from '../components/toast.js';
import { esc } from '../components/util.js';
import { avisoDemo, campoError, chips, kpi, limpiarError, mostrarErrores, normalizar, pillCupon, pintarConFoco } from './kit.js';

const FILTROS = [
    { valor: 'todos', texto: 'Todos' },
    { valor: 'activo', texto: 'Activos' },
    { valor: 'pausado', texto: 'Pausados' },
    { valor: 'programado', texto: 'Programados' },
    { valor: 'vencido', texto: 'Vencidos' },
    { valor: 'agotado', texto: 'Agotados' },
];

function textoVigencia(cupon) {
    if (cupon.startsAt && cupon.expiresAt) return `${formatoFecha(cupon.startsAt)} – ${formatoFecha(cupon.expiresAt)}`;
    if (cupon.startsAt) return `Desde ${formatoFecha(cupon.startsAt)}`;
    if (cupon.expiresAt) return `Hasta ${formatoFecha(cupon.expiresAt)}`;
    return 'Sin fecha límite';
}

function celdaUsos(cupon) {
    if (cupon.maxUses === null) return `<strong>${cupon.uses}</strong> <span class="pk-vigencia">${cupon.uses === 1 ? 'uso' : 'usos'} · sin límite</span>`;
    const porcentaje = Math.min(100, Math.round((cupon.uses / cupon.maxUses) * 100));
    return `<strong>${cupon.uses}</strong> / ${cupon.maxUses}<span class="pk-medidor${porcentaje >= 100 ? ' is-lleno' : ''}" role="img" aria-label="${porcentaje}% del límite usado"><i style="width:${porcentaje}%"></i></span>`;
}

function fila(cupon) {
    const valor = cupon.type === 'percent' ? `${cupon.value}%` : moneda(cupon.value);
    return `
        <tr class="is-clic" data-codigo="${esc(cupon.code)}">
            <td>
                <div class="pk-celda-doble">
                    <span class="pk-acciones-fila">
                        <span class="pk-mono">${esc(cupon.code)}</span>
                        <button type="button" class="pk-icono-btn" data-copiar aria-label="Copiar el código ${esc(cupon.code)}">${icono('copiar', 16)}</button>
                    </span>
                    <small>${esc(cupon.description || 'Sin descripción')}</small>
                </div>
            </td>
            <td><strong class="pk-valor-grande">${esc(valor)}</strong><span class="pk-vigencia">${cupon.type === 'percent' ? 'de descuento' : 'de descuento fijo'}</span></td>
            <td>${cupon.minSubtotal > 0 ? `Compra mínima ${esc(moneda(cupon.minSubtotal))}` : 'Sin compra mínima'}<span class="pk-vigencia">${esc(textoVigencia(cupon))}</span></td>
            <td>${celdaUsos(cupon)}</td>
            <td>${pillCupon(estadoCupon(cupon))}</td>
            <td class="is-fin">
                <span class="pk-acciones-fila pk-acciones-fila--fin">
                    <label class="pn-toggle" title="${cupon.active ? 'Pausar' : 'Activar'} cupón">
                        <input type="checkbox" data-alternar ${cupon.active ? 'checked' : ''} aria-label="Cupón ${esc(cupon.code)} activo">
                        <i></i>
                    </label>
                    <button type="button" class="pk-icono-btn" data-editar aria-label="Editar el cupón ${esc(cupon.code)}">${icono('lapiz', 16)}</button>
                    <button type="button" class="pk-icono-btn pk-icono-btn--peligro" data-eliminar aria-label="Eliminar el cupón ${esc(cupon.code)}">${icono('papelera', 16)}</button>
                </span>
            </td>
        </tr>`;
}

function formulario(cupon) {
    const edicion = Boolean(cupon);
    const valores = cupon ?? { code: '', description: '', type: 'percent', value: '', minSubtotal: '', maxUses: '', startsAt: '', expiresAt: '', active: true };
    const porcentaje = valores.type === 'percent';

    return `
        <form class="pk-form" id="cu-form" novalidate>
            <div class="pn-campo">
                <label for="cu-code">Código</label>
                <div class="pk-campo-fila">
                    <input class="pn-input pk-mono" id="cu-code" name="code" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Ej. VERANO20" value="${esc(valores.code)}" ${edicion ? 'readonly' : ''}>
                    ${edicion ? '' : '<button type="button" class="pn-btn pn-btn--secundario" data-generar>Generar</button>'}
                </div>
                <p class="pn-hint">${edicion ? 'El código no se puede cambiar. Si necesitas otro, crea un cupón nuevo.' : 'Es lo que escribe la persona en el carrito. Letras, números, guion o guion bajo.'}</p>
                ${campoError('code')}
            </div>

            <div class="pn-campo">
                <label for="cu-description">Descripción <span class="pn-hint">(opcional, solo la ves tú)</span></label>
                <input class="pn-input" id="cu-description" name="description" maxlength="120" placeholder="Ej. Campaña de Año Nuevo" value="${esc(valores.description)}">
                ${campoError('description')}
            </div>

            <div class="pn-campo">
                <span class="pn-etiqueta" id="cu-tipo-etiqueta">Tipo de descuento</span>
                <div class="pk-opciones" role="radiogroup" aria-labelledby="cu-tipo-etiqueta">
                    <label class="pk-opcion"><input type="radio" name="type" value="percent" ${porcentaje ? 'checked' : ''}><span>Porcentaje</span></label>
                    <label class="pk-opcion"><input type="radio" name="type" value="fixed" ${porcentaje ? '' : 'checked'}><span>Monto fijo</span></label>
                </div>
                ${campoError('type')}
            </div>

            <div class="pn-grid-2">
                <div class="pn-campo">
                    <label for="cu-value" data-etiqueta-valor>${porcentaje ? 'Porcentaje' : 'Monto'}</label>
                    <div class="pk-prefijo ${porcentaje ? 'pk-prefijo--fin' : ''}" data-contenedor-valor>
                        <span data-unidad>${porcentaje ? '%' : '$'}</span>
                        <input class="pn-input" id="cu-value" name="value" inputmode="decimal" autocomplete="off" placeholder="${porcentaje ? '10' : '100'}" value="${esc(valores.value)}">
                    </div>
                    ${campoError('value')}
                </div>
                <div class="pn-campo">
                    <label for="cu-min">Compra mínima</label>
                    <div class="pk-prefijo"><span>$</span><input class="pn-input" id="cu-min" name="minSubtotal" inputmode="decimal" autocomplete="off" placeholder="0" value="${valores.minSubtotal ? esc(valores.minSubtotal) : ''}"></div>
                    ${campoError('minSubtotal')}
                </div>
            </div>

            <div class="pn-grid-2">
                <div class="pn-campo">
                    <label for="cu-starts">Empieza el</label>
                    <input class="pn-input" type="date" id="cu-starts" name="startsAt" value="${esc(valores.startsAt ?? '')}">
                    ${campoError('startsAt')}
                </div>
                <div class="pn-campo">
                    <label for="cu-expires">Vence el</label>
                    <input class="pn-input" type="date" id="cu-expires" name="expiresAt" value="${esc(valores.expiresAt ?? '')}">
                    ${campoError('expiresAt')}
                </div>
            </div>

            <div class="pn-campo pn-campo--corto">
                <label for="cu-max">Límite de usos</label>
                <input class="pn-input" id="cu-max" name="maxUses" inputmode="numeric" autocomplete="off" placeholder="Sin límite" value="${valores.maxUses ?? ''}">
                ${campoError('maxUses')}
            </div>

            <div class="pn-toggles">
                <label class="pn-toggle">
                    <span>Cupón activo</span>
                    <input type="checkbox" name="active" ${valores.active ? 'checked' : ''}>
                    <i></i>
                </label>
            </div>

            <p class="pk-vista-previa" data-vista-previa aria-live="polite"></p>
        </form>`;
}

function leerFormulario(form) {
    return {
        code: form.elements.code.value,
        description: form.elements.description.value,
        type: form.elements.type.value,
        value: form.elements.value.value,
        minSubtotal: form.elements.minSubtotal.value,
        maxUses: form.elements.maxUses.value,
        startsAt: form.elements.startsAt.value,
        expiresAt: form.elements.expiresAt.value,
        active: form.elements.active.checked,
    };
}

function vistaPrevia(form) {
    const tipo = form.elements.type.value;
    const valor = Number(String(form.elements.value.value).replace(',', '.'));
    const minimo = Number(String(form.elements.minSubtotal.value).replace(',', '.')) || 0;
    const valido = Number.isFinite(valor) && valor > 0 && (tipo === 'fixed' || valor <= 100);

    if (!valido) return 'Completa el valor del descuento para ver un ejemplo.';

    const base = Math.max(500, Number.isFinite(minimo) ? minimo : 0);
    const descuento = tipo === 'percent' ? Math.round(base * valor) / 100 : Math.min(valor, base);
    return `Ejemplo: en una compra de <strong>${esc(moneda(base))}</strong> el cliente ahorra <strong>${esc(moneda(descuento))}</strong> y paga <strong>${esc(moneda(base - descuento))}</strong>, sin contar el envío.`;
}

export async function montar(contenedor, vigente) {
    let cupones = await leerCupones();
    if (!vigente()) return;

    const estado = { filtro: 'todos', busqueda: '' };

    contenedor.innerHTML = `
        <div class="pk-pila">
            ${esLocal() ? avisoDemo('Los cupones se guardan en este navegador y se aplican en el carrito y el pago de esta tienda.', 'Modo local.') : ''}
            <div class="pk-kpis" data-kpis></div>
            <section class="pn-card pk-card-tabla">
                <div class="pk-barra">
                    <input type="search" class="pn-input pk-buscar" placeholder="Buscar por código o descripción" aria-label="Buscar cupones" data-buscar>
                    <div data-chips></div>
                </div>
                <div class="pk-tabla-wrap" data-tabla tabindex="0" role="region" aria-label="Lista de cupones"></div>
            </section>
        </div>`;

    const raiz = contenedor.firstElementChild;
    const cajaKpis = contenedor.querySelector('[data-kpis]');
    const cajaChips = contenedor.querySelector('[data-chips]');
    const cajaTabla = contenedor.querySelector('[data-tabla]');

    const conEstado = () => cupones.map((cupon) => ({ cupon, estado: estadoCupon(cupon) }));

    function pintarTopbar() {
        const activos = conEstado().filter((item) => item.estado === 'activo').length;
        montarTopbar({
            titulo: 'Cupones',
            subtitulo: `${cupones.length} ${cupones.length === 1 ? 'cupón' : 'cupones'} · ${activos} ${activos === 1 ? 'activo' : 'activos'}`,
            acciones: [{ texto: `${icono('plus', 16)} Nuevo cupón`, tipo: 'primario' }],
        });
        document.querySelector('#panel-topbar .pn-topbar__acciones button')?.addEventListener('click', () => abrirFormulario(null));
    }

    function pintarKpis() {
        const items = conEstado();
        const activos = items.filter((item) => item.estado === 'activo');
        const porVencer = cuponesPorVencer(cupones);
        const usos = cupones.reduce((suma, cupon) => suma + cupon.uses, 0);

        cajaKpis.innerHTML = [
            kpi({ etiqueta: 'Cupones activos', valor: String(activos.length), pie: `de ${cupones.length} en total` }),
            kpi({ etiqueta: 'Usos en total', valor: usos.toLocaleString('es-MX'), pie: 'sumando todos los cupones' }),
            kpi({ etiqueta: 'Por vencer', valor: String(porVencer.length), pie: `en los próximos ${DIAS_POR_VENCER} días` }),
        ].join('');
    }

    function pintarChips() {
        const items = conEstado();
        pintarConFoco(cajaChips, chips({
            etiqueta: 'Filtrar por estado',
            activo: estado.filtro,
            nombre: 'filtro',
            opciones: FILTROS.map((filtro) => ({
                ...filtro,
                cantidad: filtro.valor === 'todos' ? items.length : items.filter((item) => item.estado === filtro.valor).length,
            })),
        }));
    }

    function pintarTabla() {
        const termino = normalizar(estado.busqueda.trim());
        const visibles = conEstado().filter(({ cupon, estado: estadoActual }) => (estado.filtro === 'todos' || estadoActual === estado.filtro)
            && (!termino || normalizar(`${cupon.code} ${cupon.description}`).includes(termino)));

        if (!visibles.length) {
            cajaTabla.innerHTML = cupones.length
                ? '<div class="pk-vacio"><strong>No hay cupones que coincidan</strong>Cambia el filtro o la búsqueda.</div>'
                : `<div class="pk-vacio"><strong>Todavía no hay cupones</strong><p>Crea el primero para ofrecer descuentos en la tienda.</p><p class="pk-vacio__accion"><button type="button" class="pn-btn pn-btn--primario" data-nuevo>${icono('plus', 16)} Nuevo cupón</button></p></div>`;
            return;
        }

        pintarConFoco(cajaTabla, `
            <table class="pk-tabla">
                <thead>
                    <tr><th>Código</th><th>Descuento</th><th>Condiciones</th><th>Usos</th><th>Estado</th><th><span class="pn-oculto">Acciones</span></th></tr>
                </thead>
                <tbody>${visibles.map(({ cupon }) => fila(cupon)).join('')}</tbody>
            </table>`);
    }

    function pintarTodo() {
        pintarTopbar();
        pintarKpis();
        pintarChips();
        pintarTabla();
    }

    async function refrescar() {
        const nuevos = await leerCupones();
        if (!vigente()) return;
        cupones = nuevos;
        pintarTodo();
    }

    function abrirFormulario(existente) {
        const cajon = abrirCajon({
            titulo: existente ? `Editar ${existente.code}` : 'Nuevo cupón',
            subtitulo: existente ? 'Los cambios aplican de inmediato en la tienda.' : 'Define cuánto descuenta y en qué condiciones.',
            contenido: formulario(existente),
            pie: `<button type="button" class="pn-btn pn-btn--secundario" data-cajon-cerrar>Cancelar</button>
                  <button type="submit" form="cu-form" class="pn-btn pn-btn--primario" data-guardar>${existente ? 'Guardar cambios' : 'Crear cupón'}</button>`,
            volverA: () => (existente
                ? cajaTabla.querySelector(`tr[data-codigo="${CSS.escape(existente.code)}"] [data-editar]`)
                : document.querySelector('#panel-topbar .pn-topbar__acciones button')),
        });

        const form = cajon.cuerpo.querySelector('#cu-form');
        const guardar = cajon.pie.querySelector('[data-guardar]');
        const vista = form.querySelector('[data-vista-previa]');

        const refrescarVista = () => { vista.innerHTML = vistaPrevia(form); };
        const ajustarUnidad = () => {
            const porcentaje = form.elements.type.value === 'percent';
            form.querySelector('[data-unidad]').textContent = porcentaje ? '%' : '$';
            form.querySelector('[data-contenedor-valor]').classList.toggle('pk-prefijo--fin', porcentaje);
            form.querySelector('[data-etiqueta-valor]').textContent = porcentaje ? 'Porcentaje' : 'Monto';
            form.elements.value.placeholder = porcentaje ? '10' : '100';
        };

        refrescarVista();

        form.addEventListener('input', (evento) => {
            limpiarError(evento.target);
            if (evento.target.name === 'code') evento.target.value = evento.target.value.toUpperCase().replace(/\s+/g, '');
            refrescarVista();
        });
        form.addEventListener('change', (evento) => {
            if (evento.target.name === 'type') ajustarUnidad();
            refrescarVista();
        });
        form.querySelector('[data-generar]')?.addEventListener('click', () => {
            form.elements.code.value = generarCodigo('IMP');
            mostrarErrores(form, {});
            refrescarVista();
        });

        form.addEventListener('submit', async (evento) => {
            evento.preventDefault();
            const { errores, valor } = validarCupon(leerFormulario(form), { usos: existente?.uses ?? 0 });
            mostrarErrores(form, errores ?? {});

            if (errores) {
                toast('Revisa los campos marcados.', 'error');
                return;
            }

            guardar.disabled = true;
            try {
                if (existente) await actualizarCupon(existente.code, valor);
                else await crearCupon(valor);
                toast(existente ? 'Cambios guardados.' : `Cupón ${valor.code} creado.`);
                await refrescar();
                cajon.cerrar();
            } catch (error) {
                if (error instanceof ErrorApi && error.estado === 400 && error.datos?.errores) mostrarErrores(form, error.datos.errores);
                else toast(error.message, 'error');
            } finally {
                guardar.disabled = false;
            }
        });
    }

    raiz.addEventListener('input', (evento) => {
        if (!evento.target.matches('[data-buscar]')) return;
        estado.busqueda = evento.target.value;
        pintarTabla();
    });

    raiz.addEventListener('click', async (evento) => {
        const chip = evento.target.closest('[data-filtro]');
        if (chip) {
            estado.filtro = chip.dataset.filtro;
            pintarChips();
            pintarTabla();
            return;
        }

        if (evento.target.closest('[data-nuevo]')) {
            abrirFormulario(null);
            return;
        }

        const filaCupon = evento.target.closest('tr[data-codigo]');
        if (!filaCupon) return;
        const cupon = cupones.find((candidato) => candidato.code === filaCupon.dataset.codigo);
        if (!cupon) return;

        if (evento.target.closest('[data-copiar]')) {
            try {
                await navigator.clipboard.writeText(cupon.code);
                toast('Código copiado.');
            } catch {
                toast('No pude copiar el código.', 'error');
            }
            return;
        }

        if (evento.target.closest('[data-eliminar]')) {
            if (!confirm(`¿Eliminar el cupón ${cupon.code}? Esta acción no se puede deshacer.`)) return;
            try {
                await eliminarCupon(cupon.code);
                toast('Cupón eliminado.');
                await refrescar();
            } catch (error) {
                toast(error.message, 'error');
            }
            return;
        }

        if (evento.target.closest('label, input')) return;
        abrirFormulario(cupon);
    });

    raiz.addEventListener('change', async (evento) => {
        const alternar = evento.target.closest('[data-alternar]');
        if (!alternar) return;
        const cupon = cupones.find((candidato) => candidato.code === alternar.closest('tr').dataset.codigo);
        if (!cupon) return;

        try {
            await actualizarCupon(cupon.code, { ...cupon, active: alternar.checked });
            toast(alternar.checked ? `Cupón ${cupon.code} activado.` : `Cupón ${cupon.code} pausado.`);
        } catch (error) {
            alternar.checked = !alternar.checked;
            toast(error.message, 'error');
            return;
        }
        await refrescar();
    });

    pintarTodo();
}
