# The Coffee Room

Web de pedidos de la cafetería, implementada en **Angular 22** a partir del mockup de Figma.
Componentes standalone, señales (`signal`, `computed`), sin Zone.js y rutas con carga diferida.
Consume la API REST de Spring Boot del proyecto de DWES (`/api/v1`). Todo funciona contra la API real:
no hay datos simulados.

## Arrancar

1. Arranca el backend en `http://localhost:8081` con su base de datos cargada (ver el README del back).
   La URL está en `src/entornos/entorno.desarrollo.ts`.
2. Arranca el front:

```bash
npm install
npm start          # http://localhost:4200  (entra por localhost, no por 127.0.0.1: CORS)
npm run build      # compilación de producción en dist/
```

En la pestaña **Red** del navegador se ven las peticiones a `localhost:8081` y las subidas a Cloudinary.

## Roles y cuentas de prueba

Son las cuentas del script SQL del back (`db/cafeteria.sql`).

| Rol     | Email                          | Contraseña   | Inicio          | Vistas |
| ------- | ------------------------------ | ------------ | --------------- | ------ |
| Público | —                              | —            | `/carta`        | Carta, Detalle del producto, Cómo pedir, Acceder, Crear cuenta |
| Cliente | `carlos.gomez@gmail.com`       | `cliente123` | `/carta`        | Mi pedido, Descuento y confirmación, Historial de pedidos, Mi perfil (con sus cupones) |
| Cliente | `maria.lopez@yahoo.com`        | `cliente123` | `/carta`        | Igual; tiene el cupón personal `SOLOMARIA` |
| Barista | `marcos.barista@cafeteria.com` | `barista123` | `/barista/cola` | Cola de pedidos, Nuevo pedido de barra, Disponibilidad, Turno |
| Admin   | `gerencia@cafeteria.com`       | `admin123`   | `/admin/carta`  | Resumen, Gestión de carta, Editar producto, Cupones, Solicitudes CineTown, Informes |

La barra lateral cambia de menú según el rol, y los guards impiden entrar en vistas de otro rol
(la protección real la hace la API: los guards solo ocultan pantallas).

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
│                    presentacion.ts (grupos de la carta), calculos.ts, validaciones.ts, formato.ts…
├── rutas.ts
└── configuracion-aplicacion.ts
src/entornos       → URL de la API y datos de Cloudinary (desarrollo / producción)
```

## Comunicación con la API

- **Un solo punto de acceso**: `ServicioApi` hace GET, POST, PUT, PATCH y DELETE con `HttpClient`.
  Los componentes nunca hacen peticiones: se las piden a los servicios.
- **Dos capas de modelos**: `models/api.ts` copia el JSON de la API tal cual (`precioVenta`, `idCategoria`,
  `numeroTurno`, enums en MAYÚSCULAS…) y `utils/mapeadores.ts` lo convierte en los modelos de pantalla.
  Si la API cambia un campo, solo se toca el mapeador.
- **Parámetros en la URL** (`HttpParams`): filtros y paginación de la carta
  (`GET /productos?nombre=&categoriaId=&categoriaId=&disponible=&precioMaximo=&sinAlergenoId=&page=&size=`),
  listado de pedidos (`?estado=&desde=&sort=fecha,desc&page=&size=`) e informes (`?fecha=`, `?desde=&hasta=&limite=`).
  Los arrays se envían repetidos (`?categoriaId=a&categoriaId=b`).
- **Errores**: la API responde siempre con `ProblemDetail` (`{ status, title, detail, errores? }`).
  `traducirError` muestra `detail` (p. ej. el motivo de una regla de negocio en un 422) o, en un 400 de
  validación, los mensajes de `errores` por campo.
- **Lo calcula siempre el servidor**: precio de cada línea (RN-03), descuento (RN-06/07), IVA (RN-05) y turno
  (RN-09). El carrito enseña una previsión y, al confirmar, se muestra el pedido que devuelve `POST /pedidos`.
  Los cupones se validan con `POST /cupones/validar`, no en el navegador.
- **Actualización periódica**: la cola de pedidos del barista (pantalla destacada) se recarga cada 15 s;
  *Historial de pedidos* consulta el estado del turno cada 30 s mientras haya un pedido en curso, e *Informes*
  se refresca cada 30 s.
- **Imágenes**: cada producto trae su `imagenUrl` (alojada en Cloudinary). Al crear o editar un producto,
  el admin elige una imagen y el navegador la sube directamente a Cloudinary con un *upload preset* unsigned;
  la URL que devuelve se envía a la API al guardar. El back nunca recibe el archivo ni el API Secret sale del servidor.

### Endpoints que usa cada servicio

| Servicio | Endpoints |
| --- | --- |
| Productos | `GET /productos` · `GET /productos/{id}` · `GET /productos/retirados` · `POST /productos` · `PUT /productos/{id}` · `PATCH /productos/{id}/disponibilidad` · `DELETE /productos/{id}` |
| Categorías y alérgenos | `GET /categorias` · `POST /categorias` · `PUT /categorias/{id}` · `PATCH /categorias/{id}/disponibilidad` · `GET /alergenos` · `POST /alergenos` · `PUT /alergenos/{id}` |
| Pedidos | `POST /pedidos` · `GET /pedidos` · `GET /pedidos/{id}` · `PATCH /pedidos/{id}/estado` |
| Cupones | `GET /cupones` · `GET /cupones/mios` · `POST /cupones` · `POST /cupones/validar` |
| Informes | `GET /informes/ventas-dia` · `GET /informes/productos-top` |
| Autenticación | `POST /auth/login` · `POST /auth/registro` |
| Imágenes | `POST https://api.cloudinary.com/v1_1/<cloud>/image/upload` (fuera de la API) |

