# Diagnóstico del proyecto IMPAL3D

Este es el análisis inicial, hecho antes de ordenar. Lo que se resolvió y lo que cambió respecto al plan está en `cambios.md`.

30 de noviembre de 2026. Base: el zip del proyecto (rama `develop` con cambios locales sin commit).

Cómo se revisó: se cargó cada página en Chromium (1440 y 390 px) con Bootstrap y GSAP idénticos a los del CDN, se midió CSS usado por página, se analizaron imports/rutas/assets con scripts y se pasó una auditoría de accesibilidad (axe-core). Las capturas de "antes" son reproducibles: al repetir el barrido en 5 páginas dio 0 píxeles de diferencia. Eso es lo que se usará para comprobar que ordenar no cambia el diseño.

## 1. Lo que está roto hoy (verificado en el navegador)

| Dónde | Qué pasa | Causa |
|---|---|---|
| `cuenta.html` | Página en blanco y 6 archivos con 404 | `JS/cuenta.js` está en `JS/` pero sus imports son los de `JS/components/`; faltan `cuenta-api.js` y `data/estados.js`; el HTML y el CSS son los anteriores |
| `panel-usuario.html` | Carga header y footer, y `#cuenta` queda vacío | Nadie importa `JS/components/panelusuario.js` |
| `producto.html` | Muestra `$undefined`, sin imagen, "(undefined reseñas)", siempre el primer producto | `detalleproducto.js` lee campos en español (`nombre`, `precio`, `imagenes`…) y tu `productos.json` ya está en inglés; además no lee `?id=` |
| `producto.html` | Sin contador ni mini-carrito; "Agregar al carrito" y "Comprar ahora" no hacen nada; colores, tamaños y reseñas son texto fijo | Es un prototipo estático: no carga `main.js` y nadie conecta esos botones |
| `Panel.html` (admin) | La lista sale con nombres vacíos y "$0"; al guardar escribiría campos en español dentro de `productos.json` | `panel/*` y `dev-productos.cjs` siguen en el esquema anterior |
| `about.html` | Error de JS: `Cannot set properties of null` | `about.js` monta `#aboutbanner`, que ya no existe en el HTML; la imagen `banner-about.webp` ya no está |
| `carrito.html` | Error de JS: `initCarritoSugeridos is not defined` | `carrito.js` llama una función que no importa (el componente `carrito-sugeridos` no está en el proyecto) |
| Nosotros, Contacto, Preguntas | El contador del carrito desaparece aunque haya artículos | El header se monta dos veces (`main.js` y el script de la página); la segunda vez borra el contador. Los listeners y las animaciones también se duplican |
| Todas las páginas | `favicon.ico`, `favicon.svg`, `favicon-96x96.png`, `apple-touch-icon.png`, `og-image.jpg`, `icon-192.png`, `icon-512.png` están referenciados y no están en el proyecto | Nunca se agregaron los archivos |
| Repositorio | Falta `.gitignore` en tu carpeta (en `develop` sí existe) | Con `git add .` se subirían `backend/.env` y `backend/node_modules` |

El `.env` nunca pasó por el historial de git. Viene dentro del zip aunque pediste excluirlo; no se abrió.

## 2. Código y archivos que sobran

JS que nadie importa (1,318 líneas): `Formproducto.js` (408), `SliderVendidos.js` (175), `colecciones.js` (107), `hero-pre.js` (34), `novedadescard.js` (13), `panelusuario.js` (581).

CSS: `resenas.css` (361 líneas) no lo enlaza ninguna página; `panelusuario.css` (15 KB) y `formproducto.css` (6 KB) se cargan en todas las páginas y no aplican a nada.

Imágenes: `assets/img/Colecciones/` pesa 2.6 MB (4 PNG) y solo la usa `colecciones.js`, que está huérfano (además lo busca como `colecciones/`, y en Linux no cargaría). Cuatro banners nuevos no se usan en ningún lado: `corazones`, `gatos`, `hada`, `maceta` (144 KB).

Datos: `data/checkoutData.js` conserva `carritoPrueba`, `productos` y `descuento` que nadie usa; solo se usan los dos costos de envío.

Imágenes de terceros: `novedades.json` enlaza 3 fotos de Wikimedia Commons y `productos.json` una de `images.cults3d.com`. Si el otro sitio las mueve o las bloquea, se rompen.

## 3. Duplicación y arranque de páginas

- Escape de HTML: 6 versiones vivas (`carrito-ui`, `resenas`, `preguntas`, `novedades`, `header`, `panel/util`).
- Formato de moneda: 4 (`carrito-store`, `cards`, `CatalogoProductos`, `panel/util`).
- Cargadores de productos: `carrito-store.cargarProductos` y `components/productos.cargarProductos`, más el del panel.
- Direcciones del backend en 3 sitios distintos: `newsletter.js`, `checkout-api.js`, `panel-datos.js`.
- Cuatro formas de arrancar una página: solo `main.js`; `main.js` más un script de página que vuelve a montar lo mismo; un script de página sin `main.js`; un componente usado como script de página (`detalleproducto.js`).
- `main.js` usa `await` en el nivel superior: si falla `resenas.json` o `novedades.json`, no se monta el resto (footer, carrito).
- El esquema de productos convive en dos versiones: inglés (tienda, carrito, checkout, cuenta) y español (producto, panel admin).

