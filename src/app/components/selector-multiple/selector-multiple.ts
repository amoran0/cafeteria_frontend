import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, model, signal } from '@angular/core';

let siguienteId = 0;

/** Desplegable con casillas: mismo aspecto que `.selector`, pero se pueden marcar varias opciones. */
@Component({
  selector: 'app-selector-multiple',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'cerrarSiFuera($event)',
    '(keydown.escape)': 'cerrar(true)',
  },
  template: `
    <button
      #disparador
      type="button"
      class="selector disparador"
      [class.tiene-valor]="valor().length"
      [attr.aria-label]="etiqueta() + ': ' + resumen()"
      [attr.aria-expanded]="abierto()"
      [attr.aria-controls]="idPanel"
      (click)="abierto.set(!abierto())"
    >
      <span class="disparador__texto">{{ resumen() }}</span>
    </button>
    @if (abierto()) {
      <div class="panel" [id]="idPanel" role="group" [attr.aria-label]="etiqueta()">
        <ul class="panel__lista">
          @for (opcion of opciones(); track opcion) {
            <li>
              <label class="opcion" [class.esta-marcada]="valor().includes(opcion)">
                <input type="checkbox" [checked]="valor().includes(opcion)" (change)="alternar(opcion)" />
                <span>{{ opcion }}</span>
              </label>
            </li>
          }
        </ul>
        @if (valor().length) {
          <button type="button" class="panel__limpiar" (click)="valor.set([])">Quitar selección</button>
        }
      </div>
    }
  `,
  styles: `
    :host {
      position: relative;
      display: block;
    }
    .disparador {
      display: flex;
      align-items: center;
      text-align: left;
      color: var(--color-texto-atenuado);
    }
    .disparador.tiene-valor {
      color: var(--color-texto);
    }
    .disparador__texto {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .panel {
      position: absolute;
      top: calc(100% + 6px);
      left: 0;
      z-index: 20;
      width: 100%;
      min-width: 240px;
      padding: 6px;
      border: 1px solid var(--color-borde);
      border-radius: var(--radio-campo);
      background: var(--color-superficie);
      box-shadow: var(--sombra-flotante);
      animation: aparecer 0.15s ease-out both;
    }
    .panel__lista {
      list-style: none;
      margin: 0;
      padding: 0;
      max-height: min(320px, 50dvh);
      overflow-y: auto;
      overscroll-behavior: contain;
    }
    .opcion {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 40px;
      padding: 0 10px;
      border-radius: 7px;
      font-size: 14px;
      color: var(--color-texto);
      cursor: pointer;
      user-select: none;
    }
    .opcion:hover,
    .opcion:has(:focus-visible) {
      background: var(--color-arena);
    }
    .opcion.esta-marcada {
      font-weight: 600;
    }
    .opcion input {
      width: 16px;
      height: 16px;
      margin: 0;
      accent-color: var(--color-primario);
      cursor: pointer;
    }
    .panel__limpiar {
      width: 100%;
      margin-top: 6px;
      padding: 9px 10px;
      border: 0;
      border-top: 1px solid var(--color-borde);
      border-radius: 0 0 7px 7px;
      background: none;
      font: 500 13px var(--fuente-sans);
      color: var(--color-primario);
      text-align: left;
      cursor: pointer;
    }
    .panel__limpiar:hover {
      text-decoration: underline;
    }
    @keyframes aparecer {
      from {
        opacity: 0;
        transform: translateY(-4px);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .panel {
        animation: none;
      }
    }
  `,
})
export class SelectorMultiple {
  readonly opciones = input.required<readonly string[]>();
  readonly valor = model.required<string[]>();
  readonly etiqueta = input('Opciones');
  readonly textoVacio = input('Cualquiera');
  /** Para el resumen con más de dos marcadas: «3 alérgenos». */
  readonly nombrePlural = input('seleccionados');

  protected readonly abierto = signal(false);
  protected readonly idPanel = `selector-multiple-${siguienteId++}`;
  private readonly anfitrion = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Hasta dos nombres se muestran tal cual; con más, solo cuántos hay. */
  protected readonly resumen = computed(() => {
    const marcadas = this.valor();
    if (!marcadas.length) return this.textoVacio();
    return marcadas.length <= 2 ? marcadas.join(', ') : `${marcadas.length} ${this.nombrePlural()}`;
  });

  protected alternar(opcion: string): void {
    this.valor.set(
      this.valor().includes(opcion) ? this.valor().filter((marcada) => marcada !== opcion) : [...this.valor(), opcion],
    );
  }

  protected cerrar(devolverFoco = false): void {
    if (!this.abierto()) return;
    this.abierto.set(false);
    if (devolverFoco) this.anfitrion.nativeElement.querySelector<HTMLButtonElement>('.disparador')?.focus();
  }

  protected cerrarSiFuera(evento: MouseEvent): void {
    if (!this.anfitrion.nativeElement.contains(evento.target as Node)) this.cerrar();
  }
}
