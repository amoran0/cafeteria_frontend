import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Aviso } from '../aviso/aviso';
import { EtiquetaEstado } from '../etiqueta-estado/etiqueta-estado';
import { Cupon } from '../../models/cupon';
import { ServicioCupones } from '../../services/servicio-cupones';
import { formatearFechaCorta } from '../../utils/formato';
import { describirCupon } from '../../utils/mapeadores';

/**
 * Cupones del cliente (los personales y los públicos que ha usado), separados en activos y expirados.
 * Expirado agrupa los tres casos en que ya no se puede usar: caducado, sin usos o desactivado.
 */
@Component({
  selector: 'app-mis-cupones',
  imports: [Aviso, EtiquetaEstado],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (cargando()) {
      <p class="atenuado">
        <span class="spinner-border spinner-border-sm" aria-hidden="true"></span> Cargando tus cupones…
      </p>
    } @else if (error(); as mensajeError) {
      <app-aviso tono="peligro">{{ mensajeError }}</app-aviso>
    } @else {
      @for (grupo of grupos(); track grupo.titulo) {
        <section class="grupo">
          <h3 class="t-titulo-3">{{ grupo.titulo }} ({{ grupo.cupones.length }})</h3>
          <ul class="cupones">
            @for (cupon of grupo.cupones; track cupon.id) {
              <li class="cupon">
                <div class="expandir">
                  <strong>{{ cupon.codigo }}</strong>
                  <p class="t-pequeno atenuado">{{ descripcion(cupon) }}</p>                </div>
                <span class="t-pequeno atenuado">{{ textoVigencia(cupon) }}</span>
                <span class="t-pequeno tabular">{{ cupon.usos }} / {{ cupon.usosMax || '∞' }} usos</span>
                <app-etiqueta-estado [texto]="etiqueta(cupon)[0]" [tono]="etiqueta(cupon)[1]" />
              </li>
            } @empty {
              <li class="atenuado t-pequeno">{{ grupo.vacio }}</li>
            }
          </ul>
        </section>
      }
    }
  `,
  styles: `
    :host {
      display: block;
      margin-top: 24px;
    }
    .grupo + .grupo {
      margin-top: 20px;
    }
    .cupones {
      list-style: none;
      margin: 8px 0 0;
      padding: 0;
    }
    .cupon {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px 16px;
      padding: 12px 0;
    }
  `,
})
export class MisCupones {
  private readonly servicioCupones = inject(ServicioCupones);

  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  private readonly cupones = signal<Cupon[]>([]);

  /** Activos primero los que caducan antes; expirados primero los más recientes. */
  private readonly activos = computed(() =>
    this.cupones()
      .filter((cupon) => this.estaActivo(cupon))
      .sort((cuponA, cuponB) => (cuponA.hasta ?? '9999').localeCompare(cuponB.hasta ?? '9999')),
  );
  private readonly expirados = computed(() =>
    this.cupones()
      .filter((cupon) => !this.estaActivo(cupon))
      .sort((cuponA, cuponB) => (cuponB.hasta ?? '').localeCompare(cuponA.hasta ?? '')),
  );
  protected readonly grupos = computed(() => [
    { titulo: 'Activos', cupones: this.activos(), vacio: 'No tienes cupones activos.' },
    { titulo: 'Expirados', cupones: this.expirados(), vacio: 'No tienes cupones expirados.' },
  ]);

  constructor() {
    this.servicioCupones.misCupones().subscribe({
      next: (cuponesRecibidos) => {
        this.cupones.set(cuponesRecibidos);
        this.cargando.set(false);
      },
      error: (errorCarga: Error) => {
        this.error.set(errorCarga.message);
        this.cargando.set(false);
      },
    });
  }

  private estaActivo(cupon: Cupon): boolean {
    return ['activo', 'personal'].includes(this.servicioCupones.estado(cupon));
  }

  /** Texto y tono de la etiqueta: para el cliente da igual si es personal o público, ambos se muestran como «Activo». */
  protected etiqueta(cupon: Cupon): [string, 'exito' | 'peligro' | 'neutro'] {
    switch (this.servicioCupones.estado(cupon)) {
      case 'caducado':
        return ['Caducado', 'peligro'];
      case 'agotado':
        return ['Usos agotados', 'peligro'];
      case 'inactivo':
        return ['Desactivado', 'neutro'];
      default:
        return ['Activo', 'exito'];
    }
  }

  /** Descuento, a qué productos se aplica y mínimo; sin el email, que en sus propios cupones no aporta nada. */
  protected descripcion(cupon: Cupon): string {
    return describirCupon({ ...cupon, email: undefined });
  }

  protected textoVigencia(cupon: Cupon): string {
    return cupon.hasta ? `Hasta ${formatearFechaCorta(cupon.hasta)}` : 'Sin caducidad';
  }
}