## 4. Rendimiento

### CSS propio por página (sin comprimir)

| Página | Cargado | Usado |
|---|---|---|
| index | 200 KB | 47 KB (23 %) |
| about | 200 KB | 30 KB (15 %) |
| contacto | 200 KB | 23 KB (12 %) |
| productos | 200 KB | 32 KB (16 %) |
| producto | 215 KB | 22 KB (10 %) |
| carrito | 200 KB | 28 KB (14 %) |
| checkout | 200 KB | 12 KB (6 %) |
| preguntas | 212 KB | 19 KB (9 %) |

`style.css` encadena 12 hojas con `@import` (cada una se descubre hasta que la anterior llega, en serie), así que todas las páginas descargan el CSS de todas las demás. `home.css` pesa 53 KB y mezcla hero, sliders, reseñas, promo, novedades, marcas y preguntas rápidas; varias de esas piezas se usan en otras páginas, por eso no se puede simplemente borrar.

### Bootstrap

- `index.html` usa Bootstrap 5.3.3 e Icons 1.11.3; las demás usan 6.0.0-alpha.1 (versión alpha) e Icons 1.13.1.
- El JS de Bootstrap no se usa en ningún lado (no hay `data-bs-*` ni `bootstrap.` en el código) y se descarga en todas.
- Lo que sí aprovechan las páginas: el reinicio de estilos (41 reglas de elementos), el formulario de Contacto (`form-label`, `form-control`, `invalid-feedback`, `btn`), el skip-link `visually-hidden-focusable` y 5 iconos. La clase `.card` coincide con la tuya, pero tu `cards.css` ya redefine lo que importa.
- Peso: entre 400 KB (5.3.3) y 690 KB (6 alpha) sin comprimir entre CSS, JS y CSS de iconos, más 130 KB de fuente de iconos cuando hay iconos.

### Otros

- Hasta 31 módulos JS por página (Nosotros), sin empaquetar. Es aceptable con HTTP/2, pero cada nivel de imports es una ronda más de descarga.
- `Colecciones/` (2.6 MB) y banners sin uso inflan el repo y el despliegue.

## 5. Accesibilidad (axe-core)

Casi todo viene del header y el footer compartidos, así que se corrige una vez y mejora las 8 páginas:

- `#menu-toggle` sin etiqueta (crítico).
- `aria-label` en `<label for="dropdown-products">` (atributo no permitido).
- `<ul>` del footer con hijos que no son `<li>` (enlaces de redes).
- Landmarks duplicados: `<header>` dentro de `<header id="header">` y `<footer>` dentro de `<footer id="footer">`; `nav` sin nombre único.
- Salto de nivel de encabezado en el footer (`h5`).
- Contraste insuficiente en tarjetas de producto (precio) y opciones del catálogo.
- `.resenas-lista` con scroll sin acceso por teclado.
- `producto.html` tiene dos `<main>` (uno dentro del otro) y el `<h1>` queda vacío.
- `cuenta` y `panel-usuario` sin `<h1>`.
- Panel admin: 11 enlaces sin nombre (por los datos vacíos).

`checkout.html` pasa sin ninguna violación.

## 6. HTML, SEO y datos del negocio

- `about.html` tiene `lang="en"`.
- `canonical` solo en index, contacto y preguntas; Open Graph en 6 páginas (producto con texto genérico); JSON-LD solo en index y contacto.
- `cuenta.html` y `panel-usuario.html` son indexables; deberían tener `noindex` (como `carrito`, `checkout` y `Panel.html`).
- El dominio temporal `lightcoral-stingray-699697.hostingersite.com` aparece 37 veces (canonical, OG, JSON-LD, CORS, `server.js`) y el del newsletter es otro: `moccasin-cattle-140361.hostingersite.com`. Hay que centralizarlos en un solo lugar.
- La cabecera (fuentes, favicons, `js-anim`, preconnect) se repite en cada HTML; sin empaquetador no se puede centralizar, pero sí dejar una plantilla única.
- Salto de línea mezclado: 104 de 111 archivos usan CRLF y el resto LF (entre ellos varios de los que entregué). Conviene `.gitattributes` y `.editorconfig` para que git no marque archivos como modificados solo por eso.
- `README.md` solo lista nombres.
- Pendientes de negocio: correo `hola@impai3d.com` (4 veces, ¿es `impal3d`?), teléfono en 2 formatos, páginas legales, `robots.txt`, `sitemap.xml` y página 404.

## 7. Backend actual

