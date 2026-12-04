import { iniciarPagina, montar, montarSlider } from '../core/pagina.js';
import { obtenerProducto } from '../api/productos.js';
import { cargarResenasProducto } from '../api/resenas.js';
import { actualizarCalificacion, renderProducto, renderProductoNoEncontrado, initDetalleProducto } from '../components/tienda/detalle-producto.js';
import { initResenasProducto, initReintentoResenas, renderResenasProducto } from '../components/tienda/resenas-producto.js';
import { renderSliderDestacados } from '../components/tienda/slider-destacados.js';

async function mostrarResenas(producto) {
    montar('#resenas', () => renderResenasProducto({ fase: 'cargando' }));

    try {
        const resenas = await cargarResenasProducto(producto.id);
        montar('#resenas', () => renderResenasProducto({ fase: 'listo', resenas }), initResenasProducto);
        actualizarCalificacion(resenas);
    } catch (error) {
        console.error(error);
        montar('#resenas', () => renderResenasProducto({ fase: 'error' }), () => initReintentoResenas(() => mostrarResenas(producto)));
    }
}

iniciarPagina(async () => {
    const id = new URLSearchParams(window.location.search).get('id');
    const producto = id ? await obtenerProducto(id).catch(() => null) : null;

    if (!producto) {
        document.title = 'Producto no encontrado | IMP AL3D';
        montar('#producto', renderProductoNoEncontrado);
        return;
    }

    document.title = `${producto.name} | IMP AL3D`;
    montar('#producto', () => renderProducto(producto), () => initDetalleProducto(producto));
    await mostrarResenas(producto);

    montarSlider('#slider-destacados', renderSliderDestacados, 'destacados');
});

