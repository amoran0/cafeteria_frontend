export type Alergeno = string;


export type GrupoCarta = 'cafe' | 'comida' | 'frios';

/**
 * - `disponible`: se puede pedir.
 * - `agotado`: retirado temporalmente por el barista (se repone).
 * - `retirado`: baja definitiva de la carta, solo la gestiona el admin.
 */
export type EstadoProducto = 'disponible' | 'agotado' | 'retirado';

export interface Categoria {
  id: string;
  nombre: string;
  /** Grupo para los filtros rápidos: no viene de la API, se asigna en `utils/presentacion.ts`. */
  grupo: GrupoCarta;
  /** Categoría agotada por completo (RF-03). */
  disponible: boolean;
  productosActivos: number;
}

export interface Producto {
  id: string;
  nombre: string;
  descripcion: string;
  /** Precio final con IVA (10 %) incluido · `precioVenta` en la API. */
  precio: number;
  categoriaId: string;
  alergenos: Alergeno[];
  estado: EstadoProducto;
  /** Ruta relativa a /public, p. ej. `img/espresso.jpg`. No viene de la API (`utils/presentacion.ts`). */
  imagen?: string;
  imagenDetalle?: string;
  nota?: string;
}
