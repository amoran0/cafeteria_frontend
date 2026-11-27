import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ServicioAutenticacion, INICIO_POR_ROL } from '../services/servicio-autenticacion';

export const guardaSoloInvitados: CanActivateFn = () => {
  const autenticacion = inject(ServicioAutenticacion);
  return (
    !autenticacion.autenticado() ||
    inject(Router).createUrlTree([INICIO_POR_ROL[autenticacion.rol()]])
  );
};
