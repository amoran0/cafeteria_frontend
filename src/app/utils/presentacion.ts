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

const IMAGEN_POR_PRODUCTO: Record<string, { imagen: string; imagenDetalle?: string }> = {
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a01': { imagen: 'img/espresso.jpg' }, // Café Espresso
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a02': { imagen: 'img/cafe-con-leche.jpg' }, // Café con Leche
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a03': { imagen: 'img/iced-caramel-macchiato.jpg' }, // Iced Caramel Macchiato
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a04': { imagen: 'img/cappuccino.jpg' }, // Cappuccino Italiano
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a05': { imagen: 'img/tostada-tomate.jpg' }, // Tostada con Tomate y Aceite
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a06': { imagen: 'img/tostada-aguacate-huevo.jpg' }, // Tostada de Aguacate y Huevo
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a07': { imagen: 'img/croissant.jpg' }, // Croissant de Mantequilla
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a08': { imagen: 'img/carrot-cake.jpg' }, // Tarta de Zanahoria
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a09': { imagen: 'img/zumo-naranja.jpg' }, // Zumo de Naranja Natural
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a10': { imagen: 'img/smoothie-antiox.jpg' }, // Smoothie Antiox
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11': { imagen: 'img/te-matcha.jpg' }, // Té Verde Matcha
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a12': { imagen: 'img/rooibos-canela.jpg' }, // Rooibos con Canela
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a13': { imagen: 'img/chai-latte.jpg' }, // Chai Latte
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a14': { imagen: 'img/napolitana-chocolate.jpg' }, // Napolitana de Chocolate
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a15': { imagen: 'img/muffin-arandanos.jpg' }, // Muffin de Arándanos
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a18': { imagen: 'img/desayuno-completo.jpg' }, // Desayuno Completo
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a19': { imagen: 'img/combo-dulce.jpg' }, // Combo Dulce
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a21': { imagen: 'img/suplemento-soja.jpg' }, // Suplemento Bebida de Soja
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22': { imagen: 'img/pumpkin-spice-latte.jpg' }, // Pumpkin Spice Latte
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a23': { imagen: 'img/cafe-cortado.jpg' }, // Café Cortado
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a24': { imagen: 'img/cafe-americano.jpg' }, // Café Americano
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a25': { imagen: 'img/cafe-bombon.jpg' }, // Café Bombón
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a26': { imagen: 'img/flat-white.jpg' }, // Flat White
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a27': { imagen: 'img/mocha-blanco.jpg' }, // Mocha Blanco
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a28': { imagen: 'img/cold-brew.jpg' }, // Cold Brew
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a29': { imagen: 'img/te-earl-grey.jpg' }, // Té Earl Grey
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a30': { imagen: 'img/poleo-menta.jpg' }, // Poleo Menta
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a16': { imagen: 'img/cheesecake-frutos-rojos.jpg' }, // Cheesecake de Frutos Rojos
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a17': { imagen: 'img/brownie-chocolate-nueces.jpg' }, // Brownie de Chocolate y Nueces
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a20': { imagen: 'img/suplemento-avena.jpg' }, // Suplemento Bebida de Avena
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a32': { imagen: 'img/tostada-jamon-iberico.jpg' }, // Tostada de Jamón Ibérico
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33': { imagen: 'img/sandwich-mixto.jpg' }, // Sándwich Mixto
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a34': { imagen: 'img/bagel-salmon.jpg' }, // Bagel de Salmón
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a35': { imagen: 'img/ensaimada.jpg' }, // Ensaimada
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a36': { imagen: 'img/palmera-chocolate.jpg' }, // Palmera de Chocolate
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a37': { imagen: 'img/croissant-integral-mermelada.jpg' }, // Croissant Integral con Mermelada
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a38': { imagen: 'img/tarta-santiago.jpg' }, // Tarta de Santiago
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a39': { imagen: 'img/tarta-chocolate.jpg' }, // Tarta de Chocolate
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a40': { imagen: 'img/tarta-manzana.jpg' }, // Tarta de Manzana
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a41': { imagen: 'img/zumo-verde-detox.jpg' }, // Zumo Verde Detox
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a42': { imagen: 'img/batido-platano-avena.jpg' }, // Batido de Plátano y Avena
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a43': { imagen: 'img/limonada-casera.jpg' }, // Limonada Casera
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44': { imagen: 'img/desayuno-saludable.jpg' }, // Desayuno Saludable
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a45': { imagen: 'img/combo-merienda.jpg' }, // Combo Merienda
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a46': { imagen: 'img/combo-salado.jpg' }, // Combo Salado
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a47': { imagen: 'img/suplemento-almendra.jpg' }, // Suplemento Bebida de Almendra
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a48': { imagen: 'img/suplemento-shot-espresso.jpg' }, // Suplemento Shot de Espresso
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a49': { imagen: 'img/suplemento-nata-montada.jpg' }, // Suplemento Nata Montada
  'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a50': { imagen: 'img/chocolate-churros.jpg' }, // Chocolate con Churros
};

export function imagenesDeProducto(idProducto: string): { imagen?: string; imagenDetalle?: string } {
  return IMAGEN_POR_PRODUCTO[idProducto] ?? {};
}
