# Conectar el sitio con el backend de Spring

Guía para el equipo del backend y para quien despliegue el sitio. El contrato exacto está en `docs/openapi.yaml` y su explicación en `docs/api.md`; aquí está lo que hace falta para que las dos mitades hablen entre sí.

## 1. Qué trae listo el frontend

- Todas las llamadas pasan por `JS/api/`. Las pantallas no saben si los datos vienen del JSON de prueba o del servidor.
- Dos modos: `local` (JSON de prueba y `localStorage`, el actual) y `api` (llama al backend). Se cambia en `CONFIG`, en `JS/api/cliente.js`.
- Dos formas de sesión: `cookie` (cookie `HttpOnly` + token CSRF) y `token` (cabecera `Authorization: Bearer`).
- Manejo de errores uniforme: `400` con `errores` por campo, `401`, `403`, `404`, `409`, `429`, caída de red y tiempo agotado.
- Un servidor simulado (`backend/mock-api.cjs`) que cumple el contrato y se comporta como se espera de Spring. Con él se probó el sitio completo en modo `api`: registro, inicio de sesión, recuperar contraseña, carrito con cupones, checkout (transferencia, OXXO y tarjeta con redirección), pedido repetido con la misma `Idempotency-Key`, conflicto `409`, cuenta, panel de administración con subida de imágenes, sesión vencida, y CORS real entre dos orígenes.

Qué se probó y qué no:

| Configuración | Probada contra el simulado |
|---|---|
| `cookie`, sitio y API en el mismo origen | Sí |
| `token`, sitio y API en orígenes distintos con CORS | Sí |
| `cookie` entre orígenes o subdominios distintos | No (ver sección 3) |
| Spring real | No existe todavía: es lo que falta |

## 2. Probar ahora con el servidor simulado

Desde la raíz del proyecto, sin instalar nada (solo Node):

```
node backend/mock-api.cjs
```

Abre `http://localhost:8800/index.html` y en la consola del navegador:

```js
localStorage.setItem('impal3d-api', JSON.stringify({ modo: 'api', baseUrl: '/api' }));
```

Recarga. El sitio ya habla con la API simulada (en la consola verás "Modo api"). `localStorage.removeItem('impal3d-api')` regresa al modo local. Este ajuste solo funciona en `localhost` y `127.0.0.1`.

Datos de prueba:

| Qué | Valor |
|---|---|
| Cliente | `ana@correo.com` / `Secreta123` (tiene una dirección y el pedido `IMP-000900`) |
| Administrador | `admin@impal3d.mx` / `Admin12345` |
| Cupones | `BIENVENIDO10` (10 %) y `NAVIDAD15` (15 %) |
| Envío | Estándar $99 (gratis desde `freeShippingFrom` de `data/store.json`) y express $189 |
| Enlace de recuperar contraseña | Se imprime en la consola del servidor: `[correo] restablecer.html?token=…` |

Opciones (como `--nombre=valor` o variable de entorno en mayúsculas con guion bajo):

| Opción | Por defecto | Para qué |
|---|---|---|
| `--puerto` | `8800` | Puerto |
| `--autenticacion` | `cookie` | `cookie` o `token` |
| `--solo-api` | `0` | Con `1` no sirve el sitio, solo `/api` (para probar con el sitio en otro origen) |
| `--cors-origen` | vacío | Origen del sitio que se permite (por ejemplo `http://localhost:5501`). Vacío = sin CORS |
| `--sin-csrf` | `0` | Con `1` no exige el token CSRF |
| `--limite-intentos` | `5` | Intentos por minuto antes del `429` |
| `--pago-tarjeta` | `redirigir` | `redirigir` devuelve `redirectUrl` en pedidos con tarjeta; cualquier otro valor lo deja en `null` |

Sitio en Live Server (`http://localhost:5501`) y API en otro origen con token:

```
node backend/mock-api.cjs --autenticacion=token --solo-api=1 --cors-origen=http://localhost:5501 --puerto=8802
```

