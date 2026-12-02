import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  signal,
} from '@angular/core';
import { Icono } from '../icono/icono';

/** Proyecta un `<input type="password">` y alterna su `type` para mostrar lo escrito. */
@Component({
  selector: 'app-campo-contrasena',
  imports: [Icono],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-content />
    <button
      type="button"
      class="campo-contrasena__boton"
      (click)="alternar()"
      [attr.aria-label]="visible() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
      [attr.aria-pressed]="visible()"
      [title]="visible() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
    >
      <app-icono [nombre]="visible() ? 'ojo-tachado' : 'ojo'" [tamano]="18" />
    </button>
  `,
  styles: `
    :host {
      position: relative;
      display: block;
    }
    :host ::ng-deep input {
      padding-right: 44px;
    }
    .campo-contrasena__boton {
      position: absolute;
      top: 50%;
      right: 6px;
      translate: 0 -50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      padding: 0;
      border: 0;
      border-radius: var(--radio-campo);
      background: none;
      color: var(--color-texto-atenuado);
      cursor: pointer;
      transition: color 0.18s ease;
    }
    .campo-contrasena__boton:hover {
      color: var(--color-texto);
    }
    .campo-contrasena__boton:focus-visible {
      outline: none;
      box-shadow: var(--anillo-foco);
    }
  `,
})
export class CampoContrasena {
  private readonly anfitrion = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly entrada = signal<HTMLInputElement | null>(null);

  protected readonly visible = signal(false);

  constructor() {
    afterNextRender(() => this.entrada.set(this.anfitrion.nativeElement.querySelector('input')));
    effect(() => {
      const entrada = this.entrada();
      if (entrada) entrada.type = this.visible() ? 'text' : 'password';
    });
  }

  protected alternar(): void {
    this.visible.update((visible) => !visible);
  }
}
