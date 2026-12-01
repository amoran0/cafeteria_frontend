import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, tap } from 'rxjs';
import {
  AlergenoApi,
  CategoriaApi,
  CategoriaListadoApi,
  PaginaApi,
  ProductoApi,
  ProductoCartaApi,
} from '../models/api';
import { Alergeno, Categoria, EstadoProducto, Producto } from '../models/producto';
import { PaginaResultados } from '../models/pagina';
import { ServicioApi } from './servicio-api';
import { FiltrosCarta, parametrosDeFiltrosCarta } from '../utils/filtros-carta';
import {
  mapearCategoria,
  mapearCategoriaListado,
  mapearPagina,
  mapearProducto,
  mapearProductoCarta,
  productoAPeticion,
} from '../utils/mapeadores';

const TAMANO_CATALOGO_COMPLETO = 500;

@Injectable({ providedIn: 'root' })
export class ServicioProductos {
  private readonly api = inject(ServicioApi);

  private readonly productosCargados = signal<Producto[]>([]);
  private readonly categoriasCargadas = signal<Categoria[]>([]);
  private readonly alergenosCargados = signal<AlergenoApi[]>([]);
  readonly cargando = signal(true);
  readonly error = signal<string | null>(null);

  readonly productos = this.productosCargados.asReadonly();
  readonly categorias = this.categoriasCargadas.asReadonly();
  readonly alergenos = computed<Alergeno[]>(() =>
    this.alergenosCargados().map((alergeno) => alergeno.nombre),
  );
  readonly idAlergenoPorNombre = computed(
    () => new Map(this.alergenosCargados().map((alergeno) => [alergeno.nombre, alergeno.id])),
  );
  readonly carta = computed(() =>
    this.productosCargados().filter((producto) => producto.estado !== 'retirado'),
  );

  constructor() {
    this.cargar();
  }

  /**
   * Carga categorías, alérgenos y productos en paralelo; la vista se actualiza cuando llegan los tres.
   * `incluirInactivos=true` devuelve también los retirados (solo con rol ADMIN; al resto la API se los omite).
   */
  cargar(): void {
    this.cargando.set(true);
    forkJoin({
      categorias: this.api.obtener<CategoriaListadoApi[]>('/categorias'),
      // La API todavía no tiene /alergenos: si falla, la carta carga sin filtro de alérgenos
      alergenos: this.api.obtener<AlergenoApi[]>('/alergenos').pipe(catchError(() => of([]))),
      productos: this.api.obtener<PaginaApi<ProductoCartaApi>>('/productos', {
        incluirInactivos: true,
        size: TAMANO_CATALOGO_COMPLETO,
      }),
    }).subscribe({
      next: ({ categorias, alergenos, productos }) => {
        this.categoriasCargadas.set(categorias.map(mapearCategoriaListado));
        this.alergenosCargados.set(alergenos);
        this.productosCargados.set(productos.content.map(mapearProductoCarta));
        this.error.set(null);
        this.cargando.set(false);
      },
      error: (errorCarga: Error) => {
        this.error.set(errorCarga.message);
        this.cargando.set(false);
      },
    });
  }

  buscarCarta(
    filtros: FiltrosCarta,
    pagina: number,
    tamanoPagina: number,
  ): Observable<PaginaResultados<Producto>> {
    const parametros = parametrosDeFiltrosCarta(filtros, pagina, tamanoPagina, {
      idsCategorias: this.categoriasCargadas().map((categoria) => categoria.id),
      idAlergenoPorNombre: this.idAlergenoPorNombre(),
    });
    const idsDelGrupo = parametros['categoriaId'] as string[] | undefined;
    if (!idsDelGrupo) {
      return this.api
        .obtener<PaginaApi<ProductoCartaApi>>('/productos', parametros)
        .pipe(map((paginaApi) => mapearPagina(paginaApi, mapearProductoCarta)));
    }
    // La API solo admite un `categoriaId`: con Bebidas o Comida se pide la carta
    // completa (con el resto de filtros) y aquí se filtra por grupo y se pagina.
    const parametrosSinCategoria = { ...parametros, categoriaId: undefined, page: 0, size: TAMANO_CATALOGO_COMPLETO };
    return this.api.obtener<PaginaApi<ProductoCartaApi>>('/productos', parametrosSinCategoria).pipe(
      map((paginaApi) => {
        const delGrupo = paginaApi.content
          .map(mapearProductoCarta)
          .filter((producto) => idsDelGrupo.includes(producto.categoriaId));
        return {
          content: delGrupo.slice(pagina * tamanoPagina, (pagina + 1) * tamanoPagina),
          number: pagina,
          size: tamanoPagina,
          totalElements: delGrupo.length,
          totalPages: Math.max(1, Math.ceil(delGrupo.length / tamanoPagina)),
        };
      }),
    );
  }

