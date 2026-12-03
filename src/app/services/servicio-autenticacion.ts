import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, map, tap } from 'rxjs';
import { LoginPeticionApi, RegistroPeticionApi, SesionApi } from '../models/api';
import { Credenciales, DatosRegistro, Rol, Sesion } from '../models/usuario';
import { ServicioApi } from './servicio-api';
import { guardarJson, leerJson } from '../utils/almacen';
import { mapearSesion } from '../utils/mapeadores';

const CLAVE_SESION_GUARDADA = 'tcr.sesion';

export const INICIO_POR_ROL: Record<Rol, string> = {
  publico: '/carta',
  cliente: '/carta',
  barista: '/barista/cola',
  admin: '/admin/carta',
};

/** Sesión guardada con el formato actual (descarta las de versiones anteriores). */
function leerSesionGuardada(): Sesion | null {
  const sesion = leerJson<Sesion>(CLAVE_SESION_GUARDADA);
  return sesion?.token && sesion.usuario && 'clienteId' in sesion.usuario ? sesion : null;
}

@Injectable({ providedIn: 'root' })
export class ServicioAutenticacion {
  private readonly api = inject(ServicioApi);
  private readonly enrutador = inject(Router);

  private readonly sesion = signal(leerSesionGuardada());

  readonly usuario = computed(() => this.sesion()?.usuario ?? null);
  readonly token = computed(() => this.sesion()?.token ?? null);
  readonly rol = computed<Rol>(() => this.sesion()?.usuario.rol ?? 'publico');
  readonly autenticado = computed(() => !!this.sesion());
  /** Pueden hacer pedidos el cliente (para sí mismo) y el barista (pedido de barra, sin cliente). */
  readonly puedePedir = computed(() => this.rol() === 'cliente' || this.rol() === 'barista');

  iniciarSesion(credenciales: Credenciales): Observable<Sesion> {
    const cuerpo: LoginPeticionApi = {
      email: credenciales.email.trim().toLowerCase(),
      password: credenciales.contrasena,
    };
    return this.api.crear<SesionApi>('/auth/login', cuerpo).pipe(
      map(mapearSesion),
      tap((sesionIniciada) => this.guardarSesion(sesionIniciada)),
    );
  }

  registrar(datos: DatosRegistro): Observable<Sesion> {
    // La API no recibe DNI en el registro (UsuarioDTO: email, password, confirmPassword)
    const cuerpo: RegistroPeticionApi = {
      email: datos.email.trim().toLowerCase(),
      password: datos.contrasena,
      confirmPassword: datos.repetirContrasena,
    };
    return this.api.crear<SesionApi>('/auth/registro', cuerpo).pipe(
      map(mapearSesion),
      tap((sesionIniciada) => this.guardarSesion(sesionIniciada)),
    );
  }

  /** El token no se invalida en el servidor (JWT sin estado): basta con olvidarlo. */
  cerrarSesion(): void {
    this.guardarSesion(null);
    this.enrutador.navigateByUrl('/carta');
  }

  private guardarSesion(sesion: Sesion | null): void {
    this.sesion.set(sesion);
    guardarJson(CLAVE_SESION_GUARDADA, sesion);
  }
}
