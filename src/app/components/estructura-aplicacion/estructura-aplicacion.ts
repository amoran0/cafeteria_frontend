import { ChangeDetectionStrategy, Component, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { PiePagina } from '../pie-pagina/pie-pagina';
import { Icono } from '../icono/icono';
import { BarraLateral } from '../barra-lateral/barra-lateral';
import { Notificaciones } from '../notificaciones/notificaciones';
import { ServicioAutenticacion } from '../../services/servicio-autenticacion';
import { ServicioCarrito } from '../../services/servicio-carrito';

@Component({
  selector: 'app-estructura-aplicacion',
  imports: [RouterOutlet, RouterLink, BarraLateral, PiePagina, Icono, Notificaciones],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'menuAbierto.set(false)' },
  template: `
    <a class="saltar-contenido" href="#contenido">Saltar al contenido</a>
    <div class="estructura" [class.esta-abierto]="menuAbierto()">
      <button
        type="button"
        class="estructura__desplegable deslizante"
        aria-controls="menu-lateral"
        [attr.aria-expanded]="menuAbierto()"
        [attr.aria-label]="menuAbierto() ? 'Ocultar menú' : 'Mostrar menú'"
        (click)="menuAbierto.set(!menuAbierto())"
      >
        <app-icono [nombre]="menuAbierto() ? 'cerrar' : 'menu'" [tamano]="20" />
      </button>
      <app-barra-lateral id="menu-lateral" class="estructura__navegacion deslizante" />
      <div class="estructura__fondo fade" [class.show]="menuAbierto()" (click)="menuAbierto.set(false)"></div>
      <div class="estructura__contenido" [attr.inert]="menuAbierto() ? '' : null">
        <main class="estructura__principal" id="contenido" tabindex="-1">
          <!-- Fundido de Bootstrap (.fade/.show) al cambiar de página -->
          <div class="fade" [class.show]="paginaVisible()">
            <router-outlet />
          </div>
          @if (autenticacion.puedePedir() && servicioCarrito.unidades() && !rutaActual().startsWith('/pedido') && !rutaActual().startsWith('/barista/pedido')) {
            <a class="barra-pedido boton boton--primario" [routerLink]="autenticacion.rol() === 'barista' ? '/barista/pedido' : '/pedido'">
              <app-icono nombre="bolsa-compra" /> {{ autenticacion.rol() === 'barista' ? 'Ver pedido' : 'Ver mi pedido' }} ({{ servicioCarrito.unidades() }})
            </a>
          }
        </main>
        @if (autenticacion.rol() === 'publico' || autenticacion.rol() === 'cliente') {
          <app-pie-pagina />
        }
      </div>
    </div>
    <app-notificaciones />
  `,
  styles: `
    .estructura {
      display: grid;
      grid-template-columns: var(--ancho-barra-lateral) minmax(0, 1fr);
      min-height: 100dvh;
    }
    .estructura__contenido {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .estructura__principal {
      flex: 1 0 auto;
      width: 100%;
      max-width: calc(var(--ancho-contenido) + 2 * 48px);
      margin-inline: auto;
      padding: 44px 48px 64px;
      min-width: 0;
      scroll-margin-top: 16px;
    }
    .estructura__principal:focus {
      outline: none;
    }
    .estructura__desplegable,
    .estructura__fondo,
    .barra-pedido {
      display: none;
    }
    @media (max-width: 900px) {
      .estructura {
        --ancho-menu-movil: min(var(--ancho-barra-lateral), 85vw);
        grid-template-columns: 1fr;
      }
      .estructura__principal {
        padding: 76px 16px 40px;
      }
      .barra-pedido {
        display: flex;
        position: sticky;
        bottom: 16px;
        margin-top: 24px;
        z-index: 5;
        box-shadow: var(--sombra-flotante);
      }
      .estructura__navegacion {
        position: fixed;
        inset: 0 auto 0 0;
        width: var(--ancho-menu-movil);
        z-index: 20;
        visibility: hidden;
        transform: translateX(-100%);
      }
      .estructura__fondo {
        display: block;
        position: fixed;
        inset: 0;
        z-index: 10;
        background: rgba(43, 32, 27, 0.5);
        backdrop-filter: blur(2px);
        pointer-events: none;
      }
      .estructura__desplegable {
        display: grid;
        place-items: center;
        position: fixed;
        top: 16px;
        left: 16px;
        z-index: 30;
        width: 44px;
        height: 44px;
        border: 0;
        border-radius: 50%;
        background: var(--color-barra-lateral);
        color: var(--color-acento);
        box-shadow: var(--sombra-flotante);
        cursor: pointer;
      }
      .esta-abierto .estructura__navegacion {
        visibility: visible;
        transform: none;
      }
      .esta-abierto .estructura__fondo {
        pointer-events: auto;
      }
      .esta-abierto .estructura__desplegable {
        transform: translateX(calc(var(--ancho-menu-movil) - 4px));
      }
    }
  `,
})
export class EstructuraAplicacion {
  protected readonly menuAbierto = signal(false);
  protected readonly paginaVisible = signal(false);
  private readonly enrutador = inject(Router);
  protected readonly rutaActual = signal(this.enrutador.url);
  protected readonly autenticacion = inject(ServicioAutenticacion);
  protected readonly servicioCarrito = inject(ServicioCarrito);

  constructor() {
    this.enrutador
      .events.pipe(
        filter((evento) => evento instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        this.menuAbierto.set(false);
        this.rutaActual.set(this.enrutador.url);
        // Se quita .show y se vuelve a poner en el siguiente frame para que Bootstrap anime la entrada
        this.paginaVisible.set(false);
        requestAnimationFrame(() => this.paginaVisible.set(true));
      });

    effect(() => {
      this.autenticacion.usuario();
      untracked(() => this.menuAbierto.set(false));
    });
  }
}
