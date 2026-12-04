# API de IMPAL3D · contrato único frontend ↔ backend

Este documento explica el contrato en prosa. Va junto con otros dos archivos:

| Archivo | Para qué sirve |
|---|---|
| `docs/openapi.yaml` | El mismo contrato en OpenAPI 3.0.3: rutas, cuerpos, respuestas y errores. Se abre en Swagger UI o Postman y sirve para generar clases en Java. Si algo no coincide con este documento, manda el OpenAPI |
| `docs/api.md` | Este archivo: la explicación y lo que hace el frontend con cada respuesta |
| `docs/conectar-con-el-back.md` | El paso a paso para conectar el sitio con Spring: configuración, cookies, CSRF, CORS, orden de implementación y lista de verificación |

Todo lo que el sitio lee o escribe pasa por `JS/api/`, y cada función de ahí tiene su endpoint aquí. Para conectar con Spring solo se cambia `CONFIG` en `JS/api/cliente.js`; las pantallas no se tocan.

## 1. Cómo funciona la capa de datos

```js
export const CONFIG = {
    modo: 'local',
    baseUrl: '/api',
    autenticacion: 'cookie',
    tiempoMaxMs: 15000,
    servicios: {
        newsletter: 'externo',
        contacto: 'externo',
    },
};
```

| Ajuste | Valores | Qué hace |
|---|---|---|
| `modo` | `'local'` (actual) · `'api'` | `local` lee `data/*.json`, guarda en `localStorage` y simula pedidos y pagos, sin red. `api` llama a `baseUrl` |
| `baseUrl` | `'/api'` | Prefijo de todas las rutas. `/api` si el sitio y Spring comparten dominio (proxy inverso); una URL completa (`https://api.impal3d.mx/api`) si no |
| `autenticacion` | `'cookie'` · `'token'` | Cómo se identifica el usuario (tabla de abajo) |
| `tiempoMaxMs` | `15000` | Espera máxima por petición. Los pedidos esperan 30 s y la subida de imágenes 60 s. `0` quita el límite |
| `servicios` | `'externo'` · `'api'` | Solo cuenta en modo `api`. `externo` deja el newsletter en el backend Node y el contacto en Formspree; `api` los manda a Spring (`POST /subscribe` y `POST /contacto`) |

| `autenticacion` | Cómo viaja la sesión | Cuándo conviene |
|---|---|---|
| `cookie` | Cookie de sesión `HttpOnly` que pone Spring. En `POST`, `PUT` y `DELETE` el frontend devuelve el token CSRF: lee la cookie `XSRF-TOKEN` y la manda en la cabecera `X-XSRF-TOKEN` | Sitio y API en el mismo dominio (proxy inverso) |
| `token` | `POST /auth/iniciar-sesion` devuelve `token`. El frontend lo guarda (`sessionStorage`, o `localStorage` con "Recordarme") y lo manda en `Authorization: Bearer <token>`. Sin cookies y sin CSRF | API en otro dominio |

Para probar contra un servidor local sin tocar el código, en la consola del navegador:

```js
localStorage.setItem('impal3d-api', JSON.stringify({ modo: 'api', baseUrl: 'http://localhost:8800/api', autenticacion: 'cookie' }));
```

Acepta `modo`, `baseUrl`, `autenticacion`, `tiempoMaxMs` y `servicios`, y solo se lee cuando el sitio corre en `localhost` o `127.0.0.1`; en producción se ignora. `localStorage.removeItem('impal3d-api')` lo quita.

Convenciones para todos los endpoints:

- JSON en petición y respuesta (`Content-Type: application/json`, `Accept: application/json`). La única excepción es `POST /api/imagenes`, que es `multipart/form-data`.
- Importes en pesos mexicanos como número (`1499.00`). El formato (`$1,499`) lo pone el frontend.
- Fechas en ISO 8601 con zona (`2026-11-29T10:00:00-06:00`). Las reseñas usan solo `YYYY-MM-DD`.
- Ids numéricos. Los números de pedido son texto (`IMP-004512`).
- Los campos del catálogo, las reseñas y las novedades van en inglés (`name`, `price`, `images`…). Los de cuenta, checkout y autenticación van en español, como los usan las pantallas (`correo`, `contrasena`, `codigoPostal`…).
- El frontend nunca envía precios, descuentos ni totales: solo ids y cantidades. El servidor calcula todo.
- Sin sesión, los endpoints protegidos responden `401`. Con sesión pero sin permiso, `403`.
- Si el sitio y la API están en dominios distintos hace falta CORS (sección 10 y la guía de conexión).
- Errores: sección 8. El frontend lanza `ErrorApi(estado, datos)` con el cuerpo de la respuesta; si no hay conexión, `estado` es `0`.

## 2. Resumen de endpoints

