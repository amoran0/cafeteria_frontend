import { ChangeDetectionStrategy, Component, afterNextRender, computed, input, signal } from '@angular/core';
import { Icono, NombreIcono } from '../icono/icono';

export type TonoAviso = 'exito' | 'informacion' | 'peligro' | 'advertencia';

export interface ResultadoOperacion {
  tono: TonoAviso;
  texto: string;
}

// Los avisos de éxito van sin icono.
const ICONO_POR_TONO: Partial<Record<TonoAviso, NombreIcono>> = {
  informacion: 'informacion',
  peligro: 'circulo-alerta',
  advertencia: 'circulo-alerta',
};

@Component({
  selector: 'app-aviso',
  imports: [Icono],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.role]': "tono() === 'peligro' ? 'alert' : 'status'",
    // Aparece con el fundido de Bootstrap: .fade y, tras el primer render, .show
    class: 'fade',
    '[class.show]': 'visible()',
  },
  template: `
    <div class="aviso" [class]="'aviso aviso--' + tono()">
      @if (iconoDelTono(); as icono) {
        <app-icono [nombre]="icono" [tamano]="16" class="aviso__icono" />
      }
      <div class="aviso__cuerpo">
        @if (titulo()) {
          <strong class="aviso__titulo">{{ titulo() }}</strong>
        }
        <div class="aviso__texto"><ng-content /></div>
      </div>
      <ng-content select="[accion-aviso]" />
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    .aviso {
      display: flex;
      gap: 12px;
      align-items: flex-start;
      padding: 14px;
      border-radius: var(--radio-campo);
      font-size: 13px;
      line-height: 1.45;
    }
    .aviso__icono {
      margin-top: 1px;
    }
    .aviso__cuerpo {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .aviso__titulo {
      font: 700 14px var(--fuente-sans);
    }
    .aviso__texto {
      color: var(--color-texto);
    }
    .aviso--exito {
      background: var(--color-exito-fondo);
      color: var(--color-exito);
    }
    .aviso--informacion {
      background: var(--color-informacion-fondo);
      color: var(--color-informacion);
    }
    .aviso--peligro {
      background: var(--color-peligro-fondo);
      color: var(--color-peligro);
    }
    .aviso--advertencia {
      background: var(--color-advertencia-fondo);
      color: var(--color-advertencia);
    }
  `,
})
export class Aviso {
  protected readonly visible = signal(false);

  constructor() {
    afterNextRender(() => requestAnimationFrame(() => this.visible.set(true)));
  }

  readonly tono = input<TonoAviso>('informacion');
  readonly titulo = input<string>();
  protected readonly iconoDelTono = computed(() => ICONO_POR_TONO[this.tono()]);
}
