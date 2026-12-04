import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map } from 'rxjs';
import { ProductoTopApi, VentasDiaApi } from '../models/api';
import { InformeDia, RankingProducto } from '../models/informe';
import { ServicioApi } from './servicio-api';
import { ServicioProductos } from './servicio-productos';
import { fechaHoyIso } from '../utils/formato';
import { redondear } from '../utils/calculos';

const LIMITE_RANKING = 10;
/** Días que muestra la gráfica de ventas, contando el elegido. */
const DIAS_SERIE = 7;

/** Los informes solo cuentan pedidos ENTREGADO (RN-10). */
@Injectable({ providedIn: 'root' })
export class ServicioInformes {
  private readonly api = inject(ServicioApi);
  private readonly servicioProductos = inject(ServicioProductos);

  /**
   * La API solo da las ventas de un día, así que se piden los últimos días uno a uno.
   * Con esa serie salen también las variaciones respecto al día anterior.
   */
  informeDia(fecha: string): Observable<InformeDia> {
    const dia = new Date(fecha + 'T12:00');
    const fechas = Array.from({ length: DIAS_SERIE }, (_, indice) =>
      fechaHoyIso(new Date(dia.getTime() - (DIAS_SERIE - 1 - indice) * 86400000)),
    );
    return forkJoin(
      fechas.map((fechaSerie) => this.api.obtener<VentasDiaApi>('/informes/ventas-dia', { fecha: fechaSerie })),
    ).pipe(
      map((ventas) => {
        const hoy = ventas[ventas.length - 1];
        const diaAnterior = ventas[ventas.length - 2];
        const ticketMedio = hoy.numeroPedidos ? redondear(hoy.total / hoy.numeroPedidos) : 0;
        const ticketAnterior = diaAnterior.numeroPedidos
          ? redondear(diaAnterior.total / diaAnterior.numeroPedidos)
          : 0;
        return {
          metricas: {
            fecha,
            ventas: hoy.total,
            pedidos: hoy.numeroPedidos,
            variacionPedidosAyer: hoy.numeroPedidos - diaAnterior.numeroPedidos,
            ticketMedio,
            variacionTicketAyer: redondear(ticketMedio - ticketAnterior),
            base: hoy.base,
            iva: hoy.iva,
          },
          serie: ventas.map((venta, indice) => ({ fecha: fechas[indice], total: venta.total, pedidos: venta.numeroPedidos })),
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
