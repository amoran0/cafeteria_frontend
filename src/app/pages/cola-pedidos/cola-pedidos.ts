import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';
import { Aviso } from '../../components/aviso/aviso';
import { Icono } from '../../components/icono/icono';
import { TarjetaIndicador } from '../../components/tarjeta-indicador/tarjeta-indicador';
import { CabeceraPagina } from '../../components/cabecera-pagina/cabecera-pagina';
import { EtiquetaEstado } from '../../components/etiqueta-estado/etiqueta-estado';
import { DialogoConfirmacion } from '../../components/dialogo-confirmacion/dialogo-confirmacion';
import { ServicioNotificaciones } from '../../services/servicio-notificaciones';
import { ETIQUETA_ESTADO, FLUJO_PEDIDO, Pedido } from '../../models/pedido';
import { ServicioPedidos } from '../../services/servicio-pedidos';
import { formatearEspera, formatearEuros, formatearHora, minutosDesde, resumenLineas } from '../../utils/formato';

const MINUTOS_ESPERA_ALTA = 8;
export const SEGUNDOS_ENTRE_ACTUALIZACIONES = 15;

@Component({
  selector: 'app-pagina-cola-pedidos',
  imports: [CabeceraPagina, TarjetaIndicador, Aviso, Icono, EtiquetaEstado, DialogoConfirmacion],
  templateUrl: './cola-pedidos.html',
  styleUrl: './cola-pedidos.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginaColaPedidos {
  protected readonly servicioPedidos = inject(ServicioPedidos);
  protected readonly flujoEstados = FLUJO_PEDIDO;
  protected readonly formatearHora = formatearHora;
  protected readonly formatearEuros = formatearEuros;
  protected readonly minutosDesde = minutosDesde;
  protected readonly formatearEspera = formatearEspera;
  protected readonly resumenLineas = resumenLineas;
  protected readonly segundosEntreActualizaciones = SEGUNDOS_ENTRE_ACTUALIZACIONES;

  private readonly instanteActual = signal(Date.now());
  protected readonly errorAccion = signal<string | null>(null);
  private readonly notificaciones = inject(ServicioNotificaciones);
  /** Pedido para el que se ha abierto la ventana de confirmación de cancelar. */
  protected readonly pedidoACancelar = signal<Pedido | null>(null);

  constructor() {
    interval(1000)
      .pipe(takeUntilDestroyed())
      .subscribe((segundosTranscurridos) => {
        this.instanteActual.set(Date.now());
        if ((segundosTranscurridos + 1) % SEGUNDOS_ENTRE_ACTUALIZACIONES === 0)
          this.servicioPedidos.cargar();
      });
  }

  protected readonly tiempoDesdeActualizacion = computed(() => {
    const segundos = Math.round(
      (this.instanteActual() - this.servicioPedidos.ultimaActualizacion().getTime()) / 1000,
    );
    return segundos < 60
      ? `hace ${Math.max(segundos, 1)} s`
      : `hace ${Math.round(segundos / 60)} min`;
  });

  protected readonly minutosEsperaMasAntiguo = computed(() => {
    const pendienteMasAntiguo = this.servicioPedidos.pendienteMasAntiguo();
    return pendienteMasAntiguo
      ? minutosDesde(pendienteMasAntiguo.fecha, new Date(this.instanteActual()))
      : 0;
  });

  protected tieneEsperaAlta(pedido: Pedido): boolean {
    return pedido.estado === 'pendiente' && minutosDesde(pedido.fecha) >= MINUTOS_ESPERA_ALTA;
  }

  protected avanzarEstado(pedido: Pedido): void {
    this.errorAccion.set(null);
    this.servicioPedidos.avanzar(pedido.id)?.subscribe({
      next: (pedidoActualizado) =>
        this.notificaciones.exito(
          `${pedido.turno} pasa a «${ETIQUETA_ESTADO[pedidoActualizado.estado]}».`,
          'Pedido actualizado',
        ),
      error: (errorAvance: Error) =>
        this.errorAccion.set(`No se ha podido actualizar ${pedido.turno}: ${errorAvance.message}`),
    });
  }

  /** Se llama al confirmar en la ventana de diálogo. */
  protected cancelarPedido(): void {
    const pedido = this.pedidoACancelar();
    if (!pedido) return;
    this.pedidoACancelar.set(null);
    this.errorAccion.set(null);
    this.servicioPedidos.cancelar(pedido.id).subscribe({
      next: () => this.notificaciones.exito(`${pedido.turno} se ha cancelado.`, 'Pedido cancelado'),
      error: (errorCancelacion: Error) =>
        this.errorAccion.set(
          `No se ha podido cancelar ${pedido.turno}: ${errorCancelacion.message}`,
        ),
    });
  }
}