- `server.js`: un solo endpoint, `POST /api/subscribe` (correo de bienvenida por Gmail SMTP). No hay límite de peticiones ni verificación del correo, así que cualquiera puede disparar correos a cualquier dirección desde la cuenta del negocio (CORS solo frena a navegadores). Remitente con typo: "IMP A13D". La baja es un `mailto:`.
- `dev-productos.cjs`: servidor local de desarrollo (127.0.0.1:4000) para el panel. Está bien protegido (bloquea `.env`, `backend/` y rutas fuera del proyecto), pero no tiene autenticación y no es para producción. Sirve de referencia del contrato de productos (`POST/PUT/DELETE /api/productos`, `POST /api/imagenes`).
- Con Spring no habrá que portar nada de lo anterior, solo el contrato.

## 8. Estructura propuesta

Se conservan `CSS/` y `JS/` con ese nombre y las URL públicas de cada página. Solo cambia lo de adentro.

```
impal3d/
├─ index.html · productos.html · producto.html · carrito.html · checkout.html
├─ cuenta.html · login.html (nuevo) · preguntas.html · contacto.html · about.html
├─ admin/index.html          hoy Panel.html (noindex)
├─ assets/img/…
├─ CSS/
│  ├─ base.css               hoy style.css: tokens, reset, tipografía, botones
│  ├─ components/            header, footer, cards, carrito-mini, promo-banner, resenas…
│  ├─ pages/                 home, catalogo, producto, carrito, checkout, cuenta, contacto, about, preguntas
│  └─ admin/                 panel.css y panel-*.css
├─ JS/
│  ├─ core/                  carrito-store, carrito-ui, util (escapar, moneda), layout (header + footer + carrito, una sola vez), animaciones
│  ├─ api/                   cliente, catalogo, checkout, cuenta, auth, resenas, newsletter, contacto
│  ├─ components/            piezas reutilizables
│  ├─ pages/                 un archivo por página
│  └─ admin/                 panel, router y components/
├─ data/                     JSON de ejemplo (se sustituyen por la API)
├─ docs/                     diagnostico.md, api.md (contrato único), checkout-api.md, cuenta-api.md
└─ backend/                  newsletter (Node) y dev/ (servidor local del panel)
```

## 9. Plan por fases

| Fase | Qué se hace | Riesgo | Cómo se comprueba |
|---|---|---|---|
| 0. Red de seguridad | `git restore .gitignore`, commit de respaldo en una rama | Nulo | El estado de hoy queda recuperable con un comando |
| 1. Arreglar lo roto | Cuenta bien colocada; `about.js` y `carrito.js`; arranque único del header/footer/carrito; producto lee `?id=` y el esquema en inglés; favicons y `og-image` generados desde el logo; accesibilidad del header/footer; `lang`, `noindex`, `canonical` | Bajo | 0 errores de consola y 0 archivos 404 en las 11 páginas; axe sin críticos |
| 2. Orden y limpieza | Carpetas nuevas con `git mv` (historial intacto), imports corregidos, huérfanos fuera (con tu visto bueno), utilidades compartidas en `core/util.js`, `.gitattributes`, `.editorconfig`, README | Bajo a medio | Grafo de imports sin rotos; capturas antes/después idénticas |
| 3. CSS por página | Quitar los 12 `@import`; cada HTML enlaza solo su CSS; partir `home.css` en componentes | Medio (visual) | Capturas píxel a píxel + CSS usado por página |
| 4. Bootstrap | Quitarlo (reemplazo de reset y formulario de Contacto en unas 150 líneas) o unificar en 5.3 estable | Medio (visual) | Capturas píxel a píxel |
| 5. Capa API | `JS/api/cliente.js` y un módulo por tema; contrato único en `docs/api.md`; panel admin migrado al esquema en inglés | Bajo | Pruebas con API simulada; el contrato final depende de tu explicación del backend |
| 6. Login y admin | Login, registro, recuperar; completar el admin sobre lo que ya existe (pedidos, cupones, inventario, roles) | Medio | Se define con el backend |

Las fases 0 a 2 son lo mínimo antes de hablar del backend. Las 3 y 4 son rendimiento y pueden esperar.

Cómo se entrega: un solo script de Node (`ordenar.mjs`) hace los `git mv` y corrige los imports (se prueba en una copia y se verifica con las capturas); los archivos con contenido nuevo van sueltos, y para los HTML te paso solo las líneas que cambian.

Qué no se toca sin preguntarte: diseño, textos, datos del negocio y tus comentarios en el código.

Límites de la verificación: Chromium solamente (no Safari ni Firefox), sin pasarela de pago real y sin el hosting de Hostinger.

## 10. Decisiones pendientes

1. ¿Se borran los huérfanos (6 JS, 3 CSS, `panel-usuario.html`, `Colecciones/`)? Con el commit de respaldo es reversible.
2. Bootstrap: ¿quitarlo (recomendado, casi no se usa) o dejar 5.3.3?
3. `Panel.html` → `admin/index.html`: ¿de acuerdo? (la "P" mayúscula falla en servidores Linux)
4. ¿Hay alguien más editando estos archivos en otra rama? Mover archivos choca con ramas abiertas; lo ideal es una sola PR y avisar al equipo.
5. Los 4 banners sin uso (`corazones`, `gatos`, `hada`, `maceta`): ¿son para algo que viene o se van?
