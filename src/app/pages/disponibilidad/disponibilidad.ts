import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Aviso, ResultadoOperacion, TonoAviso } from '../../components/aviso/aviso';
import { Icono } from '../../components/icono/icono';
import { CabeceraPagina } from '../../components/cabecera-pagina/cabecera-pagina';
import { CampoBusqueda } from '../../components/campo-busqueda/campo-busqueda';
import { EtiquetaEstado } from '../../components/etiqueta-estado/etiqueta-estado';
import { EstadoProducto, Producto } from '../../models/producto';
import { ServicioProductos } from '../../services/servicio-productos';

import { ServicioNotificaciones } from '../../services/servicio-notificaciones';
import { normalizarBusqueda } from '../../utils/formato';
@Component({
  selector: 'app-pagina-disponibilidad',
  imports: [CabeceraPagina, CampoBusqueda, EtiquetaEstado, Aviso, Icono],
  templateUrl: './disponibilidad.html',
  styleUrl: './disponibilidad.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginaDisponibilidad {
  protected readonly servicioProductos = inject(ServicioProductos);

  protected readonly textoBusqueda = signal('');
  protected readonly categoriaSeleccionada = signal('');
  protected readonly cambioMasivoPorConfirmar = signal<EstadoProducto | null>(null);
  protected readonly resultado = signal<ResultadoOperacion | null>(null);
  private readonly notificaciones = inject(ServicioNotificaciones);

  protected readonly productosFiltrados = computed(() => {
    const busqueda = normalizarBusqueda(this.textoBusqueda());
    return this.servicioProductos
      .productos()
      .filter(
        (producto) =>
          (!this.categoriaSeleccionada() ||
            producto.categoriaId === this.categoriaSeleccionada()) &&
          (!busqueda || normalizarBusqueda(producto.nombre).includes(busqueda)),
      );
  });
  protected readonly recuentos = computed(() => {
    const todosLosProductos = this.servicioProductos.productos();
    return {
      disponibles: todosLosProductos.filter((producto) => producto.estado === 'disponible').length,
      agotados: todosLosProductos.filter((producto) => producto.estado === 'agotado').length,
      visibles: this.productosFiltrados().length,
    };
  });

  protected cambiarEstado(producto: Producto, estado: EstadoProducto): void {
    this.servicioProductos.cambiarEstado([producto.id], estado).subscribe({
      next: () => this.resultado.set(null),
      error: (errorCambio: Error) => this.mostrarResultado('peligro', errorCambio.message),
    });
  }

  /** Productos de la categoría elegida, sin tener en cuenta la búsqueda. */
  protected readonly productosDeCategoria = computed(() =>
    this.servicioProductos
      .productos()
      .filter((producto) => producto.categoriaId === this.categoriaSeleccionada()),
  );

  /** RF-03: toda la categoría en una sola petición (`PATCH /categorias/{id}/disponibilidad`). */
  protected cambiarEstadoMasivo(estado: EstadoProducto): void {
    if (this.cambioMasivoPorConfirmar() !== estado) {
      this.cambioMasivoPorConfirmar.set(estado);
      return;
    }
    const categoriaId = this.categoriaSeleccionada();
    const total = this.productosDeCategoria().length;
    this.servicioProductos
      .cambiarDisponibilidadCategoria(categoriaId, estado === 'disponible')
      .subscribe({
      next: () => {
        const textoEstado = estado === 'disponible' ? 'disponibles' : 'agotados';
        this.mostrarResultado('exito', `${total} productos marcados como ${textoEstado}.`);
        this.cambioMasivoPorConfirmar.set(null);
      },
      error: (errorCambio: Error) => this.mostrarResultado('peligro', errorCambio.message),
    });
  }

  protected registrarReposicion(): void {
    const productosAgotados = this.servicioProductos
      .productos()
      .filter((producto) => producto.estado === 'agotado');
    if (!productosAgotados.length) {
      this.mostrarResultado('informacion', 'No hay productos agotados que reponer.');
      return;
    }
    const ids = productosAgotados.map((producto) => producto.id);
    this.servicioProductos.cambiarEstado(ids, 'disponible').subscribe({
      next: () =>
        this.mostrarResultado(
          'exito',
          `Reposición registrada · ${productosAgotados.length} productos vuelven a estar disponibles.`,
        ),
      error: (errorCambio: Error) => this.mostrarResultado('peligro', errorCambio.message),
    });
  }

  /** El éxito sale como toast; los errores y avisos se quedan en la página. */
  private mostrarResultado(tono: TonoAviso, texto: string): void {
    if (tono === 'exito') {
      this.resultado.set(null);
      this.notificaciones.exito(texto);
      return;
    }
    this.resultado.set({ tono, texto });
  }
}
