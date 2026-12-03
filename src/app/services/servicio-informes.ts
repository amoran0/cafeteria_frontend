import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map } from 'rxjs';
import { ProductoTopApi, VentasDiaApi } from '../models/api';
import { MetricasDia, RankingProducto } from '../models/informe';
import { ServicioApi } from './servicio-api';
import { ServicioProductos } from './servicio-productos';
import { fechaHoyIso } from '../utils/formato';
import { redondear } from '../utils/calculos';

const LIMITE_RANKING = 10;

/** Los informes solo cuentan pedidos ENTREGADO (RN-10). */
@Injectable({ providedIn: 'root' })
export class ServicioInformes {
  private readonly api = inject(ServicioApi);
  private readonly servicioProductos = inject(ServicioProductos);

  /** Pide también el día anterior para calcular la variación. */
  metricas(fecha: string): Observable<MetricasDia> {
    const dia = new Date(fecha + 'T12:00');
    const ayer = fechaHoyIso(new Date(dia.getTime() - 86400000));
    return forkJoin({
      hoy: this.api.obtener<VentasDiaApi>('/informes/ventas-dia', { fecha }),
      ayer: this.api.obtener<VentasDiaApi>('/informes/ventas-dia', { fecha: ayer }),
    }).pipe(
      map(({ hoy, ayer: diaAnterior }) => {
        const ticketMedio = hoy.numeroPedidos ? redondear(hoy.total / hoy.numeroPedidos) : 0;
        const ticketAnterior = diaAnterior.numeroPedidos
          ? redondear(diaAnterior.total / diaAnterior.numeroPedidos)
          : 0;
        return {
          fecha,
          ventas: hoy.total,
          pedidos: hoy.numeroPedidos,
          variacionPedidosAyer: hoy.numeroPedidos - diaAnterior.numeroPedidos,
          ticketMedio,
          variacionTicketAyer: redondear(ticketMedio - ticketAnterior),
          base: hoy.base,
          iva: hoy.iva,
        };
      }),
    );
  }

  ranking(desde: string, hasta: string): Observable<RankingProducto[]> {
    return this.api
      .obtener<ProductoTopApi[]>('/informes/productos-top', { desde, hasta, limite: LIMITE_RANKING })
      .pipe(
        map((productosTop) =>
          productosTop.map((productoTop, indice) => {
            const producto = this.servicioProductos.porId(productoTop.productoId);
            return {
              posicion: indice + 1,
              nombre: productoTop.nombre,
              categoria: producto ? this.servicioProductos.nombreCategoria(producto.categoriaId) : '—',
              unidades: productoTop.unidadesVendidas,
              importe: productoTop.totalVendido,
            };
          }),
        ),
      );
  }
}
