import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';
import { Aviso } from '../../components/aviso/aviso';
import { TarjetaIndicador } from '../../components/tarjeta-indicador/tarjeta-indicador';
import { GraficaVentas } from '../../components/grafica-ventas/grafica-ventas';
import { CabeceraPagina } from '../../components/cabecera-pagina/cabecera-pagina';
import { MetricasDia, RankingProducto, VentasDia } from '../../models/informe';
import { ServicioInformes } from '../../services/servicio-informes';
import { PipeEuro } from '../../utils/pipe-euro';
import { formatearEuros, formatearFecha, fechaHoyIso } from '../../utils/formato';

/** Cada cuántos segundos se vuelven a pedir los informes a la API. */
const SEGUNDOS_ENTRE_ACTUALIZACIONES_INFORMES = 30;

@Component({
  selector: 'app-pagina-informes',
  imports: [CabeceraPagina, TarjetaIndicador, GraficaVentas, Aviso, PipeEuro],
  templateUrl: './informes.html',
  styleUrl: './informes.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginaInformes {
  private readonly servicioInformes = inject(ServicioInformes);
  protected readonly formatearEuros = formatearEuros;
  protected readonly formatearFecha = formatearFecha;

  /** Color de la variación frente a ayer: verde si sube, rojo si baja, neutro si no cambia. */
  protected tonoVariacion(variacion: number): 'neutro' | 'correcto' | 'alerta' {
    return variacion > 0 ? 'correcto' : variacion < 0 ? 'alerta' : 'neutro';
  }

  protected readonly hoy = fechaHoyIso();
  protected readonly diaSeleccionado = signal(this.hoy);
  protected readonly rangoDesde = signal(
    fechaHoyIso(new Date(new Date().getFullYear(), new Date().getMonth(), 1)),
  );
  protected readonly rangoHasta = signal(fechaHoyIso());

  protected readonly metricas = signal<MetricasDia | null>(null);
  protected readonly serieVentas = signal<VentasDia[]>([]);
  protected readonly cargando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly rankingProductos = signal<RankingProducto[]>([]);

  protected readonly unidadesMaximasRanking = computed(() =>
    Math.max(1, ...this.rankingProductos().map((productoRanking) => productoRanking.unidades)),
  );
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
    this.servicioInformes.informeDia(fecha).subscribe({
      next: ({ metricas, serie }) => {
        this.metricas.set(metricas);
        this.serieVentas.set(serie);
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