| Método | Ruta | Función del frontend | Auth | En modo local |
|---|---|---|---|---|
| GET | `/api/productos` | `cargarProductos()` · `JS/api/productos.js` | No | Lee `data/productos.json` |
| GET | `/api/productos/{id}` | `obtenerProducto(id)` | No | Busca en el mismo JSON |
| GET | `/api/resenas?destacadas=true` | `cargarResenas()` · `JS/api/resenas.js` | No | `data/resenas.json` |
| GET | `/api/productos/{id}/resenas?limit=3` | `cargarResenasProducto(id, limite)` · `JS/api/resenas.js` | No | `data/resenas-productos.json` |
| GET | `/api/novedades` | `cargarNovedades()` · `JS/api/novedades.js` | No | `data/novedades.json` |
| GET | `/api/tienda` | `cargarTienda()` · `JS/api/tienda.js` | No | `data/store.json` |
| POST | `/api/checkout/cotizacion` | `cotizar()` y `validarCodigo()` · `JS/api/checkout.js` | No | Se calcula en el navegador |
| POST | `/api/pedidos` | `crearPedido()` | Sí | Simulado (no cobra) |
| GET | `/api/cuenta/usuario` | `obtenerUsuario()` · `JS/api/cuenta.js` | Sí | `localStorage` |
| PUT | `/api/cuenta/usuario` | `guardarUsuario()` | Sí | `localStorage` |
| GET | `/api/cuenta/pedidos` | `listarPedidos()` | Sí | Datos de ejemplo |
| GET | `/api/cuenta/pedidos/{numero}` | `obtenerPedido()` | Sí | Datos de ejemplo |
| GET | `/api/cuenta/direcciones` | `listarDirecciones()` | Sí | `localStorage` |
| POST | `/api/cuenta/direcciones` | `guardarDireccion()` | Sí | `localStorage` |
| PUT | `/api/cuenta/direcciones/{id}` | `guardarDireccion(…, id)` | Sí | `localStorage` |
| DELETE | `/api/cuenta/direcciones/{id}` | `eliminarDireccion()` | Sí | `localStorage` |
| POST | `/api/auth/registro` | `registrar()` · `JS/api/auth.js` | No | `localStorage` |
| POST | `/api/auth/iniciar-sesion` | `iniciarSesion()` | No | `localStorage` |
| POST | `/api/auth/recuperar` | `recuperarContrasena()` | No | No envía correo |
| POST | `/api/auth/restablecer` | `restablecerContrasena()` | No | No cambia nada |
| POST | `/api/auth/cerrar-sesion` | `cerrarSesion()` | Sí | Borra la sesión local |
| GET | `/api/auth/sesion` | `obtenerSesion()` | Sí (`401` sin sesión) | Lee la sesión local |
| POST | `/api/subscribe` | `suscribir()` · `JS/api/newsletter.js` | No | Con `servicios.newsletter: 'externo'`, backend Node |
| POST | `/api/contacto` | `enviarContacto()` · `JS/api/contacto.js` | No | Con `servicios.contacto: 'externo'`, Formspree |
| POST | `/api/productos` | `crearProducto()` · `JS/api/admin-productos.js` | Admin | `backend/dev-productos.cjs` |
| PUT · DELETE | `/api/productos/{id}` | `actualizarProducto()` · `eliminarProducto()` | Admin | `backend/dev-productos.cjs` |
| POST | `/api/imagenes` | `subirImagen()` | Admin | `backend/dev-productos.cjs` |

`GET /api/productos` también lo usa el panel de administración para listar (`leerProductos()`).

## 3. Catálogo

### GET /api/productos

Devuelve el arreglo completo (o `{ "productos": [...] }`; el frontend acepta las dos formas). El catálogo filtra, ordena y pagina en el navegador, así que hoy conviene devolver todo.

```json
[
  {
    "id": 1,
    "name": "Coraline",
    "collections": ["destacados", "ofertas", "vendidos"],
    "category": "Figuras articuladas",
    "theme": "Terror",
    "price": 50,
    "rating": 4.9,
    "reviewCount": 212,
    "discount": 50,
    "offerEndsAt": "2026-12-24T23:59:00-06:00",
    "description": "Texto largo del producto.",
    "size": "5 cm",
    "images": ["./assets/img/productos/coraline.webp"]
  }
]
```

| Campo | Tipo | Notas |
|---|---|---|
| `id` | número | Obligatorio |
| `name` | texto | Obligatorio |
| `collections` | arreglo de texto | Valores que usa el sitio: `destacados`, `ofertas`, `vendidos`. Se pueden agregar etiquetas propias |
| `category` | texto | Alimenta los filtros del catálogo |
| `theme` | texto | Alimenta los filtros del catálogo |
| `price` | número | Precio de lista en pesos |
| `discount` | entero 1–99, opcional | Porcentaje. Si está, el precio vigente es `price × (1 − discount/100)` redondeado al peso. Si `collections` incluye `ofertas`, es obligatorio |
| `offerEndsAt` | fecha ISO 8601 con zona, opcional | Hasta cuándo vale la oferta. La asigna el administrador desde el panel. El slider de ofertas cuenta hacia atrás hasta la fecha más próxima. Solo aplica a productos con `discount` |
| `rating`, `reviewCount` | número, entero | Promedio y total de reseñas. Los calcula el servidor a partir de las reseñas; el panel no los captura (valen `0` al crear) |
| `description` | texto | |
| `size` | texto, opcional | La ficha lo muestra como dato informativo ("Tamaño: 5 cm"). Si viene vacío, no se muestra nada |
| `images` | arreglo de texto, mínimo 1 | Primera imagen = principal. Rutas relativas al sitio o URLs absolutas, siempre algo que el navegador pueda abrir tal cual |
| `isNew` | booleano, opcional | Muestra la etiqueta "Nuevo" |
| `soldOut` | booleano, opcional | Deshabilita "Agregar" y muestra "Agotado" |

Fin de la oferta: el frontend no recalcula precios por fecha, solo cuenta hacia atrás en el slider. Cuando `offerEndsAt` ya pasó, el servidor debe dejar de enviar `discount` y `offerEndsAt`, quitar `ofertas` de `collections` y no aplicar el descuento en cotizaciones ni pedidos.

La ficha de producto no muestra selector de color ni de tamaño ni calculadora de envío: solo aparece lo que el panel de administración capture. Cuando se definan colores o tamaños elegibles hay que agregarlos aquí (ver sección 9).

### GET /api/productos/{id}

