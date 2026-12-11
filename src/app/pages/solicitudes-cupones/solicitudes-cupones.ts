import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Aviso } from '../../components/aviso/aviso';
import { Icono } from '../../components/icono/icono';
import { CabeceraPagina } from '../../components/cabecera-pagina/cabecera-pagina';
import { ResultadoValidacion } from '../../models/cupon';
import { ServicioCupones } from '../../services/servicio-cupones';
import { formatearEuros, fechaHoyIso } from '../../utils/formato';

@Component({
  selector: 'app-pagina-solicitudes-cupones',
  imports: [ReactiveFormsModule, CabeceraPagina, Aviso, Icono, RouterLink],
  templateUrl: './solicitudes-cupones.html',
  styleUrl: './solicitudes-cupones.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginaSolicitudesCupones {
  private readonly servicioCupones = inject(ServicioCupones);
  private readonly constructorFormularios = inject(FormBuilder).nonNullable;
  protected readonly formatearEuros = formatearEuros;

  protected readonly formularioSolicitud = this.constructorFormularios.group({
    referencia: ['', Validators.required],
    codigo: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9]{4,16}$/)]],
    descuentoFijo: [5, [Validators.required, Validators.min(1)]],
    desde: [fechaHoyIso(), Validators.required],
    hasta: [fechaHoyIso(new Date(Date.now() + 30 * 86400000)), Validators.required],
    usosMax: [1, [Validators.required, Validators.min(1)]],
    minimoCompra: [0, Validators.min(0)],
    email: ['', [Validators.required, Validators.email]],
  });
  protected readonly resumenCuponGenerado = signal<{ codigo: string; texto: string } | null>(null);
  protected readonly errorGeneracion = signal<string | null>(null);

  protected readonly formularioComprobacion = this.constructorFormularios.group({
    codigo: ['', Validators.required],
    importe: [0, [Validators.required, Validators.min(0)]],
    email: ['', Validators.email],
  });
  protected readonly resultadoComprobacion = signal<
    (ResultadoValidacion & { total: number }) | null
  >(null);

  protected generarCupon(): void {
    this.resumenCuponGenerado.set(null);
    this.errorGeneracion.set(null);
    if (this.formularioSolicitud.invalid) {
      this.formularioSolicitud.markAllAsTouched();
      return;
    }
    const datosSolicitud = this.formularioSolicitud.getRawValue();
    this.servicioCupones
      .generarParaSolicitud({ ...datosSolicitud, recibida: fechaHoyIso() })
      .subscribe({
        next: (cuponGenerado) =>
          this.resumenCuponGenerado.set({
            codigo: cuponGenerado.codigo,
            texto:
              `Cupón personal de ${formatearEuros(cuponGenerado.valor)} · activo · 0/${cuponGenerado.usosMax} usos · ` +
              `mínimo ${formatearEuros(cuponGenerado.minimoCompra)} · para ${cuponGenerado.email}.`,
          }),
        error: (errorGenerando: Error) => this.errorGeneracion.set(errorGenerando.message),
      });
  }

  protected comprobarCupon(): void {
    if (this.formularioComprobacion.invalid) {
      this.formularioComprobacion.markAllAsTouched();
      return;
    }
    const datosComprobacion = this.formularioComprobacion.getRawValue();
    // La API valida con la fecha de hoy (RN-06) y devuelve el descuento y el total.
    this.servicioCupones
      .validar(datosComprobacion.codigo, datosComprobacion.importe, datosComprobacion.email)
      .subscribe({
        next: (validacion) =>
          this.resultadoComprobacion.set({
            valido: true,
            descuento: validacion.descuento,
            total: validacion.total,
          }),
        error: (errorValidacion: Error) =>
          this.resultadoComprobacion.set({
            valido: false,
            motivo: errorValidacion.message,
            descuento: 0,
            total: datosComprobacion.importe,
          }),
      });
  }

  /** Un campo se marca en rojo y muestra su mensaje solo después de tocarlo o de intentar enviar. */
  protected campoInvalido(control: AbstractControl): boolean {
    return control.touched && control.invalid;
  }
}
