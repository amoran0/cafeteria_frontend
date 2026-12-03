import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ServicioNotificaciones } from '../../services/servicio-notificaciones';

/** Contenedor de toasts de Bootstrap (abajo a la derecha). Se monta una vez, en la estructura de la aplicación. */
@Component({
  selector: 'app-notificaciones',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toast-container contenedor" aria-live="polite" aria-atomic="false">
      @for (notificacion of servicio.notificaciones(); track notificacion.id) {
        <div class="toast fade" [class.show]="notificacion.visible" role="status">
          <div class="toast-header">
            <span class="punto" aria-hidden="true"></span>
            <strong class="titulo">{{ notificacion.titulo }}</strong>
            <button type="button" class="btn-close" aria-label="Cerrar aviso" (click)="servicio.cerrar(notificacion.id)"></button>
          </div>
          <div class="toast-body">{{ notificacion.texto }}</div>
        </div>
      }
    </div>
  `,
  styles: `
    .contenedor {
      position: fixed;
      right: 24px;
      bottom: 24px;
      z-index: 1090;
      pointer-events: none;
    }
    .toast {
      pointer-events: auto;
    }
    .titulo {
      margin-right: auto;
    }
    .punto {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      margin-right: 8px;
      background: var(--color-exito);
    }
  `,
})
export class Notificaciones {
  protected readonly servicio = inject(ServicioNotificaciones);
}