```js
localStorage.setItem('impal3d-api', JSON.stringify({ modo: 'api', baseUrl: 'http://localhost:8802/api', autenticacion: 'token' }));
```

Rutas de depuración (solo para desarrollo, no existen en Spring): `GET /__mock/estado`, `GET` y `DELETE /__mock/trafico` (registro de cada petición con sus cabeceras y respuestas), `POST /__mock/reiniciar` y `GET /__mock/token-recuperacion?correo=`. Los datos viven en memoria y se pierden al apagarlo. Cuando algo no quede claro del contrato, la respuesta del simulado es la referencia de cómo debe verse.

## 3. Elegir cómo viaja la sesión

| Situación | Usa | `baseUrl` |
|---|---|---|
| Sitio y Spring detrás del mismo dominio con un proxy inverso (`/api` va a Spring) | `cookie` | `'/api'` |
| Spring en otro dominio o subdominio (`api.impal3d.mx`) | `token` | URL completa de la API |
| Hosting compartido donde no se puede poner un proxy | `token` | URL completa de la API |

Por qué `token` para dominios distintos: una cookie que pone `api.impal3d.mx` solo la ve ese host, así que el sitio no puede leer la cookie `XSRF-TOKEN`; y entre sitios distintos los navegadores bloquean las cookies de terceros. `cookie` entre subdominios solo funciona si la cookie `XSRF-TOKEN` lleva `Domain=impal3d.mx`, CORS permite credenciales con el origen exacto y la cookie de sesión va con `SameSite` compatible; es posible, pero no está probado y no vale la pena si hay otra salida.

Con `token`, el token queda en `sessionStorage` (o `localStorage` con "Recordarme") y cualquier JavaScript de la página lo puede leer. Por eso la cookie `HttpOnly` es la opción más segura cuando se puede usar.

Proxy inverso mínimo para el caso `cookie` (nginx):

```nginx
location /api/ {
    proxy_pass http://127.0.0.1:8080;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

Con TLS terminado en el proxy, en Spring Boot agrega `server.forward-headers-strategy=framework` para que reconozca que la petición es HTTPS y marque las cookies como `Secure`.

## 4. Lo que tiene que hacer Spring

Los fragmentos de Java son de referencia, tomados de la documentación de Spring Security 6.5 (CSRF para aplicaciones de una sola página y CORS) y de las APIs de Spring Framework. No se compilaron aquí, así que hay que ajustar paquetes e imports al proyecto.

### 4.1 Respuestas de error

El frontend espera siempre JSON:

| Estado | Cuerpo |
|---|---|
| `400` | `{ "mensaje": "Revisa los datos.", "errores": { "cliente.email": "Escribe un correo válido." } }` |
| `401`, `403`, `404`, `409`, `413`, `415`, `429` | `{ "mensaje": "Texto para mostrar" }` |

Las claves de `errores` son los nombres de campo de la petición; en los objetos anidados, con punto (`cliente.email`, `direccion.calle`). Es justo lo que devuelve `FieldError.getField()` de Spring. Un `5xx` o una página HTML de error (la "Whitelabel") se muestra como error genérico, y una respuesta `2xx` que no sea JSON se trata como error.

```java
@RestControllerAdvice
public class ErroresApi {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<Map<String, Object>> datosInvalidos(MethodArgumentNotValidException excepcion) {
        Map<String, String> errores = new LinkedHashMap<>();
        excepcion.getBindingResult().getFieldErrors()
                .forEach(error -> errores.putIfAbsent(error.getField(), error.getDefaultMessage()));
        return ResponseEntity.badRequest().body(Map.of("mensaje", "Revisa los datos.", "errores", errores));
    }

