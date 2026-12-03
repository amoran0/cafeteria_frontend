import { ChangeDetectionStrategy, Component, afterNextRender, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CatalogoProductos } from '../../components/catalogo-productos/catalogo-productos';
import { Icono } from '../../components/icono/icono';
import { ServicioAutenticacion } from '../../services/servicio-autenticacion';
import { entorno } from '../../../entornos/entorno';

/** Portada + carta. Los filtros y la rejilla viven en `CatalogoProductos` (también lo usa el pedido de barra). */
@Component({
  selector: 'app-pagina-carta',
  imports: [CatalogoProductos, Icono, RouterLink],
  templateUrl: './carta.html',
  styleUrl: './carta.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginaCarta {
  protected readonly autenticacion = inject(ServicioAutenticacion);
  /** Pone `.show` en la imagen de portada para que entre desde abajo (`.fade.desde-abajo` en bootstrap.scss). */
  protected readonly imagenVisible = signal(false);
  protected readonly imagenPortada = `https://res.cloudinary.com/${entorno.cloudinary.cloudName}/image/upload/roll-canela-detalle.jpg`;

  constructor() {
    // Un fotograma después del primer pintado: así el navegador ve el estado inicial y anima el cambio
    afterNextRender(() => requestAnimationFrame(() => this.imagenVisible.set(true)));
  }
}
