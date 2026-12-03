import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

type TonoEtiqueta = 'exito' | 'informacion' | 'peligro' | 'advertencia' | 'neutro' | 'acento';

const TEXTO_Y_TONO_POR_ESTADO: Record<string, [string, TonoEtiqueta]> = {
  disponible: ['Disponible', 'exito'],
  agotado: ['Agotado', 'peligro'],
  retirado: ['Retirado', 'peligro'],
  activo: ['Activo', 'informacion'],
  pendiente: ['Pendiente', 'advertencia'],
  en_preparacion: ['En preparación', 'informacion'],
  listo: ['Listo', 'exito'],
  entregado: ['Entregado', 'neutro'],
  cancelado: ['Cancelado', 'neutro'],
  personal: ['Personal', 'informacion'],
  caducado: ['Caducado', 'peligro'],
  inactivo: ['Inactivo', 'neutro'],
};

@Component({
  selector: 'app-etiqueta-estado',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display:inline-flex' },
  // Sin fondo en toda la web: el tono lo da el color del texto (el fondo queda solo para los avisos)
  template: `<span [class]="'insignia insignia--' + tonoFinal()">{{ textoFinal() }}</span>`,
  styles: `
    .insignia {
      font-size: 13px;
    }
  `,
})
export class EtiquetaEstado {
  readonly estado = input<string>();
  readonly texto = input<string>();
  readonly tono = input<TonoEtiqueta>();

  protected readonly textoFinal = computed(() => this.texto() ?? TEXTO_Y_TONO_POR_ESTADO[this.estado() ?? '']?.[0] ?? this.estado() ?? '');
  protected readonly tonoFinal = computed(() => this.tono() ?? TEXTO_Y_TONO_POR_ESTADO[this.estado() ?? '']?.[1] ?? 'neutro');
}
