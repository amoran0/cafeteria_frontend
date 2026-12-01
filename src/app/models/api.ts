/**
 * Contrato con la API REST de DWES (Spring Boot · /api/v1).
 *
 * Estas interfaces son una copia EXACTA del JSON que envía y recibe el backend:
 * mismos nombres de campo, mismos valores de los enum (en MAYÚSCULAS) y mismos formatos
 * (UUID como string, fechas `yyyy-MM-dd`, fecha-hora `yyyy-MM-ddTHH:mm:ss`).
 * Los servicios convierten estos DTO en los modelos de pantalla con `utils/mapeadores.ts`.
 *
 * Los marcados con «NUEVO» todavía no existen en el backend y hay que añadirlos
 * (ver README · «Endpoints pendientes en el backend»).
 */

/** `Page<T>` de Spring Data serializada con `PageSerializationMode.VIA_DTO`. */
export interface PaginaApi<T> {
  content: T[];
  page: { size: number; number: number; totalElements: number; totalPages: number };
}

export interface ProblemaApi {
  status: number;
  title: string;
  detail: string;
  instance?: string;
  timestamp?: string;
  errores?: Record<string, string>;
}

export interface AlergenoApi {
  id: string;
  nombre: string;
}

export interface ProductoApi {
  id: string;
  categoriaId: string;
  nombre: string;
  descripcion: string | null;
  precioBase: number | null;
  /** Precio final con IVA (10 %) incluido. */
  precioVenta: number;
  disponible: boolean;
  /** `false` = baja lógica (RN-01). */
  activa: boolean;
  iva: number | null;
  alergenos: AlergenoApi[];
}

/** Cada producto de `GET /productos` (proyección ProductoCartaVista): sin alérgenos ni `activa`. */
export interface ProductoCartaApi {
  idProducto: string;
  nombre: string;
  descripcion: string | null;
  precioVenta: number;
  disponible: boolean;
  categoria: { idCategoria: string; nombre: string };
}

export interface ProductoPeticionApi {
  categoriaId: string;
  nombre: string;
  descripcion?: string | null;
  precioBase?: number | null;
  precioVenta: number;
  disponible?: boolean;
  activa: boolean;
  iva?: number | null;
  alergenosIds?: string[];
}

/** `GET /categorias` (ojo: el id se llama `idCategoria`). */
export interface CategoriaListadoApi {
  idCategoria: string;
  nombre: string;
  disponible: boolean;
  cantidadProductosActivos: number;
}

export interface CategoriaApi {
  id: string;
  nombre: string;
  disponible: boolean;
}

export type EstadoPedidoApi = 'PENDIENTE' | 'EN_PREPARACION' | 'LISTO' | 'ENTREGADO' | 'CANCELADO';

export interface LineaPedidoApi {
  productoId: string;
  nombre: string;
  cantidad: number;
  /** Precio vigente al crear el pedido (RN-03). */
  precioUnitario: number;
}

export interface PedidoApi {
  id: string;
  clienteId: string;
  /** Nº de pedidos creados ese día + 1 (RN-09). */
  numeroTurno: number;
  estado: EstadoPedidoApi;
  fecha: string;
  lineas: LineaPedidoApi[];
  subtotal: number;
  descuento: number;
  total: number;
  baseImponible: number;
  cuotaIva: number;
  /** Código del cupón aplicado; `null` si no hubo cupón (o ganó el descuento de socio). */
  codigoCupon: string | null;
}

/** Cuerpo de `POST /pedidos`. Totales, IVA y turno los calcula siempre el servidor. */
export interface PedidoPeticionApi {
  /** Un CLIENTE no lo manda: la API saca su ficha del token. */
  clienteId?: string | null;
  lineas: { productoId: string; cantidad: number }[];
  codigoCupon?: string | null;
  dniSocio?: string | null;
}

export type TipoCuponApi = 'FIJO' | 'PORCENTAJE';

export interface CuponApi {
  id: string;
  codigo: string;
  tipo: TipoCuponApi;
  valor: number;
  importeMin: number | null;
  maxUsos: number | null;
  fechaInicio: string | null;
  fechaFin: string | null;
  activo: boolean;
  email: string | null;
  /** NUEVO: pedidos no cancelados que usan el cupón (solo en `GET /cupones`). */
  usos?: number;
}

export interface CuponPeticionApi {
  codigo: string;
  tipo: TipoCuponApi;
  valor: number;
  importeMin?: number | null;
  maxUsos?: number | null;
  fechaInicio?: string | null;
  fechaFin?: string | null;
  email?: string | null;
  activo?: boolean;
}

export interface ValidacionCuponPeticionApi {
  codigo: string;
  subtotal: number;
  email?: string | null;
}

export interface ValidacionCuponApi {
  codigo: string;
  descuento: number;
  total: number;
}

export interface VentasDiaApi {
  numeroPedidos: number;
  total: number;
  base: number;
  iva: number;
  descuentos?: number;
}

export interface ProductoTopApi {
  productoId: string;
  nombre: string;
  unidadesVendidas: number;
  totalVendido: number;
}

export interface VentaFranjaApi {
  hora: number;
  total: number;
}

export type RolApi = 'ADMIN' | 'BARISTA' | 'CLIENTE';

export interface UsuarioApi {
  id: string;
  /** Id del Cliente asociado (solo rol CLIENTE). Es el que se usa en los pedidos. */
  clienteId: string | null;
  nombre: string;
  email: string;
  rol: RolApi;
  dni: string | null;
}

/** `LoginResponse` de la API: solo el token. El usuario se saca de sus claims (`sub`, `nombre`, `rol`). */
export interface SesionApi {
  token: string;
}

export interface LoginPeticionApi {
  email: string;
  password: string;
}

/** `UsuarioDTO` de la API. */
export interface RegistroPeticionApi {
  email: string;
  password: string;
  confirmPassword: string;
}
