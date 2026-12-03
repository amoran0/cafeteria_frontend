import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icono } from '../../components/icono/icono';
import { CabeceraPagina } from '../../components/cabecera-pagina/cabecera-pagina';
import { EtiquetaEstado } from '../../components/etiqueta-estado/etiqueta-estado';
import { LineasPedido } from '../../components/lineas-pedido/lineas-pedido';
import { ResumenPedido } from '../../components/resumen-pedido/resumen-pedido';
import { MAX_LINEAS } from '../../models/pedido';
import { ServicioCarrito } from '../../services/servicio-carrito';
import { ServicioAutenticacion } from '../../services/servicio-autenticacion';

/** Paso 1 del pedido del cliente. El barista tiene su propia pantalla (`/barista/pedido`), con la carta al lado. */
@Component({
  selector: 'app-pagina-realiza-pedido',
  imports: [CabeceraPagina, Icono, EtiquetaEstado, LineasPedido, ResumenPedido, RouterLink],
  templateUrl: './realiza-pedido.html',
  styleUrl: './realiza-pedido.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginaRealizaPedido {
  protected readonly servicioCarrito = inject(ServicioCarrito);
  private readonly autenticacion = inject(ServicioAutenticacion);
  protected readonly esBarista = computed(() => this.autenticacion.rol() === 'barista');
  protected readonly maximoLineas = MAX_LINEAS;
}
