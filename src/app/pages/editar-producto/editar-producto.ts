import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Aviso } from '../../components/aviso/aviso';
import { Icono } from '../../components/icono/icono';
import { CabeceraPagina } from '../../components/cabecera-pagina/cabecera-pagina';
import { EtiquetaEstado } from '../../components/etiqueta-estado/etiqueta-estado';
import { DialogoConfirmacion } from '../../components/dialogo-confirmacion/dialogo-confirmacion';
import { ServicioNotificaciones } from '../../services/servicio-notificaciones';
import { Alergeno, EstadoProducto, Producto } from '../../models/producto';
import { ServicioProductos } from '../../services/servicio-productos';
import { ServicioImagenes } from '../../services/servicio-imagenes';
import { PipeEuro } from '../../utils/pipe-euro';
import { TIPOS_IMAGEN_PERMITIDOS, errorDeImagen } from '../../utils/validaciones';

@Component({
  selector: 'app-pagina-editar-producto',
  imports: [
    ReactiveFormsModule,
    CabeceraPagina,
    Aviso,
    Icono,
    EtiquetaEstado,
    DialogoConfirmacion,
    PipeEuro,
    RouterLink,
  ],
  templateUrl: './editar-producto.html',
  styleUrl: './editar-producto.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginaEditarProducto {
  /** `:id` de la ruta, o `nuevo` para crear. */
  readonly id = input.required<string>();

  protected readonly servicioProductos = inject(ServicioProductos);
  private readonly enrutador = inject(Router);
  private readonly notificaciones = inject(ServicioNotificaciones);

  protected readonly todosAlergenos = this.servicioProductos.alergenos;
  protected readonly esNuevo = computed(() => this.id() === 'nuevo');
  protected readonly producto = signal<Producto | null>(null);
  protected readonly cargandoProducto = signal(false);
  protected readonly pidiendoConfirmacionRetirada = signal(false);
  protected readonly guardando = signal(false);
  protected readonly errorGuardado = signal<string | null>(null);
  protected readonly desplegableAlergenosAbierto = signal(false);

  private readonly servicioImagenes = inject(ServicioImagenes);
  protected readonly tiposImagen = TIPOS_IMAGEN_PERMITIDOS.join(',');
  protected readonly subiendoImagen = signal(false);
  protected readonly errorImagen = signal<string | null>(null);

  protected readonly formulario = inject(FormBuilder).nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(60)]],
    categoriaId: ['', Validators.required],
    precio: [0, [Validators.required, Validators.min(0.1), Validators.max(99)]],
    estado: ['disponible' as EstadoProducto, Validators.required],
    alergenos: [[] as Alergeno[]],
    descripcion: ['', Validators.maxLength(280)],
    /** URL de Cloudinary; se rellena al subir la imagen y viaja como `imagenUrl`. */
    imagen: [''],
  });

  constructor() {
    // Hay que partir del detalle: con los alérgenos vacíos de la carta, el PUT los borraría.
    effect(() => {
      const id = this.id();
      if (id === 'nuevo') return;
      untracked(() => {
        this.cargandoProducto.set(true);
        this.servicioProductos.obtener(id).subscribe({
          next: (producto) => {
            this.producto.set(producto);
            this.cargandoProducto.set(false);
          },
          error: (errorCarga: Error) => {
            this.errorGuardado.set(errorCarga.message);
            this.cargandoProducto.set(false);
          },
        });
      });
    });
    effect(() => {
      const productoCargado = this.producto();
      if (productoCargado && !this.formulario.dirty) {
        this.formulario.reset({
          nombre: productoCargado.nombre,
          categoriaId: productoCargado.categoriaId,
          precio: productoCargado.precio,
          estado: productoCargado.estado,
          alergenos: [...productoCargado.alergenos],
          descripcion: productoCargado.descripcion,
          imagen: productoCargado.imagen ?? '',
        });
      }
    });
  }

  protected tieneAlergeno(alergeno: Alergeno): boolean {
    return this.formulario.controls.alergenos.value.includes(alergeno);
  }

  protected alternarAlergeno(alergeno: Alergeno): void {
    const controlAlergenos = this.formulario.controls.alergenos;
    controlAlergenos.setValue(
      this.tieneAlergeno(alergeno)
        ? controlAlergenos.value.filter((alergenoMarcado) => alergenoMarcado !== alergeno)
        : [...controlAlergenos.value, alergeno],
    );
    controlAlergenos.markAsDirty();
  }

  protected cerrarDesplegableAlergenos(evento: FocusEvent): void {
    const contenedor = evento.currentTarget as HTMLElement;
    if (!contenedor.contains(evento.relatedTarget as Node | null))
      this.desplegableAlergenosAbierto.set(false);
  }

  protected guardarProducto(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const valores = this.formulario.getRawValue();
    const id = this.esNuevo() ? '' : this.id();
    const productoAnterior: Partial<Producto> = this.producto() ?? {};
    const precioRedondeado = Math.round(valores.precio * 100) / 100;
    const productoGuardado = {
      ...productoAnterior,
      ...valores,
      id,
      precio: precioRedondeado,
      imagen: valores.imagen || undefined,
    } as Producto;
    this.guardando.set(true);
    this.errorGuardado.set(null);
    this.servicioProductos.guardar(productoGuardado, this.esNuevo()).subscribe({
      // Al guardar se vuelve a la carta: así no se puede enviar el mismo formulario una y otra vez
      next: (productoGuardadoEnApi) => {
        this.notificaciones.exito(
          `«${productoGuardadoEnApi.nombre}» ${this.esNuevo() ? 'se ha creado' : 'se ha guardado'}.`,
          this.esNuevo() ? 'Producto creado' : 'Cambios guardados',
        );
        this.enrutador.navigateByUrl('/admin/carta');
      },
      error: (errorGuardando: Error) => {
        this.guardando.set(false);
        this.errorGuardado.set(errorGuardando.message);
      },
    });
  }

  /**
   * Valida el archivo elegido y lo sube a Cloudinary. La URL que devuelve se guarda en el formulario
   * y se envía a la API al pulsar Guardar (el producto no cambia hasta entonces).
   */
  protected elegirImagen(evento: Event): void {
    const selector = evento.target as HTMLInputElement;
    const archivo = selector.files?.[0];
    selector.value = ''; // permite volver a elegir el mismo archivo
    if (!archivo) return;
    const motivo = errorDeImagen(archivo);
    this.errorImagen.set(motivo);
    if (motivo) return;
    this.subiendoImagen.set(true);
    this.servicioImagenes.subir(archivo).subscribe({
      next: (url) => {
        this.formulario.controls.imagen.setValue(url);
        this.formulario.controls.imagen.markAsDirty();
        this.subiendoImagen.set(false);
      },
      error: (errorSubida: Error) => {
        this.errorImagen.set(errorSubida.message);
        this.subiendoImagen.set(false);
      },
    });
  }

  protected retirarProducto(): void {
    const nombre = this.producto()?.nombre ?? 'El producto';
    this.pidiendoConfirmacionRetirada.set(false);
    this.servicioProductos.retirar(this.id()).subscribe({
      next: () => {
        this.notificaciones.exito(`${nombre} ya no aparece en la carta.`, 'Producto retirado');
        this.enrutador.navigateByUrl('/admin/carta');
      },
      error: (errorRetirando: Error) => this.errorGuardado.set(errorRetirando.message),
    });
  }

  protected campoInvalido(nombreCampo: keyof typeof this.formulario.controls): boolean {
    const control = this.formulario.controls[nombreCampo];
    return control.touched && control.invalid;
  }
}