Mismo objeto que arriba. Si no existe, `404`: el frontend muestra "No encontramos este producto". El `id` llega de `producto.html?id=3`.

### Escritura (solo administrador)

El panel de administración (`Panel.html`) usa estas rutas con el esquema de la tabla de arriba. Las respuestas de error siguen la sección 8; sin sesión `401`, con sesión de cliente `403`.

- `POST /api/productos` crea y responde `201` con el producto (con `id`). `rating` y `reviewCount` no se envían.
- `PUT /api/productos/{id}` reemplaza el producto completo: los campos opcionales que no vengan se borran. Responde `200` con el producto, o `404`.
- `DELETE /api/productos/{id}` responde `204`, o `404`.
- Límites que valida el servidor (el formulario del panel ya los respeta con `maxlength`): `name` 120, `category` 60, `theme` 60, cada elemento de `collections` 40, `description` 2000, `size` 40, cada elemento de `images` 500, máximo 10 imágenes, `price` mayor que 0 y hasta 1,000,000. Los errores llegan como `400` con `errores` (claves `name`, `description`, `category`, `theme`, `price`, `discount`, `offerEndsAt`, `size`, `images`, `collections`).
- `offerEndsAt` es una fecha y hora ISO 8601. El formulario del panel solo la deja capturar con una fecha futura y junto con `discount`; el servidor puede aplicar la misma regla (el simulado solo comprueba que sea una fecha válida).

### POST /api/imagenes

`multipart/form-data` con el campo `archivo`. El panel convierte la foto a WebP antes de subirla, pero el servidor no debe fiarse: verifica que sea WebP real (no la extensión), limita el tamaño a 10 MB y genera su propio nombre.

Responde `201 { "ruta": "./assets/img/productos/coraline.webp" }`. Esa `ruta` se guarda tal cual en `images` del producto, así que tiene que ser una ruta relativa al sitio o una URL absoluta que el navegador pueda abrir. Errores: `413` si pesa de más, `415` si no es WebP, `401` y `403`.

## 4. Contenido de portada

### GET /api/resenas?destacadas=true

```json
[
  {
    "id": 1,
    "productId": null,
    "author": "Nombre Apellido",
    "rating": 5,
    "comment": "Texto de la reseña.",
    "verifiedPurchase": true,
    "featured": true
  }
]
```

El frontend vuelve a filtrar por `featured`, así que basta con devolver las destacadas. Las reseñas de la ficha de producto salen del endpoint siguiente.

### GET /api/productos/{id}/resenas?limit=3

Reseñas de un producto para la ficha (`producto.html?id=3`). Función: `cargarResenasProducto(id, limite)` en `JS/api/resenas.js`.

```json
{
  "average": 4.7,
  "total": 305,
  "distribution": { "5": 234, "4": 56, "3": 11, "2": 3, "1": 1 },
  "reviews": [
    {
      "id": 301,
      "productId": 3,
      "author": "Nombre Apellido",
      "rating": 5,
      "title": "Se ve increíble en mi repisa",
      "comment": "Texto de la reseña.",
      "date": "2026-11-20",
      "verifiedPurchase": true
    }
  ]
}
```

- `limit` es el máximo de elementos en `reviews`. La ficha pide 3; qué reseñas devolver (recientes o mejor valoradas) lo decide el servidor.
- `average` y `total` salen de todas las reseñas aprobadas del producto, no solo de las que se devuelven. La ficha usa estos dos valores para el encabezado ("4.7 (305 reseñas)") y para el resumen de la sección de reseñas, así que los dos números siempre coinciden. `rating` y `reviewCount` del producto deben ser iguales a ellos.
- `distribution` es opcional (puede ser `null`): sin ella la ficha no dibuja las barras por estrella. Los porcentajes se calculan contra la suma de la distribución.
- Producto sin reseñas: `200` con `total: 0`, `average: 0` y `reviews: []`. No es un `404`; la ficha muestra "Sin reseñas todavía".
- `date` en formato `YYYY-MM-DD` (el frontend usa los primeros 10 caracteres). `title` y `verifiedPurchase` son opcionales.
- `404` si el producto no existe. Si la petición falla, solo la sección de reseñas muestra el aviso con "Reintentar"; el resto de la ficha sigue funcionando.
- Crear reseñas (`POST`) y verificar que el autor compró el producto quedan pendientes (sección 9).

### GET /api/novedades

```json
[
  {
    "id": 1,
    "slug": "como-elegir-el-filamento-ideal",
    "url": null,
    "category": "Guías",
    "title": "Cómo elegir el filamento ideal para tu proyecto",
    "excerpt": "Resumen corto.",
    "image": "https://…/imagen.jpg",
    "imageAlt": "Descripción de la imagen",
    "readingTime": 5,
    "publishedAt": null
  }
]
```

`url` en `null` = el título no es enlace. `publishedAt` en ISO 8601 o `null`.

### GET /api/tienda

Configuración que hoy vive en `data/store.json`:

```json
{
  "announcement": { "active": true, "text": "Impreso en CDMX · Envío gratis desde $999 MXN", "code": "BIENVENIDO10" },
  "freeShippingFrom": 999,
  "collections": [{ "name": "Figuras articuladas", "url": "productos.html?category=Figuras%20articuladas" }]
}
```

- `freeShippingFrom` (número, opcional) es el subtotal desde el que el envío es gratis. El carrito lo usa para la barra de "te faltan $X para el envío gratis"; si no viene o es `0`, la barra no aparece. En el checkout manda `faltanteEnvioGratis` de la cotización. Los dos números deben salir de la misma regla.
- `announcement.text` es texto libre: si el umbral cambia, cambia también aquí.

