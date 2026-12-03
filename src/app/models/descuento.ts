import { DescuentoAplicado, TipoDescuento } from './pedido';
import { redondear } from '../utils/calculos';

/**
 * Base de los descuentos del carrito (herencia y polimorfismo).
 * Cupón y socio FitZone calculan su importe de forma distinta (`calcularImporte`),
 * pero el carrito los compara con el mismo `aplicar()` para quedarse con el mayor (RN-07).
 */
export abstract class Descuento {
  protected constructor(
    readonly tipo: TipoDescuento,
    protected readonly origen: string,
  ) {}

  protected abstract calcularImporte(subtotal: number): number;

  abstract describir(): string;

  /** Redondeado a céntimos, entre 0 y el subtotal. */
  importePara(subtotal: number): number {
    return Math.min(Math.max(0, redondear(this.calcularImporte(subtotal))), subtotal);
  }

  aplicar(subtotal: number): DescuentoAplicado {
    return {
      tipo: this.tipo,
      etiqueta: `${this.origen} · ${this.describir()}`,
      importe: this.importePara(subtotal),
    };
  }
}

export class DescuentoPorcentaje extends Descuento {
  constructor(
    origen: string,
    private readonly porcentaje: number,
    tipo: TipoDescuento = 'cupon',
  ) {
    super(tipo, origen);
  }

  protected calcularImporte(subtotal: number): number {
    return (subtotal * this.porcentaje) / 100;
  }

  describir(): string {
    return `${this.porcentaje} %`;
  }
}

export class DescuentoImporteFijo extends Descuento {
  constructor(
    origen: string,
    private readonly importe: number,
  ) {
    super('cupon', origen);
  }

  protected calcularImporte(): number {
    return this.importe;
  }

  describir(): string {
    return this.importe.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });
  }
}

export class DescuentoSocioFitZone extends DescuentoPorcentaje {
  static readonly PORCENTAJE = 10;

  constructor(private readonly dni: string) {
    super('Socio FitZone', DescuentoSocioFitZone.PORCENTAJE, 'socio');
  }

  override describir(): string {
    return `${super.describir()} · DNI ···${this.dni.slice(-4)}`;
  }
}

/** De varios descuentos, devuelve el que más ahorra (cupón y socio no se suman). */
export function elegirMejorDescuento(
  subtotal: number,
  descuentos: (Descuento | null)[],
): DescuentoAplicado | null {
  const aplicados = descuentos
    .filter((descuento): descuento is Descuento => descuento !== null)
    .map((descuento) => descuento.aplicar(subtotal))
    .filter((aplicado) => aplicado.importe > 0)
    .sort((descuentoA, descuentoB) => descuentoB.importe - descuentoA.importe);
  return aplicados[0] ?? null;
}
