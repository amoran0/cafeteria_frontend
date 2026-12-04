import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { catchError, debounce, map, of, switchMap, tap, timer } from 'rxjs';
import { GrupoFiltros, OpcionFiltro } from '../grupo-filtros/grupo-filtros';
import { Icono } from '../icono/icono';
import { ModoTarjetaProducto, TarjetaProducto } from '../tarjeta-producto/tarjeta-producto';
import { CampoBusqueda } from '../campo-busqueda/campo-busqueda';
import { Aviso } from '../aviso/aviso';
import { Paginador } from '../paginador/paginador';
import { SelectorMultiple } from '../selector-multiple/selector-multiple';
import { PaginaResultados } from '../../models/pagina';
import { Producto } from '../../models/producto';
import { FiltrosCarta } from '../../utils/filtros-carta';
import { ServicioProductos } from '../../services/servicio-productos';

/** Sin filtro de precio: la carta muestra todos los productos, cuesten lo que cuesten. */
const PRECIO_MAXIMO_SIN_FILTRO: number | null = null;

/**
 * Filtros + rejilla paginada de la carta. Lo usan la Carta (modo `normal`) y el pedido de barra del barista (modo `barra`).
 * En modo `barra` solo hay buscador y tipo de producto, y las tarjetas añaden al pedido con un toque.
 */
@Component({
  selector: 'app-catalogo-productos',
  imports: [TarjetaProducto, GrupoFiltros, CampoBusqueda, Paginador, SelectorMultiple, Aviso, Icono],
  templateUrl: './catalogo-productos.html',
  styleUrl: './catalogo-productos.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.es-barra]': "modo() === 'barra'" },
})
export class CatalogoProductos {
  readonly modo = input<ModoTarjetaProducto>('normal');
  readonly productosPorPagina = input(10);

  protected readonly servicioProductos = inject(ServicioProductos);
  private readonly anfitrion = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly alergenos = this.servicioProductos.alergenos;
  protected readonly opcionesPrecioMaximo = [2, 3, 6];

  protected readonly opcionesTipoProducto: OpcionFiltro[] = [
    { valor: 'todos', texto: 'Todos' },
    { valor: 'bebida', texto: 'Bebidas' },
    { valor: 'comida', texto: 'Comida' },
  ];
  protected readonly opcionesDisponibilidad: OpcionFiltro[] = [
    { valor: 'todos', texto: 'Todos' },
    { valor: 'disponible', texto: 'Disponibles' },
    { valor: 'agotado', texto: 'Agotados' },
  ];

  protected readonly textoBusqueda = signal('');
  protected readonly tipoProducto = signal('todos');
  protected readonly estadoDisponibilidad = signal('todos');
  protected readonly precioMaximo = signal(PRECIO_MAXIMO_SIN_FILTRO);
  protected readonly alergenosExcluidos = signal<string[]>([]);

  protected readonly hayFiltrosActivos = computed(
    () =>
      this.textoBusqueda().trim() !== '' ||
      this.tipoProducto() !== 'todos' ||
      this.estadoDisponibilidad() !== 'todos' ||
      this.precioMaximo() !== PRECIO_MAXIMO_SIN_FILTRO ||
      this.alergenosExcluidos().length > 0,
  );

  private readonly filtros = computed<FiltrosCarta>(() => ({
    texto: this.textoBusqueda(),
    grupo: this.tipoProducto(),
    estado: this.estadoDisponibilidad(),
    precioMaximo: this.precioMaximo(),
    alergenosExcluidos: this.alergenosExcluidos(),
  }));

  protected readonly paginaActual = signal(0);
  protected readonly resultado = signal<PaginaResultados<Producto> | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly altoMinimoRejilla = signal(0);
  private readonly rejilla = viewChild<ElementRef<HTMLElement>>('rejilla');

  constructor() {
    effect(() => {
      this.filtros();
      untracked(() => {
        this.paginaActual.set(0);
        this.altoMinimoRejilla.set(0);
      });
    });

    // Cada cambio de filtros o de página pide la carta a la API; switchMap descarta respuestas viejas.
    // Solo se espera cuando cambian los filtros (mientras se escribe); un cambio de página se pide al momento.
    let filtrosAnteriores: FiltrosCarta | null = null;
    toObservable(
      computed(() => ({
        filtros: this.filtros(),
        pagina: this.paginaActual(),
        porPagina: this.productosPorPagina(),
        carta: this.servicioProductos.carta(),
      })),
    )
      .pipe(
        debounce(({ filtros }) => {
          const cambianFiltros = filtros !== filtrosAnteriores;
          filtrosAnteriores = filtros;
          return cambianFiltros ? timer(250) : of(0);
        }),
        tap(() => {
          this.cargando.set(true);
          this.error.set(null);
        }),
        switchMap(({ filtros, pagina, porPagina }) =>
          this.servicioProductos.buscarCarta(filtros, pagina, porPagina).pipe(
            map((paginaRecibida) => ({ pagina: paginaRecibida, mensajeError: null })),
            catchError((errorBusqueda: Error) =>
              of({ pagina: null, mensajeError: errorBusqueda.message }),
            ),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(({ pagina, mensajeError }) => {
        if (pagina) this.resultado.set(pagina);
        this.error.set(mensajeError);
        this.cargando.set(false);
      });
  }

  protected irAPagina(pagina: number): void {
    // Se mantiene la altura actual de la rejilla para que la página no se acorte mientras llegan los productos.
    const altoRejilla = this.rejilla()?.nativeElement.clientHeight ?? 0;
    this.altoMinimoRejilla.set(Math.max(this.altoMinimoRejilla(), altoRejilla));
    this.paginaActual.set(pagina);
    this.anfitrion.nativeElement.scrollIntoView({ block: 'start' });
  }

  protected quitarFiltros(): void {
    this.textoBusqueda.set('');
    this.tipoProducto.set('todos');
    this.estadoDisponibilidad.set('todos');
    this.precioMaximo.set(PRECIO_MAXIMO_SIN_FILTRO);
    this.alergenosExcluidos.set([]);
  }
}