## Reglas de negocio (las aplica la API; el cliente las anticipa)

- Precios con **IVA del 10 % incluido**; el resumen separa base imponible e IVA (RN-05).
- **Cupón y socio FitZone no se suman**: se aplica solo el descuento mayor y el total nunca es negativo (RN-07).
- Cupón válido si existe, está activo, vigente, con usos, el subtotal **supera** el mínimo y, si es personal,
  coincide el email (RN-06).
- Máximo 15 productos por pedido y de 1 a 20 unidades por línea (RN-04). Un producto agotado o retirado
  —o de una categoría agotada— no se puede pedir (RN-02).
- Flujo del pedido: pendiente → en preparación → listo → entregado; solo se cancela si está pendiente (RN-08).
- "Retirar" un producto es una baja lógica: desaparece de la carta pero se conserva en el historial (RN-01).
- Los informes cuentan solo pedidos entregados (RN-10).

## Clases de dominio (POO)

- `models/descuento.ts`: clase abstracta `Descuento` con las subclases `DescuentoPorcentaje`,
  `DescuentoImporteFijo` y `DescuentoSocioFitZone` (hereda de `DescuentoPorcentaje`). Cada una
  redefine `calcularImporte()` / `describir()`; el carrito compara cupón y socio con el mismo método `aplicar()`.
- `models/linea-carrito.ts`: clase `LineaCarrito` con `total`, `esCobrable` y `aLineaDePedido()`.

## Limitaciones conocidas

- **Grupos de la carta** (Bebidas · Comida): la API no los envía; se asignan por id de categoría en
  `src/app/utils/presentacion.ts`. Una categoría nueva cae en «Comida» hasta que se añada allí.
- **Datos del local** (dirección, teléfono, email y horario) en `src/app/utils/negocio.ts`: son de ejemplo.
- Las opciones de cada línea (tipo de leche…) son orientativas: la API no las guarda.
- El descuento de socio FitZone del carrito es una previsión: lo concede el servidor solo si la API de FitZone
  confirma que el DNI es de un socio activo.
- El DNI que se pide al crear la cuenta no se guarda: la API de registro no lo admite. El descuento de socio
  se aplica escribiendo el DNI al confirmar el pedido.
