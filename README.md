# IMP AL3D

Tienda en línea de impresión 3D de diseño y precisión: figuras articuladas, decoración, hogar, mascotas, modelos a escala y piezas personalizadas. Hecha en CDMX.

Este repositorio contiene el front de la tienda, construido con HTML, CSS y JavaScript modular, sin framework ni paso de compilación. El backend de producción es una API en Java con Spring y no forma parte de este repositorio.

## Qué incluye

- Catálogo de productos con filtros, detalle de producto y reseñas
- Carrito (mini carrito y página completa), checkout y cupones
- Cuenta de usuario con favoritos, inicio de sesión y restablecimiento de contraseña
- Blog, preguntas frecuentes, páginas legales y de contacto
- Suscripción al newsletter
- Panel de administración (`Panel.html`) con productos, pedidos, inventario, cupones, reseñas, clientes y métricas
- Página del equipo de desarrollo

## Páginas

| Página | Archivo |
| --- | --- |
| Inicio | `index.html` |
| Productos | `productos.html` |
| Detalle de producto | `producto.html` |
| Nosotros | `about.html` |
| Contacto | `contacto.html` |
| Preguntas frecuentes | `preguntas.html` |
| Blog | `articulo.html` |
| Carrito | `carrito.html` |
| Checkout | `checkout.html` |
| Cuenta | `cuenta.html` |
| Iniciar sesión | `login.html` |
| Restablecer contraseña | `restablecer.html` |
| Envíos | `envios.html` |
| Privacidad | `privacidad.html` |
| Términos y condiciones | `terminos.html` |
| Equipo de desarrollo | `desarrolladores.html` |
| Panel de administración | `Panel.html` |

## Tecnologías

- HTML5, CSS3 y JavaScript con módulos ES
- Bootstrap 6 (alpha) y Bootstrap Icons
- GSAP, ScrollTrigger y SplitText para las animaciones
- Tipografías Sora y DM Sans
- Node.js para el servidor de apoyo de desarrollo (`backend/`)

## Estructura

```
.
├── assets/img/       Imágenes: productos, categorías, banners, blog, marca y equipo
├── backend/          Servidor de apoyo en Node para desarrollo local
├── CSS/
│   ├── admin/        Estilos del panel de administración
│   └── components/   Estilos por componente
├── data/             Datos de la tienda en JSON: productos, reseñas, novedades, store y equipo
├── JS/
│   ├── admin/        Panel de administración
│   ├── api/          Acceso a datos y servicios
│   ├── components/   Componentes que generan el HTML de cada área
│   ├── core/         Arranque de página, carrito, favoritos, acceso y animaciones
│   └── pages/        Punto de entrada de cada página
└── *.html            Páginas del sitio
```

Cada página llama a `iniciarPagina` (`JS/core/pagina.js`), que monta el preloader, el header, el footer, el carrito y las animaciones, y después carga el contenido propio de la página.

## Cómo correrlo en local

El sitio usa módulos ES, así que no funciona abriendo los archivos con doble clic. Necesita un servidor local.

1. Abre la carpeta del proyecto en VS Code.
2. Instala la extensión Live Server.
3. Haz clic en "Go Live". El sitio queda en `http://127.0.0.1:5500/`.

Cualquier otro servidor estático sirve igual, por ejemplo `python -m http.server`.

### Servidor de apoyo

La carpeta `backend/` tiene un servidor en Node para trabajar sin el backend de Spring. Copia `.env.example` como `.env`, completa los valores, instala dependencias con `npm install` dentro de `backend/` y ejecútalo según los scripts de su `package.json`.

## Despliegue

El front se publica en Hostinger subiendo los archivos tal cual, sin compilar.

## Equipo de desarrollo

Proyecto desarrollado por un equipo de ocho personas, que rotaron por todas las áreas: Scrum Master, Product Owner, front end, back end y diseño.

| Integrante | GitHub |
| --- | --- |
| André García | [Andre1012](https://github.com/Andre1012) |
| Alexander Wences | [AlexW13Rift](https://github.com/AlexW13Rift) |
| Angélica Córdova | [acordovaorta1](https://github.com/acordovaorta1) |
| Elizabeth Candelario | [Eliza0427](https://github.com/Eliza0427) |
| Diego Segundo | [DiegoY2do](https://github.com/DiegoY2do) |
| Emanuel Flores | [juanemanflores](https://github.com/juanemanflores) |
| Isaac Cazales | [isaaccazalem](https://github.com/isaaccazalem) |
| Victor Caicedo | [VMCaicedo](https://github.com/VMCaicedo) |

La página del equipo se alimenta de `data/developers.json`. Para agregar o editar a una persona basta con cambiar ese archivo.