## 5. Checkout

El frontend nunca envía precios, descuentos ni totales. Solo manda ids y cantidades; el servidor calcula todo y responde con la cotización.

### POST /api/checkout/cotizacion

Se llama al cargar el checkout, al cambiar el envío, al aplicar o quitar un código y al entrar a los pasos 2 y 3. El carrito también la usa para validar un código de descuento: manda `codigo` e `items` y mira si vuelve `codigo` o `codigoError`.

Petición:

```json
{
  "items": [{ "id": 12, "cantidad": 2 }],
  "codigo": "BIENVENIDO10",
  "envio": "standard",
  "codigoPostal": "06600"
}
```

`codigo`, `envio` y `codigoPostal` pueden ser `null`. `codigoPostal`, cuando viene, son 5 dígitos.

Respuesta 200:

```json
{
  "lineas": [
    {
      "id": 12,
      "nombre": "Dragón articulado",
      "detalle": "Figuras · 20 cm",
      "imagen": "/assets/img/productos/dragon.webp",
      "cantidad": 2,
      "precioUnitario": 450.00,
      "subtotal": 900.00
    }
  ],
  "subtotal": 900.00,
  "codigo": "BIENVENIDO10",
  "codigoError": null,
  "porcentaje": 10,
  "descuento": 90.00,
  "opcionesEnvio": [
    { "id": "standard", "nombre": "Envío estándar", "costo": 99.00 },
    { "id": "express", "nombre": "Envío express", "costo": 189.00 }
  ],
  "envio": { "id": "standard", "nombre": "Envío estándar", "costo": 99.00 },
  "faltanteEnvioGratis": 99.00,
  "metodosPago": [
    { "id": "card", "nombre": "Tarjeta bancaria", "detalle": "Crédito o débito" },
    { "id": "transfer", "nombre": "Transferencia SPEI", "detalle": "Transferencia bancaria" },
    { "id": "oxxo", "nombre": "Pago en OXXO", "detalle": "Pago en efectivo" }
  ],
  "total": 909.00
}
```

Reglas:

- Los cupones los valida y los calcula el servidor; en el navegador no existe ninguna lista de códigos. Un código inválido o vencido no es un error: responde `200` con `"codigo": null`, `"codigoError": "mensaje"` y los totales sin descuento. No uses 4xx para esto. El carrito guarda solo `{ codigo, porcentaje }` en `localStorage` (`impal3d-codigo`) con lo que vuelve de aquí. `porcentaje` es entero entre 1 y 100.
- Si un producto ya no existe o no tiene stock, no lo incluyas en `lineas`; el frontend usa lo que llegue.
- `envio` es la opción elegida; si el id recibido no existe, devuelve la primera.
- `faltanteEnvioGratis` es `0` cuando ya aplica envío gratis o cuando la tienda no tiene envío gratis.
- `plazo` en `opcionesEnvio` y en `envio` es opcional. Si no viene, el checkout no muestra tiempo de entrega.
- `opcionesEnvio` y `metodosPago` pueden cambiar según el código postal o el monto.

### POST /api/pedidos

Requiere sesión: sin ella responde `401` (el frontend manda al usuario a `login.html?volver=checkout.html`). El cliente sale de la sesión, no del cuerpo de la petición.

Cabecera obligatoria: `Idempotency-Key: <uuid>`. El checkout genera una al abrirse y la reutiliza en cada reintento de esa misma visita. Si llega repetida, devuelve el mismo pedido y no crees otro. Sin la cabecera, `400` con `{ "mensaje": "..." }`.

Petición:

```json
{
  "cliente": {
    "email": "ana@correo.com",
    "telefono": "5512345678",
    "nombre": "Ana",
    "apellidos": "López Pérez",
    "aceptaNovedades": false
  },
  "direccion": {
    "calle": "Calle 5 de Mayo 20",
    "colonia": "Centro",
    "codigoPostal": "06000",
    "ciudad": "Cuauhtémoc",
    "estado": "Ciudad de México",
    "referencias": ""
  },
  "items": [{ "id": 12, "cantidad": 2 }],
  "codigo": "BIENVENIDO10",
  "envio": "standard",
  "pago": "card",
  "aceptaTerminos": true
}
```

Validar de nuevo todo en el servidor (Bean Validation) y recalcular precios con la base de datos. `telefono` son 10 dígitos y `codigoPostal` 5. `aceptaNovedades` es la casilla de suscripción al newsletter.

Respuesta 201:

```json
{
  "numero": "IMP-004512",
  "total": 909.00,
  "estado": "pendiente_pago",
  "pago": {
    "metodo": "transfer",
    "redirectUrl": null,
    "referencia": "IMP004512",
    "clabe": "646180000000000000",
    "vence": "5 de diciembre de 2026"
  }
}
```

- Tarjeta con pasarela externa: `pago.redirectUrl` con la URL de pago. El frontend redirige sin vaciar el carrito.
- La pasarela debe regresar a `/checkout.html?pedido=IMP-004512&estado=ok` (pago completado) o `...&estado=cancelado`. Con `ok` el frontend vacía el carrito y muestra el agradecimiento.
- SPEI y OXXO: `redirectUrl` en `null` y los datos de pago en `referencia`, `clabe` y `vence`.
- El estado real del pedido lo confirma el webhook de la pasarela, no el regreso del navegador.
- `409 { "mensaje": "..." }` si cambió un precio o la disponibilidad de algún producto. El frontend vuelve a cotizar y muestra ese mensaje.

