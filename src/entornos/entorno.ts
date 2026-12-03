export const entorno = {
  produccion: true,
  /** Relativa: nginx sirve el front y reenvía /api al backend en el mismo dominio. */
  urlApi: '/api/v1',
  cloudinary: { cloudName: 'trf5yom8', uploadPreset: 'coffee_room_productos' },
};
