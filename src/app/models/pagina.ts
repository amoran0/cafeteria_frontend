export interface PaginaResultados<T> {
  content: T[];
  /** Número de página (empieza en 0). */
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
