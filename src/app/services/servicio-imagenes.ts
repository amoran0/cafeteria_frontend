import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { entorno } from '../../entornos/entorno';

/** Lo que interesa de la respuesta de Cloudinary al subir una imagen. */
interface RespuestaSubidaCloudinary {
  secure_url: string;
}

/**
 * Sube las imágenes de los productos directamente a Cloudinary con un preset unsigned:
 * el API Secret nunca sale del servidor y nuestra API solo guarda la URL (`imagenUrl`).
 * No pasa por `ServicioApi` porque no es nuestra API; por lo mismo, el interceptor no le añade el token.
 */
@Injectable({ providedIn: 'root' })
export class ServicioImagenes {
  private readonly clienteHttp = inject(HttpClient);
  private readonly urlSubida = `https://api.cloudinary.com/v1_1/${entorno.cloudinary.cloudName}/image/upload`;

  /** Devuelve la URL pública (https) de la imagen subida. */
  subir(archivo: File): Observable<string> {
    const datos = new FormData();
    datos.append('file', archivo);
    datos.append('upload_preset', entorno.cloudinary.uploadPreset);
    return this.clienteHttp.post<RespuestaSubidaCloudinary>(this.urlSubida, datos).pipe(
      map((respuesta) => respuesta.secure_url),
      catchError((errorHttp: HttpErrorResponse) =>
        throwError(
          () =>
            new Error(
              errorHttp.status === 0
                ? 'No se puede conectar con Cloudinary. Comprueba tu conexión.'
                : `Cloudinary no ha aceptado la imagen: ${errorHttp.error?.error?.message ?? errorHttp.message}`,
            ),
        ),
      ),
    );
  }
}
