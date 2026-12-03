/** JSON de la API (/api/v1) tal como lo envía y recibe el backend. */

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
  /** URL de la imagen en Cloudinary; `null` si el producto no tiene. */
  imagenUrl: string | null;
  alergenos: AlergenoApi[];
}

/** Cada producto de `GET /productos` (proyección ProductoCartaVista): sin alérgenos ni `activa`. */
export interface ProductoCartaApi {
  idProducto: string;
  nombre: string;
  descripcion: string | null;
  precioVenta: number;
  disponible: boolean;
  imagenUrl: string | null;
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
  imagenUrl?: string | null;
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
  /** Pedidos no cancelados que lo han aplicado (RN-06, RN-08). */
  usos: number;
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
}

export interface ProductoTopApi {
  productoId: string;
  nombre: string;
  unidadesVendidas: number;
  totalVendido: number;
}

export type RolApi = 'ADMIN' | 'BARISTA' | 'CLIENTE';

/** El usuario se saca de los claims del token (`sub`, `nombre`, `rol`). */
export interface SesionApi {
  token: string;
}

export interface LoginPeticionApi {
  email: string;
  password: string;
}

export interface RegistroPeticionApi {
  email: string;
  password: string;
  confirmPassword: string;
}
