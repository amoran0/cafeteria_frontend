/** Página de resultados ya aplanada por `mapearPagina` (la API la envía anidada en `page`). */
export interface PaginaResultados<T> {
  content: T[];
  /** Número de página (empieza en 0). */
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