Claves de `errores` (respuesta 400) que entiende el frontend: `cliente.email`, `cliente.telefono`, `cliente.nombre`, `cliente.apellidos`, `direccion.calle`, `direccion.colonia`, `direccion.codigoPostal`, `direccion.ciudad`, `direccion.estado`, `aceptaTerminos`.

Qué decide quién: en modo API el servidor decide los cupones, el umbral de envío gratis (`freeShippingFrom`), las tarifas de envío y los métodos de pago. En el frontend solo queda lo de la simulación local (`CODIGOS_LOCALES`, `ENVIO_ESTANDAR`, `ENVIO_EXPRESS` y `METODOS_PAGO` en `JS/api/checkout.js`) y el máximo de 10 por producto (`MAX_POR_PRODUCTO` en `JS/core/carrito-store.js`), que es un límite de la interfaz: el servidor debe aplicar el suyo.

## 6. Cuenta de usuario

Todo va con la sesión (cookie o token). Sin sesión, cualquier endpoint responde `401` y el panel muestra "Inicia sesión" con enlace a `login.html`.

### Usuario

`GET /api/cuenta/usuario`

```json
{ "nombre": "Ana", "apellido": "López", "correo": "ana@correo.com", "telefono": "5512345678" }
```

`PUT /api/cuenta/usuario` recibe el mismo objeto (`telefono` son 10 dígitos o va vacío) y devuelve el usuario guardado. Si se verifica el correo nuevo, responde con el correo vigente.

### Pedidos

`GET /api/cuenta/pedidos` devuelve el resumen, del más reciente al más antiguo:

```json
[{ "numero": "IMP-004512", "fecha": "2026-11-29T10:00:00-06:00", "estado": "pendiente_pago", "total": 299.00 }]
```

`GET /api/cuenta/pedidos/{numero}` devuelve el detalle. `404` si el pedido no existe o no es del usuario.

```json
{
  "numero": "IMP-004512",
  "fecha": "2026-11-29T10:00:00-06:00",
  "estado": "pendiente_pago",
  "articulos": [
    { "id": 12, "nombre": "Dragón articulado", "cantidad": 2, "precioUnitario": 100.00, "subtotal": 200.00, "imagen": "/assets/img/productos/dragon.webp" }
  ],
  "subtotal": 200.00,
  "descuento": 0,
  "codigo": null,
  "envio": { "nombre": "Envío estándar", "costo": 99.00 },
  "total": 299.00,
  "direccion": { "nombre": "Casa", "calle": "Calle 5 de Mayo 20", "colonia": "Centro", "codigoPostal": "06000", "ciudad": "Cuauhtémoc", "estado": "Ciudad de México" },
  "pago": { "metodo": "oxxo", "referencia": "12345678901234", "clabe": null, "vence": "3 de diciembre de 2026" },
  "seguimiento": { "paqueteria": "Estafeta", "guia": "0000000000", "url": "https://..." }
}
```

- `direccion` es una copia de la dirección usada al comprar; no debe cambiar si el usuario edita sus direcciones después.
- `seguimiento` es `null` hasta que haya guía. `url` puede ser `null`.
- `pago.referencia`, `clabe` y `vence` solo se muestran mientras el estado es `pendiente_pago`.
- `codigo`, `imagen` y `direccion.nombre` pueden ser `null`.

Valores de `estado` que entiende el panel:

| Código | Texto en pantalla |
|---|---|
| `pendiente_pago` | Pendiente de pago |
| `pagado` | Pago recibido |
| `en_produccion` | En producción |
| `enviado` | En camino |
| `entregado` | Entregado |
| `cancelado` | Cancelado |

Un código distinto se muestra tal cual, como "pendiente". Si se agregan estados, hay que añadirlos a `ESTADOS_PEDIDO` en `JS/components/cuenta/cuenta.js`.

### Direcciones

`GET /api/cuenta/direcciones`:

```json
[{ "id": 1, "nombre": "Casa", "calle": "Calle 5 de Mayo 20", "colonia": "Centro", "codigoPostal": "06000", "ciudad": "Cuauhtémoc", "estado": "Ciudad de México", "principal": true }]
```

- `POST /api/cuenta/direcciones` crea (sin `id` en el cuerpo) y devuelve la dirección.
- `PUT /api/cuenta/direcciones/{id}` edita y devuelve la dirección.
- `DELETE /api/cuenta/direcciones/{id}` responde `204`.

Reglas que debe aplicar el servidor: si `principal` es `true`, las demás pasan a `false`; si se elimina la principal, otra queda como principal; con una sola dirección, esa es la principal. Después de guardar o eliminar, el frontend vuelve a pedir la lista.

### Registro, inicio de sesión y recuperación

Pantallas: `login.html` (iniciar sesión, crear cuenta y recuperar contraseña) y `restablecer.html` (contraseña nueva). Funciones: `registrar()`, `iniciarSesion()`, `recuperarContrasena()` y `restablecerContrasena()` en `JS/api/auth.js`. Lo que cambie con Spring se ajusta solo en ese archivo.

`POST /api/auth/registro`

```json
{ "nombre": "Ana López", "correo": "ana@correo.com", "telefono": "5512345678", "contrasena": "Secreta123" }
```

- `201` con `{ "nombre": "Ana López", "correo": "ana@correo.com" }`. No inicia sesión: el frontend pasa a la vista de inicio de sesión con el correo ya escrito.
- `409` si el correo ya existe. `400` con `errores` (claves `nombre`, `correo`, `telefono`, `contrasena`). `429` si hay demasiados intentos.
- El frontend manda el correo sin espacios y en minúsculas, y el teléfono con 10 dígitos (sin código de país).
- `nombre` es el nombre completo en un solo campo, como lo pide el formulario. El panel de cuenta maneja `nombre` y `apellido` por separado: hay que decidir si el registro los separa o si el servidor divide el texto.
- Reglas que valida el frontend: contraseña de al menos 8 caracteres, con una mayúscula y un número. El servidor debe validarlas de nuevo y guardar solo el hash (BCrypt o Argon2); la contraseña viaja únicamente por HTTPS.

