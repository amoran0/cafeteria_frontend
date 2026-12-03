import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  input,
  output,
  viewChild,
} from '@angular/core';

/**
 * Ventana de confirmación para acciones que no se pueden deshacer (modal de Bootstrap, sin su JavaScript).
 * Sustituye al `confirm()` del navegador: se le da estilo, no bloquea la página y se cierra con Esc o con el fondo.
 *
 * @example
 * <app-dialogo-confirmacion [abierto]="!!pedidoACancelar()" titulo="¿Cancelar el pedido?"
 *   textoAceptar="Cancelar pedido" (aceptar)="cancelar()" (cerrar)="pedidoACancelar.set(null)">
 *   El cliente tendrá que volver a pedirlo.
 * </app-dialogo-confirmacion>
 */
@Component({
  selector: 'app-dialogo-confirmacion',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'abierto() && cerrar.emit()' },
  template: `
    @if (abierto()) {
      <div class="modal-backdrop fade show"></div>
      <div class="modal fade show visible" role="dialog" aria-modal="true" aria-labelledby="dialogo-titulo" (click)="cerrar.emit()">
        <div class="modal-dialog modal-dialog-centered" (click)="$event.stopPropagation()">
          <div class="modal-content">
            <div class="modal-header">
              <h2 class="modal-title t-titulo-3" id="dialogo-titulo">{{ titulo() }}</h2>
              <button type="button" class="btn-close" aria-label="Cerrar" (click)="cerrar.emit()"></button>
            </div>
            <div class="modal-body t-pequeno atenuado"><ng-content /></div>
            <div class="modal-footer">
              <button #botonVolver type="button" class="boton boton--discreto" (click)="cerrar.emit()">{{ textoVolver() }}</button>
              <button type="button" class="boton boton--peligro" (click)="aceptar.emit()">{{ textoAceptar() }}</button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
  styles: `
    .visible {
      display: block;
    }
    .modal-footer {
      gap: 8px;
    }
  `,
})
export class DialogoConfirmacion {
  readonly abierto = input(false);
  readonly titulo = input.required<string>();
  readonly textoAceptar = input('Confirmar');
  readonly textoVolver = input('Volver');

  /** El usuario confirma la acción. */
  readonly aceptar = output<void>();
  /** El usuario cierra sin confirmar (botón, Esc o clic en el fondo). */
  readonly cerrar = output<void>();

  private readonly botonVolver = viewChild<ElementRef<HTMLButtonElement>>('botonVolver');

  constructor() {
    // Al abrirse, el foco va a «Volver»: un Enter despistado no ejecuta la acción destructiva
    afterRenderEffect(() => this.botonVolver()?.nativeElement.focus());
  }
}
