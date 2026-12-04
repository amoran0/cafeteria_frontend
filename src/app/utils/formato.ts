const formateadorEuros = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  // 'always' agrupa también los miles (1.842,60 €); la librería de tipos de TS aún lo declara como boolean.
  useGrouping: 'always' as unknown as boolean,
});

export function formatearEuros(valor: number): string {
  return formateadorEuros.format(valor);
}

export function formatearDescuento(valor: number): string {
  return '−' + formatearEuros(Math.abs(valor));
}

export function formatearFecha(iso: string): string {
  return new Date(iso).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function formatearFechaCorta(iso: string): string {
  return new Date(iso)
    .toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
    .replace('.', '');
}

export function formatearHora(iso: string): string {
  return new Date(iso).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
}

/** Fecha local en formato ISO corto (yyyy-mm-dd), útil para inputs de tipo date. */
export function fechaHoyIso(fechaBase = new Date()): string {
  const fechaLocal = new Date(fechaBase.getTime() - fechaBase.getTimezoneOffset() * 60000);
  return fechaLocal.toISOString().slice(0, 10);
}

export function minutosDesde(iso: string, ahora = new Date()): number {
  return Math.max(0, Math.round((ahora.getTime() - new Date(iso).getTime()) / 60000));
}

export function formatearEspera(minutos: number): string {
  if (minutos < 60) return `${minutos} min`;
  if (minutos < 60 * 24) return `${Math.floor(minutos / 60)} h`;
  return `${Math.floor(minutos / (60 * 24))} días`;
}

export function resumenLineas(lineas: { cantidad: number; nombre: string }[]): string {
  return lineas.map((linea) => `${linea.cantidad} × ${linea.nombre}`).join(' · ');
}


/** Para buscar sin que importen mayúsculas ni tildes: «Café» y «cafe» dan lo mismo. */
export function normalizarBusqueda(texto: string): string {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}