    @ExceptionHandler({ HttpMessageNotReadableException.class, MissingRequestHeaderException.class })
    ResponseEntity<Map<String, String>> peticionInvalida(Exception excepcion) {
        return ResponseEntity.badRequest().body(Map.of("mensaje", "La petición no es válida."));
    }
}
```

Falta de `Idempotency-Key` en `POST /pedidos`: `400` con `mensaje`. Los `401` y `403` los genera Spring Security antes de llegar a los controladores, así que se configuran en la cadena de seguridad (4.2).

### 4.2 Sesión por cookie y CSRF

Reglas que el frontend da por hechas:

1. Sin sesión, las rutas protegidas responden `401`, no una redirección al login ni un `403`.
2. La cookie `XSRF-TOKEN` se entrega en la primera respuesta que dé el servidor a cualquier petición, incluso en un `401`.
3. Esa cookie lleva `Path=/`, no es `HttpOnly` y lleva `SameSite=Lax`.
4. En `POST`, `PUT` y `DELETE` el frontend manda su valor tal cual en `X-XSRF-TOKEN`. Si falta o no coincide, `403` con `{ "mensaje": "..." }`.
5. Las páginas con encabezado piden `GET /api/auth/sesion` al cargar (menú del usuario) y con eso reciben la cookie. Las que no tienen encabezado (`login.html`, `restablecer.html`) no piden nada al abrirse: si van a enviar un `POST` y todavía no recibieron la cookie, el frontend hace antes un `GET /api/auth/sesion` para recibirla (una vez por carga de página).

Configuración de referencia (Spring Security 6.1 o superior):

```java
@Configuration
@EnableWebSecurity
public class SeguridadConfig {

