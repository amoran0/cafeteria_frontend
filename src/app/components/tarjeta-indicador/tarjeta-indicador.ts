import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-tarjeta-indicador',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="tarjeta indicador">
      <span class="indicador__etiqueta">{{ etiqueta() }}</span>
      <strong class="t-titulo-2 tabular">{{ valor() }}</strong>
      @if (pista()) {
        <span class="indicador__pista" [class.es-correcto]="tonoPista() === 'correcto'" [class.es-alerta]="tonoPista() === 'alerta'">{{ pista() }}</span>
      }
    </div>
  `,
  styles: `
    :host { display: block; }
    .indicador { display: flex; flex-direction: column; gap: 14px; padding: 16px; height: 100%; }
    .indicador__etiqueta { font: 500 12px var(--fuente-sans); color: var(--color-texto-atenuado); }
    .indicador__pista { font-size: 12px; color: var(--color-texto-atenuado); }
    .indicador__pista.es-correcto { color: var(--color-exito); }
    .indicador__pista.es-alerta { color: var(--color-peligro); }
  `,
})
export class TarjetaIndicador {
  readonly etiqueta = input.required<string>();
  readonly valor = input.required<string | number>();
  readonly pista = input<string>();
  readonly tonoPista = input<'neutro' | 'correcto' | 'alerta'>('neutro');
}
