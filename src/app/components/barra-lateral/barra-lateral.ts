import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Rol } from '../../models/usuario';
import { ServicioAutenticacion } from '../../services/servicio-autenticacion';
import { ServicioPedidos } from '../../services/servicio-pedidos';
import { ServicioCarrito } from '../../services/servicio-carrito';
import { NEGOCIO, estaAbierto } from '../../utils/negocio';
import { Icono, NombreIcono } from '../icono/icono';

interface ConfiguracionRol {
  etiqueta: string;
  icono: NombreIcono;
  menu: { texto: string; ruta: string }[];
}

const CONFIGURACION_POR_ROL: Record<Rol, ConfiguracionRol> = {
  publico: {
    etiqueta: 'Público',
    icono: 'usuario',
    menu: [
      { texto: 'Carta', ruta: '/carta' },
      { texto: 'Cómo pedir', ruta: '/como-pedir' },
      { texto: 'Acceder', ruta: '/acceder' },
      { texto: 'Crear cuenta', ruta: '/registro' },
    ],
  },
  cliente: {
    etiqueta: 'Cliente',
    icono: 'usuario',
    menu: [
      { texto: 'Carta', ruta: '/carta' },
      { texto: 'Mi pedido', ruta: '/pedido' },
      { texto: 'Historial de pedidos', ruta: '/historial-pedidos' },
      { texto: 'Mi perfil', ruta: '/perfil' },
    ],
  },
  barista: {
    etiqueta: 'Barista',
    icono: 'taza-cafe',
    menu: [
      { texto: 'Cola de pedidos', ruta: '/barista/cola' },
      { texto: 'Nuevo pedido', ruta: '/barista/pedido' },
      { texto: 'Disponibilidad', ruta: '/barista/disponibilidad' },
      { texto: 'Turno', ruta: '/barista/turno' },
    ],
  },
  admin: {
    etiqueta: 'Admin',
    icono: 'escudo',
    menu: [
      { texto: 'Resumen', ruta: '/admin/resumen' },
      { texto: 'Carta', ruta: '/admin/carta' },
      { texto: 'Cupones', ruta: '/admin/cupones' },
      { texto: 'Informes', ruta: '/admin/informes' },
    ],
  },
};

@Component({
  selector: 'app-barra-lateral',
  imports: [RouterLink, RouterLinkActive, Icono],
  templateUrl: './barra-lateral.html',
  styleUrl: './barra-lateral.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BarraLateral {
  protected readonly autenticacion = inject(ServicioAutenticacion);
  private readonly servicioPedidos = inject(ServicioPedidos);
  protected readonly servicioCarrito = inject(ServicioCarrito);

  protected readonly negocio = NEGOCIO;
  protected readonly localAbierto = estaAbierto();
  protected readonly configuracionRol = computed(
    () => CONFIGURACION_POR_ROL[this.autenticacion.rol()],
  );
  /** RN-09: el número de turno es el número de pedidos creados ese día más uno. */
  protected readonly siguienteTurno = computed(
    () => `Turno ${this.servicioPedidos.pedidosDeHoy().length + 1}`,
  );
}
