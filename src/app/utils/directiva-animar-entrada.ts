import { Directive, afterNextRender, signal } from '@angular/core';

/**
 * Pone `.show` un fotograma después del primer pintado, para que las transiciones de Bootstrap
 * (`.fade`, `.fade-contenido`) animen la entrada del elemento al crearse.
 */
@Directive({
  selector: '[appAnimarEntrada]',
  host: { '[class.show]': 'visible()' },
})
export class DirectivaAnimarEntrada {
  protected readonly visible = signal(false);

  constructor() {
    afterNextRender(() => requestAnimationFrame(() => this.visible.set(true)));
  }
}
