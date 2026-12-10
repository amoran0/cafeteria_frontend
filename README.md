# The Coffee Room, web de la cafetería

> **Desplegada:** la web está publicada con Tailscale en <https://tailscale.tail53049e.ts.net>.

Aplicación cliente de la cafetería CoffeeStation de SafaReyes (Caso 1): carta con filtros y alérgenos, carrito con cupón, seguimiento del turno, tablero de barra para el personal y gestión de carta, cupones e informes para la administración.

Consume la API REST de Spring Boot del proyecto de DWES ([cafeteria_backend](https://github.com/amoran0/cafeteria_backend)). **Todo funciona contra la API real: no hay datos simulados.**

Tecnologías: Angular 22 (componentes standalone, señales, sin Zone.js, rutas con carga diferida), TypeScript 6, RxJS, HttpClient y Bootstrap 5 (solo SCSS, sin su JavaScript).

## Requisitos

- Node.js 22.22+, 24.15+ o 26 (los que admite Angular 22) y npm
- La API del back en marcha con su base de datos cargada

## Puesta en marcha

### 1. API

Sigue la [puesta en marcha del back](https://github.com/amoran0/cafeteria_backend#puesta-en-marcha): crear el `.env`, cargar `db/cafeteria.sql` en PostgreSQL y arrancar con `./mvnw spring-boot:run`. La API queda en `http://localhost:8081/api/v1`.

El front la busca en esa dirección; está en `src/entornos/entorno.desarrollo.ts`:

| Fichero | `urlApi` | Cuándo se usa |
|---|---|---|
| `entorno.desarrollo.ts` | `http://localhost:8081/api/v1` | `npm start` |
| `entorno.ts` | `/api/v1` (relativa: nginx reenvía `/api` al back) | `npm run build` |

### 2. Front

```bash
npm install
npm start          # http://localhost:4200
```

Entra por `localhost`, no por `127.0.0.1`: el CORS del back solo admite `http://localhost:4200`.

### 3. Compilación de producción

```bash
npm run build      # ficheros estáticos en dist/the-coffee-room/browser
```

### Despliegue con Docker

El repo [cafeteria_despliegue](https://github.com/amoran0/cafeteria_despliegue) levanta todo junto (PostgreSQL, API y nginx con este front compilado) con `docker compose up -d --build`, y su script `actualizar.sh` baja los cambios de los tres repos y reconstruye.

## Cuentas de prueba

El personal viene en el script SQL del back:

| Rol | Email | Contraseña | Entra en |
|---|---|---|---|
| ADMIN | `gerencia@cafeteria.com` | `admin123!` | `/admin/carta` |
| BARISTA | `marcos.barista@cafeteria.com` | `barista123!` | `/barista/cola` |
| BARISTA | `sofia.barista@cafeteria.com` | `barista123!` | `/barista/cola` |
| BARISTA | `lucia.barista@cafeteria.com` | `barista123!` | `/barista/cola` |

**Clientes:** el script no trae ninguno; se crean en *Crear cuenta* (`/registro`). Para probar un cupón personal, regístrate con el email al que va asociado: `SOLOMARIA` (`maria.lopez@yahoo.com`) o `SOLOPATRICIA` (`patricia.romero@gmail.com`). Cupones públicos vigentes: `OTONO10` y `FINDE150`.

## Roles y vistas

| Rol | Vistas |
|---|---|
| Público | Carta, Detalle del producto, Cómo pedir, Acceder, Crear cuenta |
| Cliente | Lo público, más Mi pedido, Descuento y confirmación, Historial de pedidos (con seguimiento del turno) y Mi perfil (con sus cupones) |
| Barista | Cola de pedidos (pantalla destacada), Nuevo pedido de barra, Disponibilidad, Turno |
| Admin | Resumen, Gestión de carta, Editar producto, Cupones, Solicitudes CineTown, Informes |

La barra lateral cambia de menú según el rol y los guards impiden entrar en vistas de otro rol. La protección real la hace la API: los guards solo ocultan pantallas.

## Estructura

```
src/app
├── models         → api.ts: contrato con la API (mismos campos y enums que el JSON)
│                    producto.ts, pedido.ts, cupon.ts, usuario.ts, informe.ts, pagina.ts: modelos de pantalla
│                    descuento.ts, linea-carrito.ts: clases del dominio
├── services       → servicio-api (HttpClient) y uno por recurso: productos, pedidos, carrito, cupones,
│                    informes, autenticación, notificaciones; servicio-imagenes sube a Cloudinary
├── components     → reutilizables: estructura, barra lateral, tarjetas, etiquetas, avisos, paginador, mis cupones…
├── pages          → una carpeta por vista
├── guards         → guarda-rol.ts (sesión y rol, vía `data.roles`), guarda-sesion.ts (solo invitados)
├── interceptors   → interceptor-sesion.ts (añade `Authorization: Bearer <token>`; cierra sesión con 401)
├── utils          → mapeadores.ts (API ⇄ pantalla), filtros-carta.ts (parámetros de GET /productos),
│                    presentacion.ts (grupos de la carta), calculos.ts, validaciones.ts, formato.ts,
│                    almacen.ts (localStorage)…
├── rutas.ts
└── configuracion-aplicacion.ts
src/entornos       → URL de la API y datos de Cloudinary (desarrollo / producción)
src/bootstrap.scss → partes de Bootstrap que se usan, con sus colores mapeados a la paleta
```

## Comunicación con la API

- **Un solo punto de acceso**: `ServicioApi` hace GET, POST, PUT, PATCH y DELETE con `HttpClient`. Los componentes nunca hacen peticiones: se las piden a los servicios.
- **Dos capas de modelos**: `models/api.ts` copia el JSON de la API tal cual (`precioVenta`, `idCategoria`, `numeroTurno`, enums en MAYÚSCULAS…) y `utils/mapeadores.ts` lo convierte en los modelos de pantalla. Si la API cambia un campo, solo se toca el mapeador.
- **Parámetros en la URL** (`HttpParams`): filtros y paginación de la carta (`GET /productos?nombre=&categoriaId=&categoriaId=&disponible=&precioMaximo=&sinAlergenoId=&page=&size=`), listado de pedidos (`?estado=&desde=&sort=fecha,desc&page=&size=`) e informes (`?fecha=`, `?desde=&hasta=&limite=`). Los arrays se envían repetidos (`?categoriaId=a&categoriaId=b`).
- **Sesión**: el token JWT y los datos del usuario se guardan en `localStorage`, así que la sesión sobrevive a recargar la página. El interceptor añade el token a cada petición y, si la API responde 401 (token caducado), cierra la sesión.
- **Errores**: la API responde siempre con `ProblemDetail` (`{ status, title, detail, errores? }`). `traducirError` muestra `detail` (p. ej. el motivo de una regla de negocio en un 422) o, en un 400 de validación, los mensajes de `errores` por campo.
- **Lo calcula siempre el servidor**: precio de cada línea (RN-03), descuento (RN-06/07), IVA (RN-05) y turno (RN-09). El carrito enseña una previsión y, al confirmar, se muestra el pedido que devuelve `POST /pedidos`. Los cupones se validan con `POST /cupones/validar`, no en el navegador.
- **Actualización periódica**: la cola de pedidos del barista (pantalla destacada) se recarga cada 15 s y muestra hace cuánto se actualizó; *Historial de pedidos* consulta el estado del turno cada 30 s mientras haya un pedido en curso, e *Informes* se refresca cada 30 s.
- **Imágenes**: cada producto trae su `imagenUrl` (alojada en Cloudinary). Al crear o editar un producto, el admin elige una imagen (JPG, PNG o WebP de hasta 2 MB) y el navegador la sube directamente a Cloudinary con un *upload preset* unsigned; la URL que devuelve se envía a la API al guardar. El back nunca recibe el archivo y el API Secret no sale de Cloudinary.

En la pestaña **Red** del navegador se ven las peticiones a `localhost:8081` y las subidas a Cloudinary.

## Endpoints

Usa los 16 endpoints de negocio del caso, además del registro y el login. Todas las rutas van precedidas de `/api/v1`.

| # | Método | Ruta | Dónde se usa | Servicio |
|---|---|---|---|---|
| 1 | GET | `/productos` | Carta, Gestión de carta, Disponibilidad, Nuevo pedido de barra | Productos |
| 2 | GET | `/productos/{id}` | Detalle del producto, Editar producto | Productos |
| 3 | POST | `/productos` | Editar producto (alta) | Productos |
| 4 | PUT | `/productos/{id}` | Editar producto | Productos |
| 5 | PATCH | `/productos/{id}/disponibilidad` | Disponibilidad | Productos |
| 6 | DELETE | `/productos/{id}` | Editar producto (retirar) | Productos |
| 7 | GET | `/categorias` | Filtros de la carta, Disponibilidad, Gestión de carta | Productos |
| 8 | PATCH | `/categorias/{id}/disponibilidad` | Disponibilidad, Gestión de carta | Productos |
| 9 | POST | `/pedidos` | Confirmación del pedido (cliente y pedido de barra) | Pedidos |
| 10 | GET | `/pedidos/{id}` | Historial de pedidos (seguimiento del turno) | Pedidos |
| 11 | GET | `/pedidos` | Cola de pedidos, Historial de pedidos, Resumen | Pedidos |
| 12 | PATCH | `/pedidos/{id}/estado` | Cola de pedidos (avanzar o cancelar) | Pedidos |
| 13 | POST | `/cupones` | Cupones, Solicitudes CineTown | Cupones |
| 14 | POST | `/cupones/validar` | Descuento del pedido, Solicitudes CineTown | Cupones |
| 15 | GET | `/informes/ventas-dia` | Informes | Informes |
| 16 | GET | `/informes/productos-top` | Informes | Informes |
| — | POST | `/auth/login` · `/auth/registro` | Acceder, Crear cuenta | Autenticación |

Además de los 16, usa estos (están en el back):

| Método | Ruta | Para qué |
|---|---|---|
| GET | `/productos/retirados` | Reactivar productos dados de baja (con `PUT /productos/{id}` y `activa: true`) |
| POST · PUT | `/categorias` · `/categorias/{id}` | Crear y renombrar categorías |
| GET | `/alergenos` | Filtro de alérgenos de la carta y Gestión de carta |
| POST · PUT | `/alergenos` · `/alergenos/{id}` | Crear y renombrar alérgenos |
| GET | `/cupones` | Listado de cupones con sus usos |
| GET | `/cupones/mios` | Cupones del cliente en Mi perfil |

Y fuera de la API: `POST https://api.cloudinary.com/v1_1/<cloud>/image/upload` para subir las imágenes.

## Reglas de negocio (las aplica la API; el cliente las anticipa)

- Precios con **IVA del 10 % incluido**; el resumen separa base imponible e IVA (RN-05).
- **Cupón y socio FitZone no se suman**: se aplica solo el descuento mayor y el total nunca es negativo (RN-07).
- Cupón válido si existe, está activo, vigente, con usos, el subtotal **supera** el mínimo y, si es personal, coincide el email (RN-06).
- Máximo 15 productos por pedido y de 1 a 20 unidades por línea (RN-04). Un producto agotado o retirado —o de una categoría agotada— no se puede pedir (RN-02).
- Flujo del pedido: pendiente → en preparación → listo → entregado; solo se cancela si está pendiente (RN-08).
- "Retirar" un producto es una baja lógica: desaparece de la carta pero se conserva en el historial (RN-01).
- Los informes cuentan solo pedidos entregados (RN-10).

## Clases de dominio (POO)

- `models/descuento.ts`: clase abstracta `Descuento` con las subclases `DescuentoPorcentaje`, `DescuentoImporteFijo` y `DescuentoSocioFitZone` (hereda de `DescuentoPorcentaje`). Cada una redefine `calcularImporte()` / `describir()`; el carrito compara cupón y socio con el mismo método `aplicar()` sin saber de qué tipo es cada uno (polimorfismo).
- `models/linea-carrito.ts`: clase `LineaCarrito` con `total`, `esCobrable` y `aLineaDePedido()`.

## Librería de componentes (Bootstrap)

Se importa solo el SCSS de las piezas que se usan (`src/bootstrap.scss`), sin el reboot ni el JavaScript de Bootstrap, y sus variables `--bs-*` se mapean a la paleta de la web:

- **Toasts**: avisos de operación correcta (`ServicioNotificaciones`).
- **Modal**: ventana de confirmación (`DialogoConfirmacion`), en lugar de `confirm()`.
- **Spinners**: indicadores de carga.
- **Progress**: avance del pedido en curso.

## Limitaciones conocidas

- **Grupos de la carta** (Bebidas · Comida): la API no los envía; se asignan por id de categoría en `src/app/utils/presentacion.ts`. Una categoría nueva cae en «Comida» hasta que se añada allí.
- **Datos del local** (dirección, teléfono, email y horario) en `src/app/utils/negocio.ts`: son de ejemplo.
- Las opciones de cada línea (tipo de leche…) son orientativas: la API no las guarda.
- El descuento de socio FitZone del carrito es una previsión: lo concede el servidor solo si la API de FitZone confirma que el DNI es de un socio activo.
- El DNI que se pide al crear la cuenta no se guarda: la API de registro no lo admite. El descuento de socio se aplica escribiendo el DNI al confirmar el pedido.
- No hay *widget del complejo* (datos en directo de la API de otro caso).
