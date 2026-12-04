import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Aviso, ResultadoOperacion } from '../../components/aviso/aviso';
import { GrupoFiltros, OpcionFiltro } from '../../components/grupo-filtros/grupo-filtros';
import { Icono } from '../../components/icono/icono';
import { CabeceraPagina } from '../../components/cabecera-pagina/cabecera-pagina';
import { CampoBusqueda } from '../../components/campo-busqueda/campo-busqueda';
import { EtiquetaEstado } from '../../components/etiqueta-estado/etiqueta-estado';
import { TarjetaAnadir } from '../../components/tarjeta-anadir/tarjeta-anadir';
import { ServicioProductos } from '../../services/servicio-productos';
import { Categoria, Producto } from '../../models/producto';
import { PipeEuro } from '../../utils/pipe-euro';

/** Categoría o alérgeno que se está renombrando en la lista. */
interface Edicion {
  tipo: 'categoria' | 'alergeno';
  id: string;
  nombre: string;
}

import { ServicioNotificaciones } from '../../services/servicio-notificaciones';
import { normalizarBusqueda } from '../../utils/formato';
@Component({
  selector: 'app-pagina-gestion-carta',
  imports: [
    CabeceraPagina,
    CampoBusqueda,
    GrupoFiltros,
    EtiquetaEstado,
    TarjetaAnadir,
    Aviso,
    Icono,
    PipeEuro,
    RouterLink,
    NgTemplateOutlet,
  ],
  templateUrl: './gestion-carta.html',
  styleUrl: './gestion-carta.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginaGestionCarta {
  protected readonly servicioProductos = inject(ServicioProductos);
  protected readonly alergenos = this.servicioProductos.alergenos;

  protected readonly textoBusqueda = signal('');
  protected readonly seccionVisible = signal('productos');

  protected readonly opcionesSeccion = computed<OpcionFiltro[]>(() => [
    { valor: 'productos', texto: `Productos · ${this.servicioProductos.productos().length}` },
    { valor: 'categorias', texto: `Categorías · ${this.servicioProductos.categorias().length}` },
    { valor: 'alergenos', texto: `Alérgenos · ${this.alergenos().length}` },
  ]);

  protected readonly productosFiltrados = computed(() => {
    const busqueda = normalizarBusqueda(this.textoBusqueda());
    return this.servicioProductos.productos().filter((producto) => {
      const nombreCategoria = normalizarBusqueda(this.servicioProductos.nombreCategoria(producto.categoriaId));
      return (
        !busqueda ||
        normalizarBusqueda(producto.nombre).includes(busqueda) ||
        nombreCategoria.includes(busqueda)
      );
    });
  });

  protected readonly productosActivos = computed(
    () => this.productosFiltrados().filter((producto) => producto.estado !== 'retirado').length,
  );

  protected readonly resultado = signal<ResultadoOperacion | null>(null);
  private readonly notificaciones = inject(ServicioNotificaciones);
  protected readonly edicion = signal<Edicion | null>(null);
  /** Id de la categoría cuya disponibilidad se está cambiando, para no enviar la petición dos veces. */
  protected readonly categoriaCambiando = signal<string | null>(null);

  /** RF-03: agota o repone la categoría y todos sus productos (`PATCH /categorias/{id}/disponibilidad`). */
  protected cambiarDisponibilidadCategoria(categoria: Categoria): void {
    const disponible = !categoria.disponible;
    this.categoriaCambiando.set(categoria.id);
    this.servicioProductos.cambiarDisponibilidadCategoria(categoria.id, disponible).subscribe({
      next: () => {
        this.categoriaCambiando.set(null);
        this.avisar('exito', `«${categoria.nombre}» ${disponible ? 'vuelve a estar disponible' : 'está agotada'}.`);
      },
      error: (errorCambio: Error) => {
        this.categoriaCambiando.set(null);
        this.avisar('peligro', errorCambio.message);
      },
    });
  }

  protected reactivar(producto: Producto): void {
    this.servicioProductos.reactivar(producto.id).subscribe({
      next: () => this.avisar('exito', `«${producto.nombre}» vuelve a estar en la carta.`),
      error: (errorReactivando: Error) => this.avisar('peligro', errorReactivando.message),
    });
  }

  protected crearCategoria(nombre: string): void {
    this.servicioProductos.crearCategoria(nombre).subscribe({
      next: (categoria) => this.avisar('exito', `Categoría «${categoria.nombre}» creada.`),
      error: (errorCreando: Error) => this.avisar('peligro', errorCreando.message),
    });
  }

  protected crearAlergeno(nombre: string): void {
    this.servicioProductos.crearAlergeno(nombre).subscribe({
      next: (alergeno) => this.avisar('exito', `Alérgeno «${alergeno.nombre}» creado.`),
      error: (errorCreando: Error) => this.avisar('peligro', errorCreando.message),
    });
  }

  protected empezarEdicion(tipo: Edicion['tipo'], id: string, nombre: string): void {
    this.resultado.set(null);
    this.edicion.set({ tipo, id, nombre });
  }

  protected guardarEdicion(): void {
    const edicion = this.edicion();
    if (!edicion?.nombre.trim()) return;
    const peticion =
      edicion.tipo === 'categoria'
        ? this.servicioProductos.renombrarCategoria(edicion.id, edicion.nombre)
        : this.servicioProductos.renombrarAlergeno(edicion.id, edicion.nombre);
    peticion.subscribe({
      next: ({ nombre }) => {
        this.edicion.set(null);
        this.avisar('exito', `Nombre cambiado a «${nombre}».`);
      },
      error: (errorGuardando: Error) => this.avisar('peligro', errorGuardando.message),
    });
  }

  protected cambiarSeccion(seccion: string): void {
    this.seccionVisible.set(seccion);
    this.edicion.set(null);
    this.resultado.set(null);
  }

  /** El éxito sale como toast; los errores se quedan junto a la sección donde han ocurrido. */
  private avisar(tono: ResultadoOperacion['tono'], texto: string): void {
    if (tono === 'exito') {
      this.resultado.set(null);
      this.notificaciones.exito(texto);
      return;
    }
    this.resultado.set({ tono, texto });
  }
}
