import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Aviso } from '../../components/aviso/aviso';
import { Icono } from '../../components/icono/icono';
import { CampoContrasena } from '../../components/campo-contrasena/campo-contrasena';
import { CabeceraPagina } from '../../components/cabecera-pagina/cabecera-pagina';
import { ServicioAutenticacion, INICIO_POR_ROL } from '../../services/servicio-autenticacion';

@Component({
  selector: 'app-pagina-acceder',
  imports: [ReactiveFormsModule, CabeceraPagina, Aviso, Icono, CampoContrasena, RouterLink],
  templateUrl: './acceder.html',
  styleUrl: './acceder.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginaAcceder {
  readonly volver = input<string>();

  private readonly autenticacion = inject(ServicioAutenticacion);
  private readonly enrutador = inject(Router);

  protected readonly formulario = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    contrasena: ['', [Validators.required, Validators.minLength(6)]],
  });
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected enviar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.error.set(null);
    this.autenticacion.iniciarSesion(this.formulario.getRawValue()).subscribe({
      next: (sesion) =>
        this.enrutador.navigateByUrl(this.volver() || INICIO_POR_ROL[sesion.usuario.rol]),
      // La API no dice si falla el email o la contraseña, para no revelar qué cuentas existen
      error: (errorInicio: Error) => {
        this.enviando.set(false);
        this.error.set(errorInicio.message || 'No se ha podido iniciar sesión.');
      },
    });
  }
}
