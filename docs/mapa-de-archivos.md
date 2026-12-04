# Mapa de archivos

Se mantienen los nombres `CSS/`, `JS/` y `Panel.html` en mayúscula a propósito: Git en Windows y macOS ignora mayúsculas y un cambio de nombre que solo difiere en mayúsculas puede perderse en el commit.

## CSS del panel de administración

| Antes | Ahora |
|---|---|
| `CSS/panel.css` | `CSS/admin/panel.css` |
| `CSS/components/panel-producto.css` | `CSS/admin/producto.css` |
| `CSS/components/panel-sidebar.css` | `CSS/admin/sidebar.css` |
| `CSS/components/panel-topbar.css` | `CSS/admin/topbar.css` |
| `CSS/components/panel-ui.css` | `CSS/admin/ui.css` |

## Núcleo compartido (`JS/core/`)

| Antes | Ahora |
|---|---|
| `JS/animaciones.js` | `JS/core/animaciones.js` |
| `JS/carrito-store.js` | `JS/core/carrito-store.js` |
| `JS/carrito-ui.js` | `JS/core/carrito-ui.js` |
| `data/estados.js` | `JS/core/estados.js` |

## Capa de datos (`JS/api/`)

| Antes | Ahora |
|---|---|
| `JS/panel-datos.js` | `JS/api/admin-productos.js` |
| `JS/checkout-api.js` | `JS/api/checkout.js` |
| `JS/cuenta-api.js` | `JS/api/cuenta.js` |
| `JS/components/productos.js` | `JS/api/productos.js` |

## Arranque de cada página (`JS/pages/`)

| Antes | Ahora |
|---|---|
| `JS/about.js` | `JS/pages/about.js` |
| `JS/carrito.js` | `JS/pages/carrito.js` |
| `JS/checkout.js` | `JS/pages/checkout.js` |
| `JS/contact.js` | `JS/pages/contacto.js` |
| `JS/main.js` | `JS/pages/home.js` |
| `JS/preguntas.js` | `JS/pages/preguntas.js` |
| `JS/product.js` | `JS/pages/producto.js` |
| `JS/catalogo.js` | `JS/pages/productos.js` |

## Componentes del sitio (`JS/components/`)

| Antes | Ahora |
|---|---|
| `JS/components/carrito-lista.js` | `JS/components/carrito/carrito-lista.js` |
| `JS/components/carrito-mini.js` | `JS/components/carrito/carrito-mini.js` |
| `JS/components/contactform.js` | `JS/components/contacto/contact-form.js` |
| `JS/components/contact-validation.js` | `JS/components/contacto/contact-validation.js` |
| `JS/components/ubicacion.js` | `JS/components/contacto/ubicacion.js` |
| `JS/components/cuenta.js` | `JS/components/cuenta/cuenta.js` |
| `JS/components/benefits.js` | `JS/components/home/benefits.js` |
| `JS/components/categories.js` | `JS/components/home/categories.js` |
| `JS/components/hero.js` | `JS/components/home/hero.js` |
| `JS/components/novedades.js` | `JS/components/home/novedades.js` |
| `JS/components/footer.js` | `JS/components/layout/footer.js` |
| `JS/components/header-scroll.js` | `JS/components/layout/header-scroll.js` |
| `JS/components/header.js` | `JS/components/layout/header.js` |
| `JS/components/newsletter.js` | `JS/components/layout/newsletter.js` |
| `JS/components/abouthero.js` | `JS/components/nosotros/about-hero.js` |
| `JS/components/aboutvalues.js` | `JS/components/nosotros/about-values.js` |
| `JS/components/compromiso.js` | `JS/components/nosotros/compromiso.js` |
| `JS/components/statistics.js` | `JS/components/nosotros/statistics.js` |
| `JS/components/team.js` | `JS/components/nosotros/team.js` |
| `JS/components/timeline.js` | `JS/components/nosotros/timeline.js` |
| `JS/components/preguntas.js` | `JS/components/preguntas/preguntas.js` |
| `JS/components/brands.js` | `JS/components/shared/brands.js` |
| `JS/components/preguntasrapidas.js` | `JS/components/shared/preguntas-rapidas.js` |
| `JS/components/promo-banner.js` | `JS/components/shared/promo-banner.js` |
| `JS/components/resenas.js` | `JS/components/shared/resenas.js` |
| `JS/components/cards.js` | `JS/components/tienda/cards.js` |
| `JS/components/carruselResenas.js` | `JS/components/tienda/carrusel-resenas.js` |
| `JS/components/catalogo-filtros.js` | `JS/components/tienda/catalogo-filtros.js` |
| `JS/components/CatalogoProductos.js` | `JS/components/tienda/catalogo-productos.js` |
| `JS/components/producto.js` | `JS/components/tienda/detalle-producto.js` |
| `JS/components/resenasProducto.js` | `JS/components/tienda/resenas-producto.js` |
| `JS/components/SliderDestacados.js` | `JS/components/tienda/slider-destacados.js` |
| `JS/components/SliderOfertas.js` | `JS/components/tienda/slider-ofertas.js` |

