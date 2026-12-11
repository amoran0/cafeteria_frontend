import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Aviso } from '../../components/aviso/aviso';
import { Icono } from '../../components/icono/icono';
import { TarjetaIndicador } from '../../components/tarjeta-indicador/tarjeta-indicador';
import { CabeceraPagina } from '../../components/cabecera-pagina/cabecera-pagina';
import { CampoBusqueda } from '../../components/campo-busqueda/campo-busqueda';
import { EtiquetaEstado } from '../../components/etiqueta-estado/etiqueta-estado';
import { GrupoFiltros } from '../../components/grupo-filtros/grupo-filtros';
import { Cupon } from '../../models/cupon';
import { ServicioCupones } from '../../services/servicio-cupones';
import { formatearEuros, formatearFechaCorta, fechaHoyIso, normalizarBusqueda } from '../../utils/formato';
import { esCodigoCuponValido } from '../../utils/validaciones';

function reglasCupon(grupoFormulario: AbstractControl): ValidationErrors | null {
  const { desde, hasta, destinatario, email, tipo, valor } = grupoFormulario.value;
  const errores: ValidationErrors = {};
  if (desde && hasta && hasta < desde) errores['fechas'] = true;
  if (destinatario === 'personal' && !email) errores['emailRequerido'] = true;
  if (tipo === 'porcentaje' && valor > 100) errores['porcentaje'] = true;
  return Object.keys(errores).length ? errores : null;
}

import { ServicioNotificaciones } from '../../services/servicio-notificaciones';
@Component({
  selector: 'app-pagina-cupones',
  imports: [
    ReactiveFormsModule,
    CabeceraPagina,
    TarjetaIndicador,
    CampoBusqueda,
    EtiquetaEstado,
    GrupoFiltros,
    Aviso,
    Icono,
    RouterLink,
  ],
  templateUrl: './cupones.html',
  styleUrl: './cupones.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginaCupones {
  protected readonly servicioCupones = inject(ServicioCupones);
  protected readonly formatearEuros = formatearEuros;

  protected readonly textoBusqueda = signal('');
  protected readonly filtroVigencia = signal('todos');
  protected readonly opcionesVigencia = [
    { valor: 'todos', texto: 'Todos' },
    { valor: 'vigentes', texto: 'Vigentes' },
    { valor: 'caducados', texto: 'Caducados' },
  ];
  private readonly notificaciones = inject(ServicioNotificaciones);
  protected readonly error = signal<string | null>(null);

  protected readonly cuponesFiltrados = computed(() => {
    const busqueda = normalizarBusqueda(this.textoBusqueda());
    return this.servicioCupones
      .cupones()
      .filter(
        (cupon) =>
          !busqueda ||
          normalizarBusqueda(cupon.codigo).includes(busqueda) ||
          normalizarBusqueda(cupon.descripcion).includes(busqueda),
      )
      .filter((cupon) => {
        const estado = this.servicioCupones.estado(cupon);
        if (this.filtroVigencia() === 'vigentes') return estado === 'activo' || estado === 'personal';
        if (this.filtroVigencia() === 'caducados') return estado === 'caducado';
        return true;
      });
  });

  protected readonly formulario = inject(FormBuilder).nonNullable.group(
    {
      codigo: [
        '',
        [
          Validators.required,
          (control: AbstractControl) =>
            control.value && !esCodigoCuponValido(control.value) ? { formato: true } : null,
        ],
      ],
      valor: [10, [Validators.required, Validators.min(1)]],
      tipo: ['porcentaje' as Cupon['tipo']],
      usosMax: [100, [Validators.required, Validators.min(1)]],
      desde: [fechaHoyIso(), Validators.required],
      hasta: [''],
      destinatario: ['publico' as 'publico' | 'personal'],
      minimoCompra: [0, [Validators.min(0)]],
      email: ['', Validators.email],
    },
    { validators: reglasCupon },
  );
  private readonly estadoFormulario = toSignal(this.formulario.statusChanges, {
    initialValue: this.formulario.status,
  });
  protected readonly formularioValido = computed(() => this.estadoFormulario() === 'VALID');

  protected textoVigencia(cupon: Cupon): string {
    if (!cupon.hasta) return 'Sin caducidad';
    return cupon.desde > fechaHoyIso()
      ? `${formatearFechaCorta(cupon.desde)} — ${formatearFechaCorta(cupon.hasta)}`
      : `Hasta ${formatearFechaCorta(cupon.hasta)}`;
  }

  protected guardarCupon(): void {
    this.error.set(null);
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const valores = this.formulario.getRawValue();
    const codigo = valores.codigo.trim().toUpperCase();
    const cupon: Cupon = {
      id: '',
      codigo,
      tipo: valores.tipo,
      valor: valores.valor,
      // La descripción no se envía: la calcula mapearCupon() con la respuesta de la API.
      descripcion: '',
      desde: valores.desde,
      hasta: valores.hasta || null,
      usos: 0,
      usosMax: valores.usosMax,
      minimoCompra: valores.minimoCompra,
      email: valores.destinatario === 'personal' ? valores.email : undefined,
      activo: true,
    };
    this.servicioCupones.crear(cupon).subscribe({
      next: () => {
        this.notificaciones.exito(`Cupón ${codigo} creado.`, 'Cupón guardado');
        this.formulario.reset();
      },
      error: (errorGuardado: Error) => this.error.set(errorGuardado.message),
    });
  }

  protected campoInvalido(nombreCampo: keyof typeof this.formulario.controls): boolean {
    const control = this.formulario.controls[nombreCampo];
    return control.touched && control.invalid;
  }
}
