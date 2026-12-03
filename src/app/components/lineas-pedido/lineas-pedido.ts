import { ChangeDetectionStrategy, Component, booleanAttribute, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Aviso } from '../aviso/aviso';
import { Icono } from '../icono/icono';
import { SelectorCantidad } from '../selector-cantidad/selector-cantidad';
import { EtiquetaEstado } from '../etiqueta-estado/etiqueta-estado';
import { MAX_UNIDADES_LINEA } from '../../models/pedido';
import { ServicioCarrito } from '../../services/servicio-carrito';
import { ServicioAutenticacion } from '../../services/servicio-autenticacion';
import { PipeEuro } from '../../utils/pipe-euro';
import { totalLinea } from '../../utils/calculos';

/**
 * Líneas del pedido en curso (cantidad, quitar, avisos de agotado). Lee y escribe en `ServicioCarrito`.
 * `compacto`: sin miniaturas y en dos filas, para la columna estrecha del pedido de barra.
 */
@Component({
  selector: 'app-lineas-pedido',
  imports: [Aviso, Icono, SelectorCantidad, EtiquetaEstado, PipeEuro, RouterLink],
  templateUrl: './lineas-pedido.html',
  styleUrl: './lineas-pedido.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.es-compacto]': 'compacto()' },
})
export class LineasPedido {
  readonly compacto = input(false, { transform: booleanAttribute });

  protected readonly servicioCarrito = inject(ServicioCarrito);
  private readonly autenticacion = inject(ServicioAutenticacion);
  protected readonly esBarista = computed(() => this.autenticacion.rol() === 'barista');
  protected readonly maximoUnidadesPorLinea = MAX_UNIDADES_LINEA;
  protected readonly totalLinea = totalLinea;
}
