import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, interval } from 'rxjs';
import { Aviso } from '../../components/aviso/aviso';
import { TarjetaIndicador } from '../../components/tarjeta-indicador/tarjeta-indicador';
import { CabeceraPagina } from '../../components/cabecera-pagina/cabecera-pagina';
import { MetricasDia, RankingProducto, VentaFranja } from '../../models/informe';
import { ServicioInformes } from '../../services/servicio-informes';
import { porcentaje } from '../../utils/calculos';
import { PipeEuro } from '../../utils/pipe-euro';
import { formatearEuros, formatearFecha, fechaHoyIso } from '../../utils/formato';

/** Cada cuántos segundos se vuelven a pedir los informes a la API. */
const SEGUNDOS_ENTRE_ACTUALIZACIONES_INFORMES = 30;

@Component({
  selector: 'app-pagina-informes',
  imports: [CabeceraPagina, TarjetaIndicador, Aviso, PipeEuro],
  templateUrl: './informes.html',
  styleUrl: './informes.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginaInformes {
  private readonly servicioInformes = inject(ServicioInformes);
  protected readonly formatearEuros = formatearEuros;
  protected readonly formatearFecha = formatearFecha;

  protected readonly diaSeleccionado = signal(fechaHoyIso());
  protected readonly rangoDesde = signal(
    fechaHoyIso(new Date(new Date().getFullYear(), new Date().getMonth(), 1)),
  );
  protected readonly rangoHasta = signal(fechaHoyIso());

  protected readonly metricas = signal<MetricasDia | null>(null);
  protected readonly cargando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly ventasPorFranja = signal<VentaFranja[]>([]);
  protected readonly rankingProductos = signal<RankingProducto[]>([]);

  protected readonly importeMaximoFranja = computed(() =>
    Math.max(1, ...this.ventasPorFranja().map((franja) => franja.importe)),
  );
  protected readonly hayVentas = computed(() => this.ventasPorFranja().some((franja) => franja.importe > 0));
  protected readonly unidadesMaximasRanking = computed(() =>
    Math.max(1, ...this.rankingProductos().map((productoRanking) => productoRanking.unidades)),
  );
  protected readonly porcentajeDescuentos = computed(() => {
    const metricasDia = this.metricas();
    return metricasDia ? porcentaje(metricasDia.descuentos, metricasDia.ventas) : 0;
  });

  constructor() {
    this.aplicarDia(this.diaSeleccionado());
    this.aplicarRango(this.rangoDesde(), this.rangoHasta());

    // Refresco periódico con los filtros actuales; en segundo plano para no mostrar "Cargando…".
    interval(SEGUNDOS_ENTRE_ACTUALIZACIONES_INFORMES * 1000)
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        this.aplicarDia(this.diaSeleccionado(), true);
        this.aplicarRango(this.rangoDesde(), this.rangoHasta());
      });
  }

  protected aplicarDia(fecha: string, enSegundoPlano = false): void {
    this.diaSeleccionado.set(fecha);
    if (!enSegundoPlano) this.cargando.set(true);
    this.error.set(null);
    forkJoin({
      metricas: this.servicioInformes.metricas(fecha),
      franjas: this.servicioInformes.ventasPorFranja(fecha),
    }).subscribe({
      next: ({ metricas, franjas }) => {
        this.metricas.set(metricas);
        this.ventasPorFranja.set(franjas);
        this.cargando.set(false);
      },
      error: (errorInforme: Error) => {
        this.error.set(errorInforme.message);
        this.cargando.set(false);
      },
    });
  }

  protected aplicarRango(desde: string, hasta: string): void {
    if (hasta < desde) [desde, hasta] = [hasta, desde];
    this.rangoDesde.set(desde);
    this.rangoHasta.set(hasta);
    this.servicioInformes.ranking(desde, hasta).subscribe({
      next: (rankingRecibido) => this.rankingProductos.set(rankingRecibido),
      error: (errorRanking: Error) => this.error.set(errorRanking.message),
    });
  }
}