    @Bean
    SecurityFilterChain cadena(HttpSecurity http) throws Exception {
        CookieCsrfTokenRepository repositorioCsrf = CookieCsrfTokenRepository.withHttpOnlyFalse();
        repositorioCsrf.setCookieCustomizer(cookie -> cookie.path("/").sameSite("Lax"));

        http
            .cors(Customizer.withDefaults())
            .csrf(csrf -> csrf
                .csrfTokenRepository(repositorioCsrf)
                .csrfTokenRequestHandler(new SpaCsrfTokenRequestHandler()))
            .authorizeHttpRequests(rutas -> rutas
                .requestMatchers(HttpMethod.GET, "/api/productos/**", "/api/resenas", "/api/novedades", "/api/tienda").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/auth/registro", "/api/auth/iniciar-sesion", "/api/auth/recuperar",
                        "/api/auth/restablecer", "/api/checkout/cotizacion", "/api/subscribe", "/api/contacto").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/productos", "/api/imagenes").hasRole("ADMIN")
                .requestMatchers(HttpMethod.PUT, "/api/productos/*").hasRole("ADMIN")
                .requestMatchers(HttpMethod.DELETE, "/api/productos/*").hasRole("ADMIN")
                .anyRequest().authenticated())
            .exceptionHandling(errores -> errores
                .authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED))
                .accessDeniedHandler(sinPermiso()));

        return http.build();
    }

    private AccessDeniedHandler sinPermiso() {
        return (peticion, respuesta, excepcion) -> {
            respuesta.setStatus(HttpStatus.FORBIDDEN.value());
            respuesta.setContentType(MediaType.APPLICATION_JSON_VALUE);
            respuesta.setCharacterEncoding("UTF-8");
            respuesta.getWriter().write("{\"mensaje\":\"No tienes permiso para hacer esto.\"}");
        };
    }
}
```

Con `anyRequest().authenticated()`, `GET /api/auth/sesion`, `POST /api/auth/cerrar-sesion`, `POST /api/pedidos` y todo `/api/cuenta/**` exigen sesión y responden `401` si no la hay. El mismo `AccessDeniedHandler` contesta el `403` por rol y el `403` por CSRF.

El manejador de CSRF, tal como aparece en la documentación de Spring Security (el comentario que traía el original se pasó a esta explicación):

```java
final class SpaCsrfTokenRequestHandler implements CsrfTokenRequestHandler {
    private final CsrfTokenRequestHandler plain = new CsrfTokenRequestAttributeHandler();
    private final CsrfTokenRequestHandler xor = new XorCsrfTokenRequestAttributeHandler();

    @Override
    public void handle(HttpServletRequest request, HttpServletResponse response, Supplier<CsrfToken> csrfToken) {
        this.xor.handle(request, response, csrfToken);
        csrfToken.get();
    }

    @Override
    public String resolveCsrfTokenValue(HttpServletRequest request, CsrfToken csrfToken) {
        String headerValue = request.getHeader(csrfToken.getHeaderName());
        return (StringUtils.hasText(headerValue) ? this.plain : this.xor).resolveCsrfTokenValue(request, csrfToken);
    }
}
```

Para qué sirve cada parte:

- `csrfToken.get()` obliga a cargar el token en cada petición, y eso es lo que escribe la cookie en la primera respuesta (por defecto Spring lo carga solo cuando algo lo pide).
- Cuando la petición trae la cabecera, se usa el manejador sin XOR: el navegador devuelve el valor crudo de la cookie, y el manejador por defecto (con XOR) no lo reconoce y todo `POST` termina en `403` aunque la cookie esté bien.
- `Path=/` hace falta porque, si no se indica, Spring usa la ruta de contexto de la aplicación (por ejemplo `/api`) y las páginas del sitio (`/login.html`) no pueden leer la cookie.
- Según su documentación, Spring Security borra la cookie CSRF cuando el inicio o el cierre de sesión pasan por sus filtros. No hay que hacer nada: después de entrar o salir el sitio cambia de página y la siguiente pide `GET /api/auth/sesion`, que entrega una cookie nueva.

La cookie de sesión: `HttpOnly`, `Secure` y `SameSite=Lax` (`server.servlet.session.cookie.http-only=true`, `server.servlet.session.cookie.secure=true`, `server.servlet.session.cookie.same-site=lax`). Con `recordarme: true` debe durar varios días; con `false`, hasta cerrar el navegador.

### 4.3 Sesión por token

- `POST /api/auth/iniciar-sesion` responde `{ "nombre", "correo", "rol", "token" }`. El token es opaco para el frontend: puede ser un JWT o un identificador guardado en la base de datos.
- El frontend lo manda en `Authorization: Bearer <token>`. Si una respuesta `401` llega con un token guardado, lo borra.
- Con `recordarme: true` el token debe durar varios días; con `false`, lo que dure la visita.
- `POST /api/auth/cerrar-sesion` conviene que lo invalide en el servidor. Un JWT sin lista de revocación no se puede invalidar: en ese caso, dale una vida corta.
- Sin cookies no hay CSRF: en modo `token` no hace falta `X-XSRF-TOKEN` entre las cabeceras permitidas ni `setAllowCredentials(true)`.

### 4.4 CORS (solo si el sitio y la API están en orígenes distintos)

El `OPTIONS` previo (preflight) llega sin cookies ni token, por eso CORS se procesa antes que la seguridad: `.cors(Customizer.withDefaults())` en la cadena y un bean `UrlBasedCorsConfigurationSource`:

```java
@Bean
UrlBasedCorsConfigurationSource corsConfigurationSource() {
    CorsConfiguration configuracion = new CorsConfiguration();
    configuracion.setAllowedOrigins(List.of("https://www.impal3d.mx"));
    configuracion.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
    configuracion.setAllowedHeaders(List.of("Content-Type", "Authorization", "Idempotency-Key"));
    UrlBasedCorsConfigurationSource fuente = new UrlBasedCorsConfigurationSource();
    fuente.registerCorsConfiguration("/api/**", configuracion);
    return fuente;
}
```

- El origen va exacto (esquema, dominio y puerto), nunca `*`.
- En modo `token` no se envían cookies, así que no hace falta `setAllowCredentials(true)`. Con `cookie` entre orígenes sí, con `X-XSRF-TOKEN` en las cabeceras permitidas.
- Las respuestas de error también deben llevar las cabeceras CORS. Si faltan, el navegador oculta el `401` o el `400` y el sitio muestra "No pudimos conectar con el servidor".
- La subida de imágenes es `multipart/form-data`: `Content-Type` ya está permitido, pero hay que subir el límite de tamaño de Spring (`spring.servlet.multipart.max-file-size=10MB`).

### 4.5 JSON

- Campos opcionales del producto (`discount`, `offerEndsAt`, `size`, `isNew`, `soldOut`): omítelos cuando no aplican (`@JsonInclude(JsonInclude.Include.NON_NULL)` en ese objeto). El contrato no admite `discount: null`.
- Un `boolean isNew` con el método `isNew()` lo serializa Jackson como `new`, no como `isNew`. Anota el campo con `@JsonProperty("isNew")` y comprueba la respuesta.
- Fechas: `spring.jackson.serialization.write-dates-as-timestamps=false` y `OffsetDateTime` (o `ZonedDateTime`) para que salgan como `2026-11-29T10:00:00-06:00` y no como números o arreglos. Las reseñas llevan solo `YYYY-MM-DD`.
- Importes: `BigDecimal` con dos decimales; el frontend los lee como número.
- `204` sin cuerpo en `DELETE`, `POST /auth/cerrar-sesion` y `POST /auth/restablecer`; `202` sin cuerpo en `POST /auth/recuperar`; `204` en `POST /contacto`.
- Los arreglos vacíos van como `[]`, no como `null`.
- Los roles que el frontend entiende son `cliente` y `admin`; Spring los guarda como `ROLE_CLIENTE` y `ROLE_ADMIN`, así que hay que traducirlos en `GET /api/auth/sesion`.

### 4.6 Reglas de negocio que viven en el servidor

- Cupones: se validan solo en `POST /checkout/cotizacion` (un código inválido o vencido responde `200` con `codigo: null` y `codigoError`) y se recalculan en `POST /pedidos`. En el navegador no hay lista de códigos.
- Envío gratis: `freeShippingFrom` en `GET /tienda` y `faltanteEnvioGratis` en la cotización deben salir de la misma regla.
- Ofertas: cuando `offerEndsAt` pasa, deja de enviar `discount` y `offerEndsAt`, quita `ofertas` de `collections` y no apliques el descuento en cotizaciones ni pedidos. El frontend no recalcula precios por fecha.
- Disponibilidad: `soldOut` por producto. Los productos agotados no aparecen en `lineas` de la cotización y un pedido que los incluya responde `409` con `mensaje`.
- Pedido repetido: `Idempotency-Key` (UUID) obligatoria en `POST /pedidos`. Si la misma clave llega otra vez para el mismo usuario, devuelve el pedido ya creado con `201` y no crees otro. Una restricción única sobre (usuario, clave) lo resuelve incluso con dos peticiones simultáneas.
- Cantidad máxima por producto: 10 en la interfaz; el servidor debe aplicar su propio límite.
- Datos de pago: el pedido nace en `pendiente_pago`. Con tarjeta, `pago.redirectUrl` lleva a la pasarela y esta regresa a `/checkout.html?pedido=IMP-004512&estado=ok` o `...&estado=cancelado`. Lo que confirma el pago es el webhook de la pasarela, no ese regreso.
- Límite de intentos: `429` con `mensaje` en inicio de sesión (por correo, no solo por IP), registro, recuperar, restablecer, suscripción y contacto.
- Recuperar contraseña: `202` siempre. El correo lleva `https://<sitio>/restablecer.html?token=<token>`. Genera el token con `SecureRandom`, guarda solo su huella (SHA-256), vigencia corta (el simulado usa 30 minutos), un solo uso, y cierra las demás sesiones del usuario al restablecer.
- Cuenta propia: cada usuario ve solo sus pedidos y direcciones. Un pedido ajeno es `404`, no `403`.

### 4.7 Imágenes

`POST /api/imagenes` devuelve `{ "ruta": "..." }` y esa ruta se guarda tal cual en `images` del producto. El navegador la resuelve contra el origen del sitio, no contra el de la API: una ruta como `/uploads/x.webp` apunta al sitio. Con la API en otro dominio, devuelve una URL absoluta (`https://api.impal3d.mx/uploads/x.webp`) o sirve las imágenes también desde el dominio del sitio. En modo `api` las rutas relativas del tipo `./assets/img/productos/...` siguen funcionando mientras el sitio las tenga en su carpeta.

Verifica que el archivo sea WebP real (no la extensión), limita el tamaño a 10 MB y genera tu propio nombre de archivo; `413` y `415` con `mensaje`.

## 5. Pasar el sitio a modo `api`

1. En `JS/api/cliente.js`, `modo: 'local'` → `modo: 'api'`; `baseUrl` y `autenticacion` según la sección 3. Esos tres ajustes, y nada más, cambian entre desarrollo y producción.
2. Newsletter y contacto siguen en `externo` (backend Node y Formspree) hasta que Spring los implemente; entonces `servicios.newsletter` y `servicios.contacto` pasan a `'api'`.
3. `backend/dev-productos.cjs` y `backend/mock-api.cjs` son herramientas de desarrollo: no se despliegan.
4. El panel de administración deja de estar abierto en modo `api`: exige sesión con `rol: admin` (en local sigue abierto por comodidad, `EXIGIR_ADMIN_EN_LOCAL` en `JS/core/acceso.js`).

## 6. Orden sugerido para construir el backend

Cada bloque se puede probar con Postman (importando `docs/openapi.yaml`) y, al final, con el sitio en modo `api`.

1. Lectura: `GET /tienda`, `/productos`, `/productos/{id}`, `/resenas`, `/productos/{id}/resenas` y `/novedades`. Con esto el catálogo, la ficha y la portada funcionan.
2. Errores y seguridad base (secciones 4.1 y 4.2 o 4.3): cadena de seguridad, `401`/`403`, CSRF o token.
3. Sesión: `POST /auth/registro`, `/auth/iniciar-sesion`, `GET /auth/sesion`, `POST /auth/cerrar-sesion`.
4. Cuenta: usuario, direcciones y pedidos (`/cuenta/**`).
5. Compra: `POST /checkout/cotizacion` y `POST /pedidos` (con idempotencia y `409`).
6. Administración: escritura de productos y `POST /imagenes`.
7. Complementos: recuperar y restablecer contraseña, `POST /subscribe`, `POST /contacto`.

El modo es global: en `api` todo se pide al servidor. Mientras falten rutas, el sitio muestra el error de la que falte; para probar por partes, usa Postman o el simulado en las que todavía no existan.

## 7. Lista de verificación con el sitio

Con el backend real y el sitio en modo `api`, abre las herramientas de desarrollo del navegador (pestaña Red y pestaña Aplicación) y comprueba:

- [ ] Portada, catálogo y ficha cargan sin errores en la consola, y las imágenes se ven.
- [ ] Cookie mode: la primera respuesta del servidor trae `Set-Cookie: XSRF-TOKEN=...` con `Path=/`, sin `HttpOnly`.
- [ ] Cookie mode: la cookie de sesión es `HttpOnly`, `Secure` (con HTTPS) y `SameSite=Lax`.
- [ ] Crear cuenta: `201`, el formulario pasa a "Iniciar sesión" con el correo escrito. Un correo repetido da `409`.
- [ ] Iniciar sesión con datos incorrectos: `401`, mensaje "Correo o contraseña inválidos." Después de varios intentos: `429`.
- [ ] Iniciar sesión bien: el menú del usuario muestra el nombre; el panel de administración solo aparece con `rol: admin`.
- [ ] Un cliente que abre `Panel.html` ve "No tienes permiso"; y llamar a `POST /api/productos` con su sesión da `403`.
- [ ] Sin sesión, `GET /api/auth/sesion` responde `401` (no `302`, no `403`).
- [ ] Carrito: un cupón válido aplica el descuento; uno inválido muestra su `codigoError` sin romper nada.
- [ ] Checkout: el total que se muestra es el de la cotización; cambiar de envío vuelve a cotizar.
- [ ] Pedido por transferencia y por OXXO: muestra referencia y vigencia. Con tarjeta: redirige a la pasarela y, al volver con `estado=ok`, vacía el carrito.
- [ ] Doble clic en "Confirmar pedido" o reintento tras una falla de red: un solo pedido, el mismo `numero`.
- [ ] Un producto agotado entre la cotización y el pedido: `409` con mensaje y el checkout se vuelve a cotizar.
- [ ] Cuenta: editar datos, crear, editar y eliminar direcciones (la principal se reasigna) y ver el detalle de un pedido; el pedido de otra persona da `404`.
- [ ] Recuperar contraseña: el correo llega con `restablecer.html?token=...`; el enlace sirve una sola vez y el segundo intento muestra "Este enlace ya no es válido".
- [ ] Panel: crear un producto con descuento y fecha de fin, subir una foto, editarlo y eliminarlo; la foto se ve en la tienda.
- [ ] Un producto con `offerEndsAt` en el pasado ya no trae `discount` ni la colección `ofertas`.
- [ ] Errores de validación del servidor (`400`) aparecen junto al campo correcto.
- [ ] Con el servidor apagado, el sitio muestra "No pudimos conectar con el servidor" y no se queda cargando.
- [ ] Si el sitio y la API están en orígenes distintos: el preflight (`OPTIONS`) responde `2xx` para `POST /pedidos` y para la subida de imágenes, y los errores `401`/`400` también traen `Access-Control-Allow-Origin`.

## 8. Cuando algo falla

| Síntoma | Causa más probable |
|---|---|
| "No pudimos conectar con el servidor" en todo | `baseUrl` mal escrita, el servidor apagado, o CORS: abre la pestaña Red y mira si la petición salió y qué cabeceras trae la respuesta |
| "El servidor respondió algo que no es JSON. Revisa CONFIG.baseUrl" | La ruta cae en una página HTML (un `404` del servidor web, la página de inicio o una redirección al login) |
| El primer `POST` tras abrir `login.html` da `403` | La cookie `XSRF-TOKEN` no llega en la primera respuesta, o llega con `Path=/api` y la página no la puede leer |
| Todos los `POST` dan `403` aunque la cookie esté | Falta `SpaCsrfTokenRequestHandler`: el manejador por defecto no reconoce el valor crudo de la cookie |
| Inicia sesión bien pero `GET /auth/sesion` da `401` | La cookie de sesión es `Secure` y el sitio va por HTTP, o es de otro origen y el navegador no la manda |
| Spring responde `302` hacia `/login` | Falta `HttpStatusEntryPoint(UNAUTHORIZED)` en la cadena de seguridad |
| El preflight falla | Falta `Idempotency-Key`, `Authorization` o `Content-Type` en las cabeceras permitidas, o el origen no coincide exactamente |
| La foto subida no se ve | La `ruta` devuelta apunta al origen del sitio y no al de la API (sección 4.7) |
| Los productos nuevos no muestran "Nuevo" | Jackson serializó `isNew` como `new` (sección 4.5) |
| `offerEndsAt` llega como número o arreglo | Falta desactivar `write-dates-as-timestamps` |

## 9. Referencias

- Spring Security, CSRF para aplicaciones de una sola página: https://docs.spring.io/spring-security/reference/6.5.11/servlet/exploits/csrf.html
- Spring Security, CORS: https://docs.spring.io/spring-security/reference/6.5/servlet/integrations/cors.html
- `CookieCsrfTokenRepository.setCookieCustomizer` (desde Spring Security 6.1): https://github.com/spring-projects/spring-security/pull/12109
