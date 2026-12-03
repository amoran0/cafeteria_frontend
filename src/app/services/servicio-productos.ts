import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { Observable, forkJoin, map, of, tap } from 'rxjs';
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
import { ServicioAutenticacion } from './servicio-autenticacion';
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
  private readonly autenticacion = inject(ServicioAutenticacion);

  private readonly productosCargados = signal<Producto[]>([]);
  private readonly categoriasCargadas = signal<Categoria[]>([]);
  private readonly alergenosCargados = signal<AlergenoApi[]>([]);
  readonly cargando = signal(true);
  readonly error = signal<string | null>(null);

  readonly productos = this.productosCargados.asReadonly();
  readonly categorias = this.categoriasCargadas.asReadonly();
  /** Alérgenos con su id, para poder renombrarlos. */
  readonly listaAlergenos = this.alergenosCargados.asReadonly();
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
    // Se recarga al cambiar de rol: el admin recibe además los productos retirados.
    effect(() => {
      this.autenticacion.rol();
      untracked(() => this.cargar());
    });
  }

  /**
   * Carga en paralelo categorías, alérgenos y la carta completa (`forkJoin` espera a todas).
   * La carta no trae alérgenos: para eso está `obtener()`.
   */
  cargar(): void {
    this.cargando.set(true);
    const esAdmin = this.autenticacion.rol() === 'admin';
    forkJoin({
      categorias: this.api.obtener<CategoriaListadoApi[]>('/categorias'),
      alergenos: this.api.obtener<AlergenoApi[]>('/alergenos'),
      productos: this.api.obtener<PaginaApi<ProductoCartaApi>>('/productos', {
        size: TAMANO_CATALOGO_COMPLETO,
      }),
      retirados: esAdmin ? this.api.obtener<ProductoApi[]>('/productos/retirados') : of([]),
    }).subscribe({
      next: ({ categorias, alergenos, productos, retirados }) => {
        this.categoriasCargadas.set(categorias.map(mapearCategoriaListado));
        this.alergenosCargados.set(alergenos);
        this.productosCargados.set([
          ...productos.content.map(mapearProductoCarta),
          ...retirados.map(mapearProducto),
        ]);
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
    // Un grupo de la carta son varias categorías: la API acepta `categoriaId` repetido.
    // Si el grupo no tiene ninguna categoría no se pide nada (sin el parámetro saldría toda la carta).
    const idsDelGrupo = parametros['categoriaId'] as string[] | undefined;
    if (idsDelGrupo && !idsDelGrupo.length) {
      return of({ content: [], number: pagina, size: tamanoPagina, totalElements: 0, totalPages: 1 });
    }
    return this.api
      .obtener<PaginaApi<ProductoCartaApi>>('/productos', parametros)
      .pipe(map((paginaApi) => mapearPagina(paginaApi, mapearProductoCarta)));
  }

  /** Detalle con alérgenos (`GET /productos/{id}`); 404 si el producto está dado de baja. */
  obtener(id: string): Observable<Producto> {
    return this.api.obtener<ProductoApi>(`/productos/${id}`).pipe(map(mapearProducto));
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
   * Cambia el estado de uno o varios productos en paralelo:
   * agotado ⇄ disponible con `PATCH /disponibilidad` y retirado con `DELETE` (baja lógica, RN-01).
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

  /** Vuelve a poner en la carta un producto dado de baja (`PUT` solo con `activa: true`). */
  reactivar(id: string): Observable<Producto> {
    return this.api
      .reemplazar<ProductoApi>(`/productos/${id}`, { activa: true })
      .pipe(
        map(mapearProducto),
        tap((producto) => this.fusionarCambios([producto])),
      );
  }

  crearCategoria(nombre: string): Observable<Categoria> {
    return this.api.crear<CategoriaApi>('/categorias', { nombre: nombre.trim() }).pipe(
      map((categoriaApi) => mapearCategoria(categoriaApi)),
      tap((categoria) => this.categoriasCargadas.update((categorias) => [...categorias, categoria])),
    );
  }

  renombrarCategoria(id: string, nombre: string): Observable<Categoria> {
    return this.api.reemplazar<CategoriaApi>(`/categorias/${id}`, { nombre: nombre.trim() }).pipe(
      map((categoriaApi) => mapearCategoria(categoriaApi, this.categoria(id)?.productosActivos ?? 0)),
      tap((categoria) =>
        this.categoriasCargadas.update((categorias) =>
          categorias.map((existente) => (existente.id === id ? categoria : existente)),
        ),
      ),
    );
  }

  crearAlergeno(nombre: string): Observable<AlergenoApi> {
    return this.api
      .crear<AlergenoApi>('/alergenos', { nombre: nombre.trim() })
      .pipe(tap((alergeno) => this.alergenosCargados.update((alergenos) => [...alergenos, alergeno])));
  }

  renombrarAlergeno(id: string, nombre: string): Observable<AlergenoApi> {
    return this.api.reemplazar<AlergenoApi>(`/alergenos/${id}`, { nombre: nombre.trim() }).pipe(
      tap((alergeno) =>
        this.alergenosCargados.update((alergenos) =>
          alergenos.map((existente) => (existente.id === id ? alergeno : existente)),
        ),
      ),
    );
  }

  /** RF-03: la API cambia también sus productos, por eso se recarga el catálogo. */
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

  /** Baja lógica: el producto sigue en los pedidos antiguos y en los informes. */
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