  porId(id: string): Producto | undefined {
    return this.productosCargados().find((producto) => producto.id === id);
  }

  categoria(id: string): Categoria | undefined {
    return this.categoriasCargadas().find((categoria) => categoria.id === id);
  }

  nombreCategoria(id: string): string {
    return this.categoria(id)?.nombre ?? '—';
  }

  /**
   * Cambia el estado de uno o varios productos. Cada estado usa su endpoint:
   * - disponible ⇄ agotado → `PATCH /productos/{id}/disponibilidad`
   * - retirado → `DELETE /productos/{id}` (baja lógica, RN-01)
   * - retirado → disponible (reactivar) → `PUT /productos/{id}` con `activa: true`
   * Las peticiones de varios productos se lanzan en paralelo con `forkJoin`.
   */
  cambiarEstado(ids: string[], estado: EstadoProducto): Observable<Producto[]> {
    const productos = ids
      .map((id) => this.porId(id))
      .filter((producto): producto is Producto => !!producto);
    if (!productos.length) return of([]);
    return forkJoin(productos.map((producto) => this.peticionCambioEstado(producto, estado))).pipe(
      tap((productosCambiados) => this.fusionarCambios(productosCambiados)),
    );
  }

  private peticionCambioEstado(producto: Producto, estado: EstadoProducto): Observable<Producto> {
    if (estado === 'retirado') {
      return this.api
        .eliminar(`/productos/${producto.id}`)
        .pipe(map(() => ({ ...producto, estado: 'retirado' as const, nota: 'Retirado' })));
    }
    if (producto.estado === 'retirado') {
      return this.api
        .reemplazar<ProductoApi>(
          `/productos/${producto.id}`,
          productoAPeticion({ ...producto, estado }, this.idAlergenoPorNombre()),
        )
        .pipe(map(mapearProducto));
    }
    return this.api
      .modificar<ProductoApi>(`/productos/${producto.id}/disponibilidad`, {
        disponible: estado === 'disponible',
      })
      .pipe(map(mapearProducto));
  }

  guardar(producto: Producto, esNuevo: boolean): Observable<Producto> {
    const cuerpo = productoAPeticion(producto, this.idAlergenoPorNombre());
    const peticion = esNuevo
      ? this.api.crear<ProductoApi>('/productos', cuerpo)
      : this.api.reemplazar<ProductoApi>(`/productos/${producto.id}`, cuerpo);
    return peticion.pipe(
      map(mapearProducto),
      tap((productoGuardado) => this.fusionarCambios([productoGuardado])),
    );
  }

  crearAlergeno(nombre: string): Observable<Alergeno> {
    return this.api.crear<AlergenoApi>('/alergenos', { nombre: nombre.trim() }).pipe(
      tap((alergenoCreado) =>
        this.alergenosCargados.update((alergenos) => [...alergenos, alergenoCreado]),
      ),
      map((alergenoCreado) => alergenoCreado.nombre),
    );
  }

  crearCategoria(nombre: string): Observable<Categoria> {
    return this.api.crear<CategoriaApi>('/categorias', { nombre: nombre.trim() }).pipe(
      map((categoriaCreada) => mapearCategoria(categoriaCreada)),
      tap((categoriaCreada) =>
        this.categoriasCargadas.update((categorias) => [...categorias, categoriaCreada]),
      ),
    );
  }

  eliminarCategoria(id: string): Observable<void> {
    return this.api
      .eliminar(`/categorias/${id}`)
      .pipe(
        tap(() =>
          this.categoriasCargadas.update((categorias) =>
            categorias.filter((categoria) => categoria.id !== id),
          ),
        ),
      );
  }

  /**
   * Agota o repone una categoría entera (`PATCH /categorias/{id}/disponibilidad`, RF-03).
   * La API cambia también todos sus productos, así que después se recarga el catálogo.
   */
  cambiarDisponibilidadCategoria(id: string, disponible: boolean): Observable<Categoria> {
    return this.api
      .modificar<CategoriaApi>(`/categorias/${id}/disponibilidad`, { disponible })
      .pipe(
        map((categoriaApi) =>
          mapearCategoria(categoriaApi, this.categoria(id)?.productosActivos ?? 0),
        ),
        tap(() => this.cargar()),
      );
  }

  /** Baja lógica: conserva el producto en informes e historial. */
  retirar(id: string): Observable<Producto[]> {
    return this.cambiarEstado([id], 'retirado');
  }

  private fusionarCambios(productosCambiados: Producto[]): void {
    this.productosCargados.update((productos) => {
      const productosPorId = new Map(productos.map((producto) => [producto.id, producto]));
      productosCambiados.forEach((producto) => productosPorId.set(producto.id, producto));
      return [...productosPorId.values()];
    });
  }
}
