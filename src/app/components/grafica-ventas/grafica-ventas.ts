import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { VentasDia } from '../../models/informe';
import { formatearEuros } from '../../utils/formato';

const NUMERO_MARCAS = 4;

/** Paso "redondo" (1, 2 o 5 por potencia de 10) para que el eje marque cifras limpias. */
function pasoRedondo(maximo: number): number {
  const bruto = maximo / NUMERO_MARCAS;
  const potencia = 10 ** Math.floor(Math.log10(bruto));
  const paso = [1, 2, 5, 10].find((multiplo) => multiplo * potencia >= bruto) ?? 10;
  return paso * potencia;
}

const formateadorEje = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0, useGrouping: true });

/** Columnas de ventas por día. El día elegido va resaltado y con su importe encima. */
@Component({
  selector: 'app-grafica-ventas',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grafica" [class.sin-ventas]="!hayVentas()">
      <div class="grafica__eje" aria-hidden="true">
        <!-- Invisible: da a la columna del eje el ancho de la etiqueta más larga -->
        <span class="grafica__medida tabular">{{ etiquetaEje(escalaMaxima()) }}</span>
        @for (marca of marcas(); track marca) {
          <span class="grafica__marca tabular" [style.bottom.%]="(marca / escalaMaxima()) * 100">{{ etiquetaEje(marca) }}</span>
        }
      </div>

      <div class="grafica__trazado">
        @for (marca of marcas(); track marca) {
          <span class="grafica__rejilla" [class.es-base]="marca === 0" [style.bottom.%]="(marca / escalaMaxima()) * 100" aria-hidden="true"></span>
        }

        <ol class="grafica__columnas" [attr.aria-label]="titulo()">
          @for (dia of columnas(); track dia.fecha; let indice = $index) {
            <li
              class="grafica__columna"
              tabindex="0"
              [class.es-elegido]="dia.fecha === seleccionada()"
              [attr.aria-label]="dia.descripcion"
              (mouseenter)="activa.set(indice)"
              (mouseleave)="activa.set(null)"
              (focus)="activa.set(indice)"
              (blur)="activa.set(null)"
            >
              <span class="grafica__barra" [style.height.%]="dia.altura">
                @if (activa() === indice) {
                  <span
                    class="grafica__tooltip"
                    [class.a-la-izquierda]="indice < 2"
                    [class.a-la-derecha]="indice > columnas().length - 3"
                    aria-hidden="true"
                  >
                    <span class="grafica__tooltip-fecha">{{ dia.fechaLarga }}</span>
                    <strong class="tabular">{{ dia.importe }}</strong>
                    <span class="tabular">{{ dia.pedidos }} {{ dia.pedidos === 1 ? 'pedido' : 'pedidos' }}</span>
                  </span>
                } @else if (dia.fecha === seleccionada() && dia.total > 0) {
                  <span class="grafica__valor tabular" [class.a-la-derecha]="indice === columnas().length - 1">{{ dia.importe }}</span>
                }
              </span>
            </li>
          }
        </ol>
      </div>

      <div class="grafica__dias" aria-hidden="true">
        @for (dia of columnas(); track dia.fecha) {
          <span class="grafica__dia" [class.es-elegido]="dia.fecha === seleccionada()">
            <span>{{ dia.semana }}</span>
            <span class="tabular">{{ dia.numero }}</span>
          </span>
        }
      </div>
    </div>

    @if (!hayVentas()) {
      <p class="t-pequeno atenuado">No hay pedidos entregados en estos días.</p>
    }

    <details class="datos">
      <summary class="t-pequeno">Ver los datos en una tabla</summary>
      <table class="datos__tabla">
        <thead>
          <tr><th scope="col">Día</th><th scope="col" class="numero">Pedidos</th><th scope="col" class="numero">Ventas</th></tr>
        </thead>
        <tbody>
          @for (dia of columnas(); track dia.fecha) {
            <tr [class.es-elegido]="dia.fecha === seleccionada()">
              <td>{{ dia.fechaLarga }}</td>
              <td class="numero tabular">{{ dia.pedidos }}</td>
              <td class="numero tabular">{{ dia.importe }}</td>
            </tr>
          }
        </tbody>
      </table>
    </details>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 12px;
      --barra: #b67b5b;
      --barra-elegida: var(--color-primario);
    }
    .grafica {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      grid-template-rows: 220px auto;
      column-gap: 12px;
      row-gap: 8px;
      /* Hueco arriba para el importe del día elegido cuando su barra llega al techo. */
      padding-top: 22px;
    }
    .grafica__eje,
    .grafica__trazado {
      position: relative;
    }
    .grafica__marca {
      position: absolute;
      right: 0;
      transform: translateY(50%);
      font-size: 12px;
      line-height: 1;
      color: var(--color-texto-atenuado);
      white-space: nowrap;
    }
    .grafica__medida {
      display: block;
      visibility: hidden;
      height: 0;
      font-size: 12px;
      white-space: nowrap;
    }
    .grafica__rejilla {
      position: absolute;
      left: 0;
      right: 0;
      height: 1px;
      background: var(--color-borde);
    }
    .grafica__rejilla.es-base {
      background: var(--color-borde-fuerte);
    }
    .grafica__columnas,
    .grafica__dias {
      display: grid;
      grid-template-columns: repeat(7, minmax(0, 1fr));
    }
    .grafica__columnas {
      position: absolute;
      inset: 0;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .grafica__columna {
      position: relative;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      height: 100%;
      cursor: default;
      border-radius: 8px;
      outline: none;
    }
    .grafica__columna:focus-visible {
      box-shadow: var(--anillo-foco);
    }
    .grafica__barra {
      position: relative;
      width: min(24px, 60%);
      background: var(--barra);
      border-radius: 4px 4px 0 0;
      transform-origin: bottom;
      transition: height 0.4s cubic-bezier(0.2, 0.7, 0.2, 1), background-color 0.15s ease;
      animation: crecer 0.5s cubic-bezier(0.2, 0.7, 0.2, 1) backwards;
    }
    .grafica__columna.es-elegido .grafica__barra {
      background: var(--barra-elegida);
    }
    @media (hover: hover) and (pointer: fine) {
      .grafica__columna:hover .grafica__barra {
        filter: brightness(0.92);
      }
    }
    .grafica__valor {
      position: absolute;
      bottom: calc(100% + 6px);
      left: 50%;
      transform: translateX(-50%);
      font-size: 12px;
      font-weight: 700;
      color: var(--color-texto);
      white-space: nowrap;
    }
    .grafica__valor.a-la-derecha {
      left: auto;
      right: 0;
      transform: none;
    }
    .grafica__tooltip {
      position: absolute;
      bottom: calc(100% + 8px);
      left: 50%;
      transform: translateX(-50%);
      z-index: 2;
      display: flex;
      flex-direction: column;
      gap: 2px;
      padding: 8px 10px;
      border: 1px solid var(--color-borde);
      border-radius: 10px;
      background: var(--color-superficie);
      box-shadow: var(--sombra-flotante);
      font-size: 12px;
      color: var(--color-texto-atenuado);
      white-space: nowrap;
      pointer-events: none;
      animation: aparecer 0.15s ease-out both;
    }
    .grafica__tooltip strong {
      font-size: 14px;
      color: var(--color-texto);
    }
    .grafica__tooltip.a-la-izquierda {
      left: 0;
      transform: none;
    }
    .grafica__tooltip.a-la-derecha {
      left: auto;
      right: 0;
      transform: none;
    }
    .grafica__dias {
      grid-column: 2;
    }
    .grafica__dia {
      display: flex;
      flex-direction: column;
      align-items: center;
      font-size: 12px;
      line-height: 1.3;
      color: var(--color-texto-atenuado);
    }
    .grafica__dia.es-elegido {
      color: var(--color-texto);
      font-weight: 700;
    }
    .sin-ventas .grafica__columnas {
      pointer-events: none;
    }

    .datos summary {
      cursor: pointer;
      color: var(--color-texto-atenuado);
      width: fit-content;
    }
    .datos__tabla {
      width: 100%;
      margin-top: 10px;
      border-collapse: collapse;
      font-size: 14px;
    }
    .datos__tabla th {
      font: 500 12px var(--fuente-sans);
      color: var(--color-texto-atenuado);
      text-align: left;
      padding: 0 0 6px;
    }
    .datos__tabla td {
      padding: 8px 0;
      border-top: 1px solid var(--color-borde);
    }
    .datos__tabla .numero {
      text-align: right;
    }
    .datos__tabla .es-elegido td {
      font-weight: 700;
    }

    @keyframes crecer {
      from { transform: scaleY(0); }
    }
    @keyframes aparecer {
      from { opacity: 0; }
    }
    @media (max-width: 600px) {
      .grafica {
        grid-template-rows: 180px auto;
        column-gap: 8px;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .grafica__barra,
      .grafica__tooltip {
        animation: none;
        transition: none;
      }
    }
  `,
})
export class GraficaVentas {
  readonly serie = input.required<VentasDia[]>();
  readonly seleccionada = input.required<string>();
  readonly titulo = input('Ventas por día');

  protected readonly activa = signal<number | null>(null);

  protected readonly hayVentas = computed(() => this.serie().some((dia) => dia.total > 0));

  private readonly paso = computed(() => pasoRedondo(Math.max(100, ...this.serie().map((dia) => dia.total))));
  protected readonly escalaMaxima = computed(() => {
    const maximo = Math.max(100, ...this.serie().map((dia) => dia.total));
    return Math.ceil(maximo / this.paso()) * this.paso();
  });
  protected readonly marcas = computed(() =>
    Array.from({ length: Math.round(this.escalaMaxima() / this.paso()) + 1 }, (_, indice) => indice * this.paso()),
  );

  protected readonly columnas = computed(() =>
    this.serie().map((dia) => {
      const fecha = new Date(dia.fecha + 'T12:00');
      const importe = formatearEuros(dia.total);
      const textoFecha = fecha.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
      const fechaLarga = textoFecha.charAt(0).toUpperCase() + textoFecha.slice(1);
      return {
        ...dia,
        importe,
        fechaLarga,
        semana: fecha.toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', ''),
        numero: fecha.getDate(),
        altura: (dia.total / this.escalaMaxima()) * 100,
        descripcion: `${fechaLarga}: ${importe}, ${dia.pedidos} ${dia.pedidos === 1 ? 'pedido' : 'pedidos'}`,
      };
    }),
  );

  protected etiquetaEje(valor: number): string {
    return valor >= 10000 ? formateadorEje.format(valor / 1000) + ' mil €' : formateadorEje.format(valor) + ' €';
  }
}
