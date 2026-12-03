import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Aviso } from '../aviso/aviso';
import { Icono } from '../icono/icono';
import { ServicioCarrito } from '../../services/servicio-carrito';
import { PipeEuro } from '../../utils/pipe-euro';

/** Subtotal del pedido en curso y botón para pasar al paso 2 (descuento y confirmación). */
@Component({
  selector: 'app-resumen-pedido',
  imports: [Aviso, Icono, PipeEuro, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fila fila--separada t-pequeno">
      <span class="atenuado">Productos · {{ servicioCarrito.unidades() }} uds.</span>
      <strong>{{ servicioCarrito.subtotal() | euro }}</strong>
    </div>
    <div class="fila fila--separada t-pequeno">
      <span class="atenuado">Descuento</span>
      <span class="atenuado" title="Se aplica en el paso 2">—</span>
    </div>
    <hr class="separador" />
    <div class="fila fila--separada total">
      <div>
        <strong class="t-titulo-pequeno">Subtotal</strong>
        <p class="t-leyenda atenuado">IVA 10 % incluido</p>
      </div>
      <strong class="t-titulo-1 tabular">{{ servicioCarrito.subtotal() | euro }}</strong>
    </div>

    @if (servicioCarrito.invalidas().length; as lineasPorCorregir) {
      <app-aviso tono="advertencia" [titulo]="'Corrige ' + lineasPorCorregir + (lineasPorCorregir === 1 ? ' línea' : ' líneas')">
        Retira {{ servicioCarrito.invalidas()[0].producto.nombre }} para poder continuar al descuento y confirmación.
      </app-aviso>
    }

    @if (servicioCarrito.puedeContinuar()) {
      <a class="boton boton--primario" routerLink="/pedido/confirmar">Continuar <app-icono nombre="flecha-derecha" /></a>
    } @else {
      <button type="button" class="boton" disabled>Continuar <app-icono nombre="flecha-derecha" /></button>
    }
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: 14px; }
    .boton { align-self: flex-start; }
    .total { align-items: flex-end; }
  `,
})
export class ResumenPedido {
  protected readonly servicioCarrito = inject(ServicioCarrito);
}