`POST /api/auth/iniciar-sesion`

```json
{ "correo": "ana@correo.com", "contrasena": "Secreta123", "recordarme": true }
```

- Modo `cookie`: `200` con `{ "nombre": "Ana López", "correo": "ana@correo.com", "rol": "cliente" }` y la cookie de sesión (`HttpOnly` y `Secure`). Con `recordarme` en `true` la cookie dura varios días; en `false` termina al cerrar el navegador.
- Modo `token`: el mismo cuerpo más `"token": "..."`. El frontend lo guarda y lo manda en `Authorization: Bearer`. Con `recordarme` en `true` queda en `localStorage`; en `false`, en `sessionStorage`. Si una respuesta `401` llega con un token guardado, el frontend lo borra.
- El frontend no usa el cuerpo para decidir permisos: lo consulta con `GET /api/auth/sesion`.
- `401` si el correo o la contraseña no coinciden, con el mismo mensaje en los dos casos para no revelar qué correos existen. `429` si hay demasiados intentos.
- Al entrar, el frontend regresa a la página de la que venía (parámetro `?volver=`, solo rutas internas `.html`, nunca `login.html`) y, si no hay, va a `cuenta.html` (constante `DESTINO_TRAS_ENTRAR` en `JS/components/auth/auth-form.js`).

`POST /api/auth/recuperar`

```json
{ "correo": "ana@correo.com" }
```

- `202` siempre, exista o no el correo: el frontend muestra el mismo aviso en los dos casos. `429` si hay demasiados intentos.
- Si el correo existe, el servidor envía un mensaje con el enlace `https://<sitio>/restablecer.html?token=<token>`. El token es de un solo uso y de poca vigencia (el simulado usa 30 minutos).

`POST /api/auth/restablecer`

```json
{ "token": "el-token-del-enlace", "contrasena": "NuevaSecreta123" }
```

- `204` si se guardó. Después, `restablecer.html` muestra el éxito con enlace a `login.html`.
- `400` con `errores.token` si el token no existe, venció o ya se usó: la pantalla muestra "Este enlace ya no es válido". `400` con `errores.contrasena` si no cumple las reglas (mismas que el registro): se muestra el mensaje junto al campo. `429` si hay demasiados intentos.
- El token se consume al usarse, y conviene cerrar las demás sesiones del usuario. `restablecer.html` lee `token` de la URL (máximo 512 caracteres) y no pide nada al servidor al abrirse.

En modo `'local'` las cuentas viven en `localStorage` (`impal3d_usuarios`, con la contraseña convertida a SHA-256) y la sesión en `impal3d_sesion`. Sirve para probar las pantallas, no es seguridad real, y necesita `localhost` o HTTPS porque usa Web Crypto. Con "Recordarme" la sesión local queda en `localStorage`; sin él, en `sessionStorage`.

También en modo local, `cuenta.html` y `checkout.html` piden sesión. Los datos de la cuenta (usuario y direcciones) se guardan por correo en `localStorage` (`impal3d-cuenta:<correo>`) y los pedidos son de ejemplo. El panel de administración queda abierto en modo local para poder trabajar sin backend (constante `EXIGIR_ADMIN_EN_LOCAL` en `JS/core/acceso.js`); para probar la puerta, ponerla en `true` y sembrar una sesión de administrador desde la consola:

```js
localStorage.setItem('impal3d_sesion', JSON.stringify({ nombre: 'Admin', correo: 'admin@impal3d.com', rol: 'admin' }));
```

### Sesión y roles

`GET /api/auth/sesion` (`obtenerSesion()` en `JS/api/auth.js`). Lo usan el ícono de usuario del encabezado, el checkout y el panel de administración.

```json
{ "nombre": "Ana López", "correo": "ana@correo.com", "rol": "cliente" }
```

- `200` con ese objeto si hay sesión; `401` si no la hay. El frontend solo trata el `401` como "sin sesión"; cualquier otro error (red, `500`) muestra "No pudimos comprobar tu sesión" en el menú y en el checkout, y "No pudimos comprobar tu acceso" en el panel de administración (con "Reintentar"), y no deja pasar.
- En modo `token`, si no hay token guardado el frontend ni siquiera llama a este endpoint: lo toma como "sin sesión".
- `rol`: `cliente` o `admin` (el frontend compara sin distinguir mayúsculas). Cualquier otro valor se trata como `cliente`.
- Efectos en pantalla: el ícono de usuario abre un menú (sin sesión: iniciar sesión y crear cuenta; con sesión: mi perfil, mis pedidos, cerrar sesión y, si es admin, panel de administración). El checkout exige sesión. El panel de administración exige `rol: admin`; con otro rol muestra "No tienes permiso".
- En modo `cookie` esta misma ruta sirve para que el navegador reciba la cookie `XSRF-TOKEN` antes de su primer `POST` (ver sección 10).
- Estas puertas son solo comodidad: la seguridad real se aplica en el servidor.

`POST /api/auth/cerrar-sesion` (`cerrarSesion()` vive en `JS/api/auth.js` y `JS/api/cuenta.js` la reexporta). Responde `204`. El frontend lo llama y luego va al inicio, aunque falle; en modo `token` borra el token guardado. En modo local también borra la sesión de prueba.

