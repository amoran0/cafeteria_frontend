import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CabeceraPagina } from '../../components/cabecera-pagina/cabecera-pagina';
import { CatalogoProductos } from '../../components/catalogo-productos/catalogo-productos';
import { EtiquetaEstado } from '../../components/etiqueta-estado/etiqueta-estado';
import { Icono } from '../../components/icono/icono';
import { LineasPedido } from '../../components/lineas-pedido/lineas-pedido';
import { ResumenPedido } from '../../components/resumen-pedido/resumen-pedido';
import { MAX_LINEAS } from '../../models/pedido';
import { ServicioCarrito } from '../../services/servicio-carrito';
import { PipeEuro } from '../../utils/pipe-euro';

/**
 * Pedido de barra (barista), paso 1, tipo TPV: la carta a la izquierda y el pedido siempre visible a la derecha.
 * Las dos partes comparten `ServicioCarrito`, así que se sincronizan solas.
 */
@Component({
  selector: 'app-pagina-pedido-barra',
  imports: [CabeceraPagina, CatalogoProductos, EtiquetaEstado, Icono, LineasPedido, ResumenPedido, PipeEuro],
  templateUrl: './pedido-barra.html',
  styleUrl: './pedido-barra.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginaPedidoBarra {
  protected readonly servicioCarrito = inject(ServicioCarrito);
  protected readonly maximoLineas = MAX_LINEAS;
}
