import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Aviso } from '../../components/aviso/aviso';
import { MisCupones } from '../../components/mis-cupones/mis-cupones';
import { Icono } from '../../components/icono/icono';
import { TarjetaIndicador } from '../../components/tarjeta-indicador/tarjeta-indicador';
import { CabeceraPagina } from '../../components/cabecera-pagina/cabecera-pagina';
import { ServicioAutenticacion } from '../../services/servicio-autenticacion';
import { ServicioPedidos } from '../../services/servicio-pedidos';
import { ServicioProductos } from '../../services/servicio-productos';
import { NEGOCIO } from '../../utils/negocio';

type Seccion = 'como-funciona' | 'perfil' | 'turno' | 'resumen';

const TITULO_Y_SUBTITULO_POR_SECCION: Record<Seccion, [titulo: string, subtitulo: string]> = {
  'como-funciona': ['Cómo pedir', 'Pide desde la web y recoge en barra sin esperar cola.'],
  perfil: ['Mi perfil', 'Tus datos y ventajas de socio.'],
  turno: ['Turno', 'Resumen de tu turno de barra.'],
  resumen: ['Resumen', 'Vista rápida del local hoy.'],
};

/**
 * Vistas del menú que no tienen pantalla en el mockup (Cómo funciona, Mi perfil, Turno, Resumen).
 * Se resuelven con una página sencilla según `data.seccion` de la ruta.
 */
@Component({
  selector: 'app-pagina-informacion-seccion',
  imports: [CabeceraPagina, Aviso, TarjetaIndicador, RouterLink, Icono, MisCupones],
  templateUrl: './informacion-seccion.html',
  styles: `
    .pasos {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 32px;
      margin-bottom: 32px;
    }
    .paso {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding-top: 16px;
      border-top: 2px solid var(--color-primario);
    }
    .paso__numero {
      font: 700 15px var(--fuente-sans);
      color: var(--color-primario);
    }
    .indicadores {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 12px;
      margin-bottom: 20px;
    }
    dl {
      display: grid;
      grid-template-columns: 160px minmax(0, 1fr);
      gap: 10px;
      margin: 0;
    }
    dd {
      margin: 0;
      font-weight: 700;
      min-width: 0;
    }
    /* El correo puede ser muy largo: se recorta con puntos suspensivos en vez de desbordar la tarjeta */
    .dato-email {
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
    @media (max-width: 600px) {
      dl {
        grid-template-columns: 110px minmax(0, 1fr);
      }
    }
    .fila--envolver {
      flex-wrap: wrap;
    }
    .acciones-perfil {
      margin-top: 24px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginaInformacionSeccion {
  readonly seccion = input.required<Seccion>();
  protected readonly autenticacion = inject(ServicioAutenticacion);
  protected readonly servicioPedidos = inject(ServicioPedidos);
  protected readonly servicioProductos = inject(ServicioProductos);
  protected readonly negocio = NEGOCIO;

  protected readonly textos = computed(() => TITULO_Y_SUBTITULO_POR_SECCION[this.seccion()]);
  /** Perfil: muestra u oculta la lista de cupones del cliente. */
  protected readonly verCupones = signal(false);
  protected readonly productosAgotados = computed(
    () =>
      this.servicioProductos.productos().filter((producto) => producto.estado === 'agotado').length,
  );
}
