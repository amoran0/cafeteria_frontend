import { Injectable, signal } from '@angular/core';

interface Notificacion {
  id: number;
  titulo: string;
  texto: string;
  /** Controla la clase `.show` del toast de Bootstrap (fundido de entrada y salida). */
  visible: boolean;
}

const MILISEGUNDOS_VISIBLE = 4000;
/** Lo que dura la transición `.fade` de Bootstrap antes de quitar el toast del DOM. */
const MILISEGUNDOS_FUNDIDO = 200;

/**
 * Avisos breves de operaciones que han ido bien (toasts de Bootstrap).
 * Los errores no van aquí: se muestran junto al formulario o la acción que ha fallado.
 * La excepción es `informar()`, para botones sin sitio donde poner un mensaje (las tarjetas de la carta).
 */
@Injectable({ providedIn: 'root' })
export class ServicioNotificaciones {
  private readonly lista = signal<Notificacion[]>([]);
  readonly notificaciones = this.lista.asReadonly();
  private siguienteId = 1;

  /** Muestra un toast que se cierra solo a los pocos segundos. */
  exito(texto: string, titulo = 'Hecho'): void {
    this.mostrar(texto, titulo);
  }

  /** Explica por qué un botón no ha hecho nada cuando no hay otro sitio donde decirlo. */
  informar(texto: string, titulo = 'Aviso'): void {
    this.mostrar(texto, titulo);
  }

  private mostrar(texto: string, titulo: string): void {
    const id = this.siguienteId++;
    this.lista.update((notificaciones) => [...notificaciones, { id, texto, titulo, visible: false }]);
    // Se añade sin .show y se activa en el siguiente ciclo para que se vea el fundido de entrada
    setTimeout(() => this.cambiarVisible(id, true));
    setTimeout(() => this.cerrar(id), MILISEGUNDOS_VISIBLE);
  }

  cerrar(id: number): void {
    this.cambiarVisible(id, false);
    setTimeout(
      () => this.lista.update((notificaciones) => notificaciones.filter((n) => n.id !== id)),
      MILISEGUNDOS_FUNDIDO,
    );
  }

  private cambiarVisible(id: number, visible: boolean): void {
    this.lista.update((notificaciones) =>
      notificaciones.map((n) => (n.id === id ? { ...n, visible } : n)),
    );
  }
}
