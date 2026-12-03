import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { Observable, map, tap, throwError } from 'rxjs';
import { PaginaApi, PedidoApi, PedidoPeticionApi } from '../models/api';
import { PaginaResultados } from '../models/pagina';
import { EstadoPedido, FLUJO_PEDIDO, Pedido } from '../models/pedido';
import { ServicioApi } from './servicio-api';
import { ServicioAutenticacion } from './servicio-autenticacion';
import { ServicioCarrito } from './servicio-carrito';
import { estadoPedidoAApi, mapearPagina, mapearPedido } from '../utils/mapeadores';
import { fechaHoyIso } from '../utils/formato';

const ESTADOS_EN_CURSO: EstadoPedido[] = ['pendiente', 'en_preparacion', 'listo'];
const TAMANO_LISTADO_PEDIDOS = 100;

@Injectable({ providedIn: 'root' })
export class ServicioPedidos {
  private readonly api = inject(ServicioApi);
  private readonly autenticacion = inject(ServicioAutenticacion);
  private readonly servicioCarrito = inject(ServicioCarrito);

  private readonly todosLosPedidos = signal<Pedido[]>([]);
  readonly ultimaActualizacion = signal(new Date());
  readonly cargando = signal(true);
  readonly error = signal<string | null>(null);

  // Con rol CLIENTE la API ya devuelve solo sus pedidos
  readonly misPedidos = computed(() =>
    (this.autenticacion.rol() === 'cliente' ? this.todosLosPedidos() : [])
      .slice()
      .sort((pedidoA, pedidoB) => pedidoB.fecha.localeCompare(pedidoA.fecha)),
  );
  readonly pedidoActivo = computed(
    () => this.misPedidos().find((pedido) => ESTADOS_EN_CURSO.includes(pedido.estado)) ?? null,
  );

  readonly pedidosDeHoy = computed(() =>
    this.todosLosPedidos().filter((pedido) => pedido.fecha.startsWith(fechaHoyIso())),
  );

  readonly cola = computed(() =>
    this.todosLosPedidos()
      .filter((pedido) => ESTADOS_EN_CURSO.includes(pedido.estado))
      .sort(
        (pedidoA, pedidoB) =>
          FLUJO_PEDIDO.indexOf(pedidoA.estado) - FLUJO_PEDIDO.indexOf(pedidoB.estado) ||
          pedidoA.fecha.localeCompare(pedidoB.fecha),
      ),
  );
  readonly pendientes = computed(() =>
    this.cola().filter((pedido) => pedido.estado === 'pendiente'),
  );
  readonly pendienteMasAntiguo = computed(() => this.pendientes()[0] ?? null);
  readonly cantidadPorEstado = computed(() => ({
    pendiente: this.pendientes().length,
    en_preparacion: this.cola().filter((pedido) => pedido.estado === 'en_preparacion').length,
    listo: this.cola().filter((pedido) => pedido.estado === 'listo').length,
  }));

  constructor() {
    effect(() => {
      this.autenticacion.usuario();
      untracked(() => this.cargar());
    });
  }

  /** `GET /pedidos`: el cliente recibe solo los suyos; barista y admin, los de hoy. */
  cargar(): void {
    const usuario = this.autenticacion.usuario();
    if (!usuario) {
      this.todosLosPedidos.set([]);
      this.cargando.set(false);
      return;
    }
    this.cargando.set(true);
    // El tablero de barra solo necesita los pedidos de hoy: el filtro de fecha viaja en la URL.
    const desde = usuario.rol === 'cliente' ? undefined : fechaHoyIso();
    this.api
      .obtener<PaginaApi<PedidoApi>>('/pedidos', {
        desde,
        sort: 'fecha,desc',
        size: TAMANO_LISTADO_PEDIDOS,
      })
      .subscribe({
        next: (paginaPedidos) => {
          this.todosLosPedidos.set(paginaPedidos.content.map(mapearPedido));
          this.ultimaActualizacion.set(new Date());
          this.error.set(null);
          this.cargando.set(false);
        },
        error: (errorCarga: Error) => {
          this.error.set(errorCarga.message);
          this.cargando.set(false);
        },
      });
  }