## Panel de administración (`JS/admin/`)

| Antes | Ahora |
|---|---|
| `JS/components/panel/iconos.js` | `JS/admin/components/iconos.js` |
| `JS/components/panel/producto-form.js` | `JS/admin/components/producto-form.js` |
| `JS/components/panel/producto-imagenes.js` | `JS/admin/components/producto-imagenes.js` |
| `JS/components/panel/producto-preview.js` | `JS/admin/components/producto-preview.js` |
| `JS/components/panel/productos-lista.js` | `JS/admin/components/productos-lista.js` |
| `JS/components/panel/proximamente.js` | `JS/admin/components/proximamente.js` |
| `JS/components/panel/sidebar.js` | `JS/admin/components/sidebar.js` |
| `JS/components/panel/toast.js` | `JS/admin/components/toast.js` |
| `JS/components/panel/topbar.js` | `JS/admin/components/topbar.js` |
| `JS/components/panel/util.js` | `JS/admin/components/util.js` |
| `JS/panel.js` | `JS/admin/panel.js` |
| `JS/panel-router.js` | `JS/admin/router.js` |

## Login (de `develop` a la estructura nueva)

| En `develop` (Juan Flores) | Ahora |
|---|---|
| `cuenta.html` (pantalla de acceso) | `login.html` |
| `JS/cuenta.js` | `JS/pages/login.js`, `JS/components/auth/auth-form.js`, `JS/components/auth/auth-validation.js` y `JS/api/auth.js` |
| `CSS/components/cuenta.css` | `CSS/components/login.css` |

`cuenta.html`, `CSS/components/cuenta.css` y `JS/pages/cuenta.js` son ahora el panel de cuenta.

## Fusionados o integrados

| Antes | Qué pasó |
|---|---|
| `JS/components/aboutbanner.js` | Eliminado: `about.js` lo montaba en `#aboutbanner`, un contenedor que ya no existe en `about.html` (ese era el error de JS de la página), y su imagen `banner-about.webp` tampoco existe. |
| `JS/components/detalleproducto.js` | Fusionado en `JS/components/tienda/detalle-producto.js` (un solo módulo con el HTML y el comportamiento de la ficha). |
| `data/checkoutData.js` | Integrado dentro de `JS/pages/checkout.js` (era un archivo de datos de uso único). |

## Archivos nuevos