### Favoritos

Hoy viven en el navegador (`localStorage`, clave `impal3d-favoritos`, módulo `JS/core/favoritos.js`) y el panel los lee de ahí. Cuando el backend los guarde por usuario harán falta `GET`, `POST` y `DELETE /api/cuenta/favoritos`; el único archivo que habría que adaptar es `JS/core/favoritos.js`.

## 7. Formularios, desarrollo y servidor simulado

### Newsletter

`POST /api/subscribe` con `{ "email": "ana@correo.com" }`.

- Con `CONFIG.servicios.newsletter` en `'externo'` (hoy) lo atiende el backend Node (`backend/server.js`, `http://localhost:3000` en local y el dominio de Hostinger en producción). Responde `200 { "ok": true }` y envía el correo de bienvenida. Variables en `backend/.env` (plantilla en `backend/.env.example`): `EMAIL_USER`, `EMAIL_PASS`, `SITE_URL`, `PORT`.
- Con `'api'` el frontend llama a `{baseUrl}/subscribe` y espera `200 { "ok": true }`, `400` con `errores.email` o `429`.

### Formulario de contacto

- Con `CONFIG.servicios.contacto` en `'externo'` (hoy), `enviarContacto()` hace `POST` con `FormData` a la URL del `action` del formulario (`JS/components/contacto/contact-form.js`, hoy Formspree). Campos: `nombre`, `correo`, `telefono`, `asunto`, `mensaje`, `privacidad`. Responde `2xx` si salió bien.
- Con `'api'` manda `POST {baseUrl}/contacto` en JSON:

```json
{
  "nombre": "Ana López",
  "correo": "ana@correo.com",
  "telefono": "5512345678",
  "asunto": "cotizacion",
  "mensaje": "Quiero cotizar una figura de 20 cm.",
  "aceptaPrivacidad": true
}
```

`asunto` es `cotizacion`, `pedido` o `informacion`. `mensaje` va de 10 a 2000 caracteres y `telefono` son 10 dígitos. Responde `204`, o `400` con `errores`, o `429`. Conviene un límite de envíos por IP.

### Panel de administración (servidor de desarrollo)

`node backend/dev-productos.cjs` (puerto 4000, abre `http://localhost:4000/Panel.html`) no valida sesión ni rol: es solo para desarrollo. Sirve el sitio y expone `GET` y `POST /api/productos`, `PUT` y `DELETE /api/productos/{id}` y `POST /api/imagenes`, con el mismo esquema en inglés de la sección 3. Escribe directo en `data/productos.json` y guarda las fotos en `assets/img/productos/`. Para trabajar con sesión, roles y CSRF de verdad, usa el servidor simulado de abajo.

### Servidor simulado de Spring

`node backend/mock-api.cjs` levanta, sin instalar nada, una API que cumple este contrato y se comporta como se espera de Spring: sesión por cookie o por token, CSRF, CORS, límite de intentos, cupones, pedidos con `Idempotency-Key`, recuperación de contraseña, cuenta, reseñas y escritura de productos con subida de imágenes. Sirve para probar el sitio en modo `api` antes de que exista el backend real, y es la referencia de cómo debería responder Spring. Los datos viven en memoria y se pierden al apagarlo. Opciones y usuarios de prueba: `docs/conectar-con-el-back.md`.

## 8. Errores

| Estado | Cuerpo | Qué hace el frontend |
|---|---|---|
| 0 | (sin respuesta) | Muestra "No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo." o, si se acabó el tiempo, "El servidor tardó demasiado en responder" |
| 400 | `{ "errores": { "campo": "Mensaje" } }` | Marca cada campo y regresa al paso donde está (checkout) o al formulario (cuenta) |
| 401 | `{ "mensaje": "..." }` o vacío | Muestra "Inicia sesión" (o manda a `login.html?volver=…` en checkout y panel de administración) |
| 403 | `{ "mensaje": "..." }` | Hay sesión pero sin permiso (un cliente llamando a un endpoint de administrador), o falló el CSRF. El panel muestra el mensaje o uno genérico |
| 404 | `{ "mensaje": "..." }` | "No encontramos…" |
| 409 | `{ "mensaje": "El precio de un producto cambió" }` | Vuelve a cotizar y muestra el mensaje (checkout) |
| 413 · 415 | `{ "mensaje": "..." }` | Subida de imagen demasiado grande o que no es WebP |
| 429 | `{ "mensaje": "..." }` | "Demasiados intentos. Inténtalo de nuevo en unos minutos." |
| otros 4xx/5xx | `{ "mensaje": "..." }` | Muestra el mensaje o uno genérico |

Una respuesta `2xx` que no sea JSON se trata como error: el mensaje avisa de revisar `CONFIG.baseUrl`, que casi siempre significa que la ruta cayó en una página HTML en vez de en la API.

Claves de `errores` en la cuenta: `nombre`, `apellido`, `correo`, `telefono`, `calle`, `colonia`, `codigoPostal`, `ciudad`, `estado`.

Claves de `errores` en el registro: `nombre`, `correo`, `telefono`, `contrasena`. En `login.html`, el `401` siempre muestra "Correo o contraseña inválidos." (aunque el servidor mande otro texto), el `409` del registro "Este correo ya está registrado." y el `429` "Demasiados intentos"; cualquier otro error muestra `mensaje` si viene en la respuesta.

Claves de `errores` al restablecer la contraseña: `token` y `contrasena`.

## 9. Pendiente de definir con el backend

