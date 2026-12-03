import { GrupoCarta } from '../models/producto';

// Datos de presentación que la API no envía, asignados por id.

const GRUPO_POR_CATEGORIA: Record<string, GrupoCarta> = {
  'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a01': 'bebida', // Cafés Clásicos
  'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a02': 'bebida', // Cafés Especiales y Fríos
  'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a03': 'bebida', // Tés e Infusiones
  'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a04': 'comida', // Tostadas y Salados
  'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a05': 'comida', // Bollería Artesanal
  'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a06': 'comida', // Tartas y Repostería
  'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a07': 'bebida', // Zumos y Batidos Naturales
  'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a08': 'comida', // Combos Desayuno
  'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a09': 'bebida', // Bebidas Vegetales / Extras
  'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a10': 'bebida', // Especiales de Temporada
  'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11': 'comida', // Bocadillos y Sándwiches
  'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a12': 'comida', // Sin Gluten
  'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a13': 'bebida', // Chocolates y Cacao
};

/** Las categorías nuevas que cree el admin van al grupo «Comida» hasta que se asignen aquí. */
export function grupoDeCategoria(idCategoria: string): GrupoCarta {
  return GRUPO_POR_CATEGORIA[idCategoria] ?? 'comida';
}

export function categoriasDelGrupo(grupo: GrupoCarta, idsCategorias: string[]): string[] {
  return idsCategorias.filter((idCategoria) => grupoDeCategoria(idCategoria) === grupo);
}