| Archivo | Para qué sirve |
|---|---|
| `JS/core/pagina.js` | Arranque común de todas las páginas: monta header, footer, carrito y animaciones una sola vez (`iniciarPagina`, `montar`, `montarSlider`). |
| `JS/core/util.js` | `escapar` (HTML seguro) y `moneda` (formato en pesos), antes repetidos en varios archivos. |
| `JS/core/favoritos.js` | Favoritos en `localStorage` (`impal3d-favoritos`) con el evento `favoritos:cambio`. |
| `JS/api/cliente.js` | `CONFIG` (modo `local` o `api`, autenticación por cookie o token, tiempo máximo y servicios), `solicitar()` (cabeceras de sesión, token CSRF y tiempo máximo), `leerJson()` y `ErrorApi`. Es el único lugar donde se cambia de modo. |
| `JS/api/resenas.js`, `novedades.js`, `tienda.js` | Lectura de reseñas (destacadas y por producto), novedades y datos de la tienda, que antes se hacía con `fetch` dentro de los componentes. |
| `JS/api/newsletter.js`, `contacto.js` | El envío del newsletter y del formulario de contacto, que estaban dentro de los componentes. |
| `JS/pages/cuenta.js` | Arranque de `cuenta.html`. |
| `login.html`, `JS/pages/login.js` | Pantalla de acceso (iniciar sesión, crear cuenta y recuperar contraseña) y su arranque. Es el login de Juan Flores de `develop`, reubicado (ver «Login» más arriba). |
| `JS/components/auth/auth-form.js`, `JS/components/auth/auth-validation.js` | Vistas y formularios del acceso, y sus reglas de validación. |
| `restablecer.html`, `JS/pages/restablecer.js`, `JS/components/auth/restablecer-form.js` | Pantalla de contraseña nueva: el enlace del correo es `restablecer.html?token=…`. Usa `POST /api/auth/restablecer` y muestra éxito, enlace inválido y errores del servidor. |
| `JS/api/auth.js` | `registrar`, `iniciarSesion`, `recuperarContrasena`, `restablecerContrasena`, `cerrarSesion` y `obtenerSesion` (con `rol`), en modo local (`localStorage`) o API (cookie o token). |
| `JS/core/acceso.js` | Puertas de acceso del frontend: `sesionActual`, `esAdmin`, `comprobarAcceso`, `irALogin`, `urlLogin` y `destinoTrasEntrar` (parámetro `?volver=`). Aquí está `EXIGIR_ADMIN_EN_LOCAL`. Es comodidad; la seguridad real es del backend. |
| `JS/components/layout/menu-usuario.js` | Menú del ícono de usuario del header (iniciar sesión, crear cuenta, perfil, pedidos, panel de administración y cerrar sesión). |
| `JS/components/tienda/estrellas.js` | `renderEstrellas` y `textoResenas`, compartidos por la ficha de producto y su sección de reseñas. |
| `data/resenas-productos.json` | Reseñas por producto para el modo local (`GET /api/productos/{id}/resenas`). Promedio y total iguales a los de `productos.json`. |
| `CSS/components/login.css` | Estilos de `login.html`: los de `cuenta.css` de Juan Flores, con el prefijo `login-`. |
| `docs/api.md` | Contrato del backend explicado (sustituye a `checkout-api.md` y `cuenta-api.md`). |
| `docs/openapi.yaml` | El mismo contrato en OpenAPI 3.0.3: rutas, cuerpos, respuestas y errores. Si no coincide con `api.md`, manda este. |
| `docs/conectar-con-el-back.md` | Guía para conectar el sitio con Spring: modo `api`, cookie o token, CSRF, CORS, reglas de negocio, orden de construcción y lista de verificación. |
| `backend/mock-api.cjs`, `backend/lib/productos.cjs`, `backend/lib/multipart.cjs` | API simulada de Spring (solo Node, datos en memoria) que cumple el contrato, y las dos piezas que comparte con `dev-productos.cjs`: validación de productos y lectura de `multipart/form-data`. Solo para desarrollo. |
| `docs/` | `mapa-de-archivos.md`, `cambios.md`, `diagnostico.md`, `notas-del-equipo.md` (el texto del README anterior) y `plantilla-pagina.html`. |
| `favicon.ico`, `favicon.svg`, `favicon-96x96.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `og-image.jpg` | Iconos y la imagen para compartir en redes, generados a partir del logo. Las páginas ya los enlazan. |
| `.gitignore`, `.gitattributes`, `.editorconfig`, `backend/.env.example` | Higiene del repositorio (ver `README.md`). |

## Archivos eliminados

Todo sigue en tu carpeta original y en el historial de git; si algo hiciera falta, ahí está. «Ningún archivo lo importaba» describe la copia de trabajo recibida: en `develop`, `JS/main.js` todavía importa algunos de estos módulos (`SliderVendidos`, `hero-pre`, `colecciones` y `panelusuario`), que en esa copia ya no se usaban.

| Archivo | Motivo |
|---|---|
| `JS/components/Formproducto.js`, `CSS/components/formproducto.css` | Ningún archivo importaba el JS, y el CSS se cargaba en todas las páginas sin aplicar a nada. |
| `JS/components/SliderVendidos.js` | Ningún archivo lo importaba. |
| `JS/components/colecciones.js` y `assets/img/Colecciones/` (2.6 MB) | Solo los usaba `colecciones.js`, que nadie importaba. |
| `JS/components/hero-pre.js` | Ningún archivo lo importaba. |
| `JS/components/novedadescard.js` | Ningún archivo lo importaba. |
| `JS/components/panelusuario.js`, `CSS/components/panelusuario.css`, `panel-usuario.html` | Panel de usuario de Angelica Cordova. En la copia de trabajo nadie importaba el JS (la página salía vacía) y el CSS se cargaba en todas las páginas sin aplicar a nada; en `develop` sí funciona. Lo reemplaza `cuenta.html`, con las mismas secciones y sobre `JS/api/cuenta.js`. |
| `JS/cuenta.js` | En `develop` era el login y registro de Juan Flores (ahora `login.html`, ver «Login» más arriba); en la copia de trabajo lo había pisado un arranque roto de la cuenta (sus imports apuntaban a rutas que no existían). La cuenta arranca ahora desde `JS/pages/cuenta.js`. |
| `CSS/components/resenas.css` | No la enlazaba ninguna página ni `style.css`. |
| `JS/components/aboutbanner.js`, `data/checkoutData.js`, `JS/components/detalleproducto.js` | Fusionados (tabla anterior). |

## Sin mover a propósito

- `Panel.html`: se queda en la raíz hasta que se rehaga el panel de administración (después podría pasar a `admin/`).
- `backend/`: sin reorganizar; el backend definitivo será Spring. `dev-productos.cjs` y `mock-api.cjs` son herramientas de desarrollo y no se despliegan.
- `CSS/components/*.css`: se conserva una hoja por área y la cadena de `@import` de `CSS/style.css`. Partir `home.css` y cargar solo el CSS de cada página queda como mejora aparte.
- `assets/`: sin cambios (salvo quitar `Colecciones/`).
