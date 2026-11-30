import { SessionPlayer, Transaction } from '../types';

/** Convierte pesos a centavos enteros (evita acumular errores de coma flotante). */
export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

/** Redondea un monto a centavos (0.1 + 0.2 → 0.3). */
export function roundToCents(amount: number): number {
  return toCents(amount) / 100;
}

/** True si el monto es $0 a nivel de centavos. */
export function isZeroAmount(amount: number): boolean {
  return toCents(amount) === 0;
}

/**
 * Compute the total sum of all player balances.
 * In a valid zero-sum session this should always be 0.
 */
export function getTotalBalance(players: SessionPlayer[]): number {
  return players.reduce((cents, p) => cents + toCents(p.balance), 0) / 100;
}

/**
 * Returns true if all balances sum to zero (comparando en centavos).
 */
export function validateZeroSum(players: SessionPlayer[]): boolean {
  return isZeroAmount(getTotalBalance(players));
}

/**
 * Recalcula los saldos desde cero a partir de las transacciones.
 * Es la única fuente de verdad: los saldos guardados siempre salen de acá.
 * Las transacciones de jugadores que ya no están en la lista se ignoran
 * para ese jugador (solo se puede sacar a alguien con saldo $0).
 */
export function computeBalances(
  players: SessionPlayer[],
  transactions: Transaction[]
): SessionPlayer[] {
  const cents = new Map<string, number>(players.map((p) => [p.playerId, 0]));
  for (const tx of transactions) {
    const amount = toCents(tx.amount);
    if (cents.has(tx.fromPlayerId)) cents.set(tx.fromPlayerId, cents.get(tx.fromPlayerId)! - amount);
    if (cents.has(tx.toPlayerId)) cents.set(tx.toPlayerId, cents.get(tx.toPlayerId)! + amount);
  }
  return players.map((p) => ({ ...p, balance: cents.get(p.playerId)! / 100 }));
}

/**
 * Compute the game value from denominations and multiplier.
 * Default: (50*5 + 25*5 + 10*5 + 5*5 + 1*5) * 10 = 455 * 10 = 4550
 */
export function computeGameValue(
  denominations: { value: number; count: number }[],
  multiplier: number
): number {
  const base = denominations.reduce((sum, d) => sum + d.value * d.count, 0);
  return base * multiplier;
}

export interface Settlement {
  from: string;
  to: string;
  amount: number;
}

/**
 * Redondea un monto HACIA ARRIBA a 1 decimal (10.33 → 10.4, 10.67 → 10.7).
 * Nunca baja: quien cobra recibe siempre al menos lo que le corresponde.
 * El épsilon evita que errores de coma flotante (10.7 * 10 = 107.0000001)
 * suban un monto que ya estaba redondeado.
 */
export function roundUpToTenth(amount: number): number {
  return Math.ceil(amount * 10 - 1e-6) / 10;
}

/**
 * Compute the payments needed to settle net results: el que más debe le paga
 * al que más cobra, hasta que todos los saldos quedan en (casi) cero.
 * Ordenar de mayor a menor tiende a generar menos pagos y más grandes.
 * Each amount is rounded UP to one decimal (see `roundUpToTenth`), so the
 * same numbers are shown on screen and exported to Tricount.
 */
export function computeSettlements(nets: { id: string; net: number }[]): Settlement[] {
  const byBalanceDesc = (a: { bal: number }, b: { bal: number }) => b.bal - a.bal;
  const d = nets.filter((t) => t.net < 0).map((t) => ({ id: t.id, bal: -t.net })).sort(byBalanceDesc);
  const c = nets.filter((t) => t.net > 0).map((t) => ({ id: t.id, bal: t.net })).sort(byBalanceDesc);
  const result: Settlement[] = [];
  let i = 0, j = 0;
  while (i < d.length && j < c.length) {
    const amount = Math.min(d[i].bal, c[j].bal);
    result.push({ from: d[i].id, to: c[j].id, amount: roundUpToTenth(amount) });
    d[i].bal -= amount;
    c[j].bal -= amount;
    if (d[i].bal < 0.01) i++;
    if (c[j].bal < 0.01) j++;
  }
  return result;
}
