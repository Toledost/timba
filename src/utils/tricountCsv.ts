import { Settlement } from './balance';

/** Moneda que se escribe en el CSV (código ISO). */
export const TRICOUNT_CURRENCY = 'ARS';

const csvField = (value: string) =>
  /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;

const money = (n: number) => (Math.abs(n) < 0.005 ? 0 : n).toFixed(2);

export const isoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/**
 * Genera un CSV con el formato de exportación de Splitwise, que Tricount
 * acepta con "Importar desde Splitwise".
 *
 * Cada pago a realizar se escribe como un gasto: quien cobra "pagó" el monto
 * completo y quien paga "consume" todo. Así Tricount registra la deuda
 * (from le debe `amount` a to). Valores por persona = pagado - consumido.
 *
 * Los montos se usan tal cual vienen de `computeSettlements` (ya redondeados),
 * así el CSV coincide exactamente con lo que se ve en pantalla.
 */
export function buildTricountCsv(
  settlements: Settlement[],
  playerIds: string[],
  getName: (id: string) => string,
  date: Date = new Date(),
  currency: string = TRICOUNT_CURRENCY,
): string {
  const day = isoDate(date);
  const totals: Record<string, number> = Object.fromEntries(playerIds.map((id) => [id, 0]));

  const header = ['Date', 'Description', 'Category', 'Cost', 'Currency', ...playerIds.map(getName)]
    .map(csvField)
    .join(',');

  const rows = settlements.map((s) => {
    totals[s.from] = (totals[s.from] ?? 0) - s.amount;
    totals[s.to] = (totals[s.to] ?? 0) + s.amount;
    const perPlayer = playerIds.map((id) =>
      money(id === s.from ? -s.amount : id === s.to ? s.amount : 0)
    );
    const description = `Timba - ${getName(s.from)} le paga a ${getName(s.to)}`;
    return [day, csvField(description), 'General', money(s.amount), currency, ...perPlayer].join(',');
  });

  const totalRow = [day, 'Total balance', ' ', ' ', currency, ...playerIds.map((id) => money(totals[id]))].join(',');

  return [header, '', ...rows, '', totalRow, ''].join('\n');
}