  /** Página del historial; `estado` se envía como filtro de la API (endpoint 11). */
  buscarMisPedidos(
    pagina: number,
    tamanoPagina: number,
    estado?: EstadoPedido,
  ): Observable<PaginaResultados<Pedido>> {
    if (this.autenticacion.rol() !== 'cliente')
      return throwError(() => new Error('Inicia sesión como cliente para ver tus pedidos.'));
    return this.api
      .obtener<PaginaApi<PedidoApi>>('/pedidos', {
        estado: estado && estadoPedidoAApi(estado),
        page: pagina,
        size: tamanoPagina,
        sort: 'fecha,desc',
      })
      .pipe(map((paginaApi) => mapearPagina(paginaApi, mapearPedido)));
  }

  /**
   * Refresca un pedido con `GET /pedidos/{id}` (seguimiento del turno).
   * Si ha cambiado de estado, avisa a las vistas con `ultimaActualizacion`.
   */
  actualizarPedido(id: string): Observable<Pedido> {
    return this.api.obtener<PedidoApi>(`/pedidos/${id}`).pipe(
      map(mapearPedido),
      tap((pedidoRecibido) => {
        const anterior = this.todosLosPedidos().find((pedido) => pedido.id === id);
        this.todosLosPedidos.update((pedidos) =>
          pedidos.map((pedido) => (pedido.id === id ? pedidoRecibido : pedido)),
        );
        if (anterior?.estado !== pedidoRecibido.estado) this.ultimaActualizacion.set(new Date());
      }),
    );
  }

  siguienteEstado(estado: EstadoPedido): EstadoPedido | null {
    const posicion = FLUJO_PEDIDO.indexOf(estado);
    return posicion >= 0 && posicion < FLUJO_PEDIDO.length - 1 ? FLUJO_PEDIDO[posicion + 1] : null;
  }

  /** RN-08: la API rechaza las transiciones no válidas con un 422. */
  cambiarEstado(id: string, estado: EstadoPedido): Observable<Pedido> {
    return this.api
      .modificar<PedidoApi>(`/pedidos/${id}/estado`, { estado: estadoPedidoAApi(estado) })
      .pipe(
        map(mapearPedido),
        tap((pedidoActualizado) =>
          this.todosLosPedidos.update((pedidos) =>
            pedidos.map((pedido) => (pedido.id === id ? pedidoActualizado : pedido)),
          ),
        ),
      );
  }

  avanzar(id: string): Observable<Pedido> | null {
    const pedido = this.todosLosPedidos().find((pedidoBuscado) => pedidoBuscado.id === id);
    const estadoSiguiente = pedido && this.siguienteEstado(pedido.estado);
    return estadoSiguiente ? this.cambiarEstado(id, estadoSiguiente) : null;
  }

  /** RN-08: solo se cancela un pedido pendiente; la API devuelve el uso al cupón. */
  cancelar(id: string): Observable<Pedido> {
    return this.cambiarEstado(id, 'cancelado');
  }

  /**
   * Precios, descuento, IVA y turno los calcula el servidor.
   * El cliente pide para sí mismo; el barista crea un pedido de barra (la API no recibe `clienteId`).
   */
  confirmar(): Observable<Pedido> {
    if (!this.autenticacion.puedePedir())
      return throwError(() => new Error('Inicia sesión como cliente o barista para hacer un pedido.'));
    const cuerpo: PedidoPeticionApi = {
      lineas: this.servicioCarrito.validas().map((linea) => linea.aLineaDePedido()),
      codigoCupon: this.servicioCarrito.codigoCupon(),
      dniSocio: this.servicioCarrito.dniSocio(),
    };
    return this.api.crear<PedidoApi>('/pedidos', cuerpo).pipe(
      map(mapearPedido),
      tap((pedidoCreado) => {
        this.todosLosPedidos.update((pedidos) => [pedidoCreado, ...pedidos]);
        this.servicioCarrito.vaciar();
      }),
    );
  }
}
