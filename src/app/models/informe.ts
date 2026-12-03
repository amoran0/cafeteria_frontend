export interface MetricasDia {
  fecha: string;
  ventas: number;
  pedidos: number;
  variacionPedidosAyer: number;
  ticketMedio: number;
  variacionTicketAyer: number;
  /** RN-05: total / 1,10 */
  base: number;
  iva: number;
}

export interface RankingProducto {
  posicion: number;
  nombre: string;
  categoria: string;
  unidades: number;
  importe: number;
}
