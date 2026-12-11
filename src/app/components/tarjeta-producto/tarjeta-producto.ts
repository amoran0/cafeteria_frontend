import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Producto } from '../../models/producto';
import { PipeEuro } from '../../utils/pipe-euro';
import { EtiquetaEstado } from '../etiqueta-estado/etiqueta-estado';
import { Icono } from '../icono/icono';
import { ServicioAutenticacion } from '../../services/servicio-autenticacion';
import { ServicioCarrito } from '../../services/servicio-carrito';
import { ServicioNotificaciones } from '../../services/servicio-notificaciones';
import { MAX_LINEAS } from '../../models/pedido';

/** `normal`: tarjeta de la carta (abre el detalle). `barra`: botón compacto del pedido de barra (un toque = una unidad más). */
export type ModoTarjetaProducto = 'normal' | 'barra';

@Component({
  selector: 'app-tarjeta-producto',
  imports: [RouterLink, PipeEuro, EtiquetaEstado, Icono],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (modo() === 'barra') {
      <button
        type="button"
        class="tarjeta-barra transicion-boton"
        [class.esta-anadido]="anadido()"
        [disabled]="producto().estado !== 'disponible'"
        (click)="anadirAlPedido()"
        [attr.aria-label]="'Añadir ' + producto().nombre + (unidadesEnPedido() ? ', ' + unidadesEnPedido() + ' en el pedido' : '')"
      >
        @if (unidadesEnPedido()) {
          <span class="tarjeta-barra__unidades" aria-hidden="true">{{ unidadesEnPedido() }}</span>
        }
        <span class="tarjeta-barra__nombre">{{ producto().nombre }}</span>
        <span class="tarjeta-barra__pie">
          <strong class="tabular">{{ producto().precio | euro }}</strong>
          @if (producto().estado !== 'disponible') {
            <app-etiqueta-estado [estado]="producto().estado" />
          } @else {
            <app-icono nombre="mas" [tamano]="16" />
          }
        </span>
      </button>
    } @else {
      <a class="tarjeta-producto tarjeta" [routerLink]="['/carta', producto().id]" [class.esta-agotado]="producto().estado !== 'disponible'">
        <div class="tarjeta-producto__imagen">
          @if (producto().imagen && !imagenNoDisponible()) {
            <img [src]="producto().imagen" [alt]="producto().nombre" loading="lazy" (error)="imagenNoDisponible.set(true)" />
          } @else {
            <div class="tarjeta-producto__sin-imagen"></div>
          }
        </div>
        <div class="tarjeta-producto__informacion">
          <div class="tarjeta-producto__titulo">
            <h3 class="t-titulo">{{ producto().nombre }}</h3>
            <span class="precio">{{ producto().precio | euro }}</span>
          </div>
          @if (producto().estado !== 'disponible') {
            <div class="tarjeta-producto__datos">
              <app-etiqueta-estado [estado]="producto().estado" />
            </div>
          }
        </div>
      </a>
      @if (autenticacion.puedePedir() && producto().estado === 'disponible') {
        <button type="button" class="boton boton--contorno tarjeta-producto__anadir" [class.esta-anadido]="anadido()" (click)="anadirAlPedido()">
          <app-icono nombre="bolsa-compra" /> {{ anadido() ? 'Añadido' : 'Añadir al pedido' }}
        </button>
      }
    }
  `,
  styles: `
    :host { display: flex; flex-direction: column; height: 100%; }
    .tarjeta-producto { display: flex; flex-direction: column; flex: 1; padding: 0; overflow: visible; background: transparent; border: 0; border-radius: 0; box-shadow: none; text-decoration: none; color: inherit; }
    .tarjeta-producto__imagen { aspect-ratio: 3 / 2; background: var(--color-arena); border-radius: var(--radio-tarjeta); overflow: hidden; box-shadow: var(--sombra-tarjeta); }
    .tarjeta-producto__imagen img { width: 100%; height: 100%; object-fit: cover; }
    .tarjeta-producto__sin-imagen {
      height: 100%;
      background:
        radial-gradient(circle at 50% 50%, transparent 0 22%, rgba(107, 44, 18, .08) 22.5% 23.5%, transparent 24%),
        var(--color-arena);
    }
    .esta-agotado .tarjeta-producto__imagen { filter: grayscale(.85); opacity: .7; }
    .esta-agotado .tarjeta-producto__sin-imagen { opacity: .5; }
    .tarjeta-producto__informacion { display: flex; flex-direction: column; align-items: stretch; gap: 6px; padding: 16px 2px 28px; text-align: left; }
    .tarjeta-producto__anadir { width: 100%; margin: -12px 0 28px; }
    /* Con nombres de dos líneas, el precio se alinea con la última línea. */
    .tarjeta-producto__titulo { display: flex; align-items: last baseline; justify-content: space-between; gap: 12px; }
    .tarjeta-producto__titulo h3 { min-width: 0; }
    .tarjeta-producto__titulo .precio { font-size: 16px; }
    .tarjeta-producto__datos { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .esta-agotado h3 { color: var(--color-texto-atenuado); }
    .tarjeta-producto:focus-visible { outline-offset: 6px; border-radius: var(--radio-tarjeta); }

    .tarjeta-barra {
      position: relative;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 10px;
      flex: 1;
      width: 100%;
      min-height: 92px;
      padding: 12px;
      border: 1px solid var(--color-borde);
      border-radius: var(--radio-tarjeta);
      background: var(--color-superficie);
      color: inherit;
      font: inherit;
      text-align: left;
      cursor: pointer;
    }
    @media (hover: hover) and (pointer: fine) {
      .tarjeta-barra:hover:not(:disabled) { border-color: var(--color-primario); }
    }
    .tarjeta-barra:active:not(:disabled) { border-color: var(--color-primario); background: var(--color-arena); }
    .tarjeta-barra:focus-visible { outline: none; box-shadow: var(--anillo-foco); }
    .tarjeta-barra.esta-anadido { border-color: var(--color-primario); background: var(--color-arena); }
    .tarjeta-barra:disabled { cursor: not-allowed; opacity: .55; }
    .tarjeta-barra__nombre { font-weight: 600; line-height: 1.25; padding-right: 22px; }
    .tarjeta-barra__pie { display: flex; align-items: center; justify-content: space-between; gap: 8px; color: var(--color-primario); }
    .tarjeta-barra:disabled .tarjeta-barra__pie { color: var(--color-texto-atenuado); }
    .tarjeta-barra__unidades {
      position: absolute;
      top: 8px;
      right: 8px;
      min-width: 22px;
      height: 22px;
      padding: 0 6px;
      border-radius: 11px;
      background: var(--color-primario);
      color: var(--color-superficie);
      font-size: 12px;
      font-weight: 700;
      display: grid;
      place-items: center;
    }
  `,
})
export class TarjetaProducto {
  readonly producto = input.required<Producto>();
  readonly modo = input<ModoTarjetaProducto>('normal');
  protected readonly autenticacion = inject(ServicioAutenticacion);
  protected readonly servicioCarrito = inject(ServicioCarrito);
  private readonly notificaciones = inject(ServicioNotificaciones);
  protected readonly imagenNoDisponible = signal(false);
  protected readonly anadido = signal(false);
  /** Unidades de este producto que ya lleva el pedido (todas sus variantes). */
  protected readonly unidadesEnPedido = computed(() =>
    this.servicioCarrito
      .lineas()
      .filter((linea) => linea.producto.id === this.producto().id)
      .reduce((total, linea) => total + linea.cantidad, 0),
  );

  protected anadirAlPedido(): void {
    if (!this.servicioCarrito.anadir(this.producto())) {
      this.notificaciones.informar(
        `Has alcanzado el máximo de ${MAX_LINEAS} líneas por pedido.`,
        'Pedido completo',
      );
      return;
    }
    this.anadido.set(true);
    setTimeout(() => this.anadido.set(false), 900);
  }
}
