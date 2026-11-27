export type EstadoCupon = 'activo' | 'personal' | 'caducado' | 'agotado' | 'inactivo';

export interface Cupon {
  id: string;
  codigo: string;
  /** `porcentaje` (10 = 10 %) o `fijo` en euros. */
  tipo: 'porcentaje' | 'fijo';
  valor: number;
  descripcion: string;
  desde: string;
  /** `fechaFin` en la API (`null` = sin caducidad). */
  hasta: string | null;
  usos: number;
  usosMax: number;
  /** `importeMin` en la API: el subtotal debe SUPERARLO (RN-06). */
  minimoCompra: number;
  email?: string;
  activo: boolean;
}

export interface ResultadoValidacion {
  valido: boolean;
  motivo?: string;
  descuento?: number;
}

export interface SolicitudCineTown {
  referencia: string;
  recibida: string;
  codigo: string;
  descuentoFijo: number;
  desde: string;
  hasta: string;
  usosMax: number;
  minimoCompra: number;
  email: string;
}
