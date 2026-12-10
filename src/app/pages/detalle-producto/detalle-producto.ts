import { ChangeDetectionStrategy, Component, effect, inject, input, signal, untracked } from '@angular/core';
import { Producto } from '../../models/producto';
import { Router, RouterLink } from '@angular/router';
import { Aviso } from '../../components/aviso/aviso';
import { Icono } from '../../components/icono/icono';
import { CabeceraPagina } from '../../components/cabecera-pagina/cabecera-pagina';
import { ServicioAutenticacion } from '../../services/servicio-autenticacion';
import { ServicioCarrito } from '../../services/servicio-carrito';
import { ServicioProductos } from '../../services/servicio-productos';
import { PipeEuro } from '../../utils/pipe-euro';
import { DirectivaAnimarEntrada } from '../../utils/directiva-animar-entrada';

@Component({
  selector: 'app-pagina-detalle-producto',
  imports: [CabeceraPagina, Aviso, Icono, PipeEuro, RouterLink, DirectivaAnimarEntrada],
  templateUrl: './detalle-producto.html',
  styleUrl: './detalle-producto.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginaDetalleProducto {
  /** Parámetro de ruta `:id` (enlazado con withComponentInputBinding). */
  readonly id = input.required<string>();

  protected readonly servicioProductos = inject(ServicioProductos);
  protected readonly autenticacion = inject(ServicioAutenticacion);
  private readonly servicioCarrito = inject(ServicioCarrito);
  private readonly enrutador = inject(Router);

  protected readonly producto = signal<Producto | null>(null);
  protected readonly cargando = signal(true);
  protected readonly imagenNoDisponible = signal(false);
  protected readonly fotoCargada = signal(false);
  protected readonly alergenosCargando = signal(true);
  protected readonly mensajeAnadido = signal<string | null>(null);
  protected readonly anadido = signal(false);

  constructor() {
    // El detalle se pide a la API porque la carta paginada no incluye los alérgenos.
    effect(() => {
      const id = this.id();
      untracked(() => {
        // Si el producto ya viene de la carta se pinta al momento con esos datos,
        // y solo los alérgenos esperan a la respuesta del servidor.
        const deLaCarta = this.servicioProductos.porId(id);
        this.producto.set(deLaCarta ?? null);
        this.cargando.set(!deLaCarta);
        this.alergenosCargando.set(true);
        this.fotoCargada.set(false);
        this.servicioProductos.obtener(id).subscribe({
          next: (producto) => {
            this.producto.set(producto);
            this.cargando.set(false);
            this.alergenosCargando.set(false);
          },
          error: () => {
            this.producto.set(null);
            this.cargando.set(false);
            this.alergenosCargando.set(false);
          },
        });
      });
    });
  }

  protected anadirAlPedido(): void {
    const producto = this.producto();
    if (!producto) return;
    if (!this.autenticacion.puedePedir()) {
      this.enrutador.navigate(['/acceder'], { queryParams: { volver: '/carta/' + producto.id } });
      return;
    }
    const anadido = this.servicioCarrito.anadir(producto);
    if (anadido) {
      this.anadido.set(true);
      setTimeout(() => this.anadido.set(false), 900);
    }
    this.mensajeAnadido.set(anadido ? null : 'Has alcanzado el máximo de 15 líneas por pedido.');
  }
}
