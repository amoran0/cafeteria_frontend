export const entorno = {
  produccion: false,
  /** API de Spring Boot (DWES). Apache ocupa el 8080, por eso la API va en el 8081. */
  urlApi: 'http://localhost:8081/api/v1',
  /** Imágenes de los productos. Ninguno de los dos datos es secreto: el preset es unsigned. */
  cloudinary: { cloudName: 'trf5yom8', uploadPreset: 'coffee_room_productos' },
};