- Idioma de los nombres de campo: catálogo, reseñas, novedades y tienda ya van en inglés (`name`, `price`, `images`, `freeShippingFrom`…). Checkout, cuenta, autenticación y contacto siguen en español (`correo`, `contrasena`, `codigoPostal`, `cantidad`, `opcionesEnvio`…). Hay que decidir antes de generar las clases de Java si se migra todo al inglés; en el frontend es un cambio mecánico pero amplio (`JS/api`, formularios, páginas de cuenta y checkout, servidor simulado, pruebas y este contrato).
- Autenticación: el frontend soporta cookie y token. Falta elegir cuál usar en producción (guía en `docs/conectar-con-el-back.md`), la verificación del correo, el límite exacto de intentos, el acceso con Google y si el registro separa nombre y apellido.
- Administración completa: pedidos, cupones, inventario, reseñas y novedades. El panel de productos ya usa el esquema en inglés y sube imágenes.
- Crear reseñas (`POST /api/productos/{id}/resenas`), moderación y verificación de compra. La lectura ya está definida en la sección 4.
- Opciones de producto elegibles (colores, tamaños): la ficha no dibuja selectores hasta que el panel los capture. Propuesta: `colors` y `sizes` como arreglos de texto, con precio o inventario por variante si hace falta.
- Pasarela de pago, webhooks, facturación e IVA.
- Cálculo de envío por código postal y paquetería.
- Favoritos por usuario.
- Estados del pedido y notificaciones por correo.

## 10. Qué resuelve el backend y qué es solo comodidad del frontend

Las puertas del frontend (menú del ícono de usuario, checkout y panel de administración) ordenan la experiencia, pero cualquiera puede saltárselas desde la consola del navegador. La seguridad real vive en el servidor.

| Tema | Frontend (comodidad) | Backend (obligatorio) |
|---|---|---|
| Quién es el usuario | Consulta `GET /api/auth/sesion` y pinta nombre y menú | Autenticar con cookie de sesión (`HttpOnly`, `Secure`, `SameSite`) o con token. Guardar contraseñas con BCrypt o Argon2 |
| Roles | Oculta el panel y muestra "No tienes permiso" si `rol` no es `admin` | Guardar el rol (`CLIENTE` o `ADMIN`) en la base de datos y devolverlo en `/api/auth/sesion`. Nunca aceptar un rol que mande el navegador |
| Comprar solo con sesión | Sin sesión, el checkout manda a `login.html?volver=checkout.html` | `POST /api/pedidos` exige sesión (`401`) y toma al cliente de la sesión, no del cuerpo de la petición |
| Cuenta propia | `401` → "Inicia sesión" | `/api/cuenta/**` autenticado. Cada usuario ve solo sus pedidos, direcciones y favoritos (`404` si el pedido no es suyo) |
| Panel de administración | Oculta el panel a quien no es admin | Las escrituras de productos (`POST`, `PUT`, `DELETE`) y `POST /api/imagenes` con `hasRole('ADMIN')`. Sin permiso, `403` |
| Precios y totales | Muestra lo que recibe | Recalcular precios, descuentos, envío y cupones con la base de datos y validar todos los campos otra vez |
| Ofertas | Cuenta hacia atrás hasta `offerEndsAt` | Quitar `discount`, `offerEndsAt` y la colección `ofertas` cuando la fecha pasa, y no aplicar el descuento en cotizaciones ni pedidos |
| Reseñas | Muestra `average` y `total` que llegan | Calcular promedio, total y distribución; aceptar reseñas solo de usuarios con sesión y, si se quiere, solo de quien compró |
| CSRF | En modo `cookie`, lee la cookie `XSRF-TOKEN` y manda `X-XSRF-TOKEN` en `POST`, `PUT` y `DELETE` | Si la sesión es cookie: validar el token CSRF y responder `403` si falta o no coincide. Detalle abajo |
| CORS | — | Solo si sitio y API están en dominios distintos: permitir ese origen exacto y las cabeceras `Content-Type`, `Authorization`, `Idempotency-Key` y `X-XSRF-TOKEN` |
| Abuso | Muestra "Demasiados intentos" con `429` | Límite de intentos en inicio de sesión, registro, recuperación, restablecer, suscripción y contacto |
| Recuperar contraseña | Muestra siempre el mismo aviso | Token de un solo uso y poca vigencia; `202` exista o no el correo; cerrar las demás sesiones al restablecer |
| Verificar correo | No existe | Enlace de confirmación antes de permitir comprar (por definir) |

Detalle de Spring Security: una API REST sin sesión debe responder `401`, no `403` ni una redirección a una página de login. Se logra con `authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED))`. Con otro código, el frontend no distingue "sin sesión" de "error" en `GET /api/auth/sesion`.

CSRF en modo cookie. La cookie `XSRF-TOKEN` va con `Path=/`, sin `HttpOnly` (el frontend tiene que leerla) y con `SameSite=Lax`, y el servidor la entrega en la primera respuesta que dé, incluso en un `401`. Las páginas `login.html`, `restablecer.html` y similares no consultan nada al abrirse, así que su primer `POST` saldría sin cookie: por eso el frontend, cuando no la encuentra, hace antes un `GET /api/auth/sesion` para recibirla (una vez por carga de página). Si el servidor no entrega la cookie en esa primera respuesta, ese primer `POST` recibe `403`.

En modo `token` no hay cookies ni CSRF. Con el sitio y la API en orígenes distintos, el servidor debe permitir el origen exacto del sitio (no `*`) y los métodos `GET, POST, PUT, DELETE, OPTIONS`, contestar los preflight con `2xx` y poner las cabeceras CORS también en las respuestas de error: si faltan, el navegador oculta el `401` o el `400` y el sitio muestra "No pudimos conectar con el servidor".
