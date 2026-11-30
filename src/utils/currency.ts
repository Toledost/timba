/**
 * Formatos en español (Argentina): punto de miles y coma decimal.
 * Se arman a mano en vez de usar `toLocaleString('es-AR')` para que el
 * resultado sea idéntico en Android (Hermes), iOS, web y en los tests.
 */

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const pad2 = (n: number) => String(n).padStart(2, '0');

/** 4550 → "4.550", 10.5 → "10,5", 1234.56 → "1.234,56" (hasta 2 decimales, sin ceros de más). */
export function formatNumber(value: number, decimals = 2): string {
  const fixed = Math.abs(value).toFixed(decimals);
  const [int, dec = ''] = fixed.split('.');
  const intWithDots = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const trimmedDec = dec.replace(/0+$/, '');
  const sign = value < 0 && Number(fixed) !== 0 ? '-' : ''; // evita "-0"
  return `${sign}${intWithDots}${trimmedDec ? `,${trimmedDec}` : ''}`;
}

/**
 * Lee un monto tipeado por el usuario, aceptando coma o punto decimal
 * ("10,5" → 10.5). Devuelve null si no es un número mayor a 0.
 */
export function parsePositiveAmount(text: string): number | null {
  const value = parseFloat(text.trim().replace(',', '.'));
  return Number.isFinite(value) && value > 0 ? value : null;
}

/**
 * Monto con signo y separadores.
 * 4550 → "$4.550", -1000 → "-$1.000", 0 → "$0", 10.5 → "$10,5"
 */
export function formatCurrency(amount: number): string {
  const formatted = formatNumber(Math.abs(amount));
  return amount < 0 && formatted !== '0' ? `-$${formatted}` : `$${formatted}`;
}

/** Saldo expresado en juegos: 9100 con juego de 4550 → "+2,00j". */
export function formatGames(balance: number, gameValue: number): string {
  if (gameValue === 0) return '0j';
  const games = balance / gameValue;
  const abs = Math.abs(games).toFixed(2);
  const sign = Number(abs) === 0 ? '' : games > 0 ? '+' : '-';
  return `${sign}${abs.replace('.', ',')}j`;
}

/** "14:05" */
export function formatTime(timestamp: number): string {
  const d = new Date(timestamp);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** "30 nov 14:05" */
export function formatDateTime(timestamp: number): string {
  const d = new Date(timestamp);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${formatTime(timestamp)}`;
}

/** "30 nov" (para ejes y etiquetas cortas) */
export function formatShortDate(timestamp: number): string {
  const d = new Date(timestamp);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}
