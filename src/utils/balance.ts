import { SessionPlayer, Transaction } from '../types';

/**
 * Compute the total sum of all player balances.
 * In a valid zero-sum session this should always be 0.
 */
export function getTotalBalance(players: SessionPlayer[]): number {
  return players.reduce((sum, p) => sum + p.balance, 0);
}

/**
 * Returns true if all balances sum to zero (within a small floating-point tolerance).
 */
export function validateZeroSum(players: SessionPlayer[]): boolean {
  const total = getTotalBalance(players);
  return Math.abs(total) < 0.001;
}

/**
 * Returns the imbalance amount (non-zero means something is wrong).
 */
export function getImbalance(players: SessionPlayer[]): number {
  return getTotalBalance(players);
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

/**
 * Apply a transaction to a players array (immutable).
 */
export function applyTransaction(
  players: SessionPlayer[],
  tx: Transaction
): SessionPlayer[] {
  return players.map((p) => {
    if (p.playerId === tx.fromPlayerId) {
      return { ...p, balance: p.balance - tx.amount };
    }
    if (p.playerId === tx.toPlayerId) {
      return { ...p, balance: p.balance + tx.amount };
    }
    return p;
  });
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
 * Compute the payments needed to settle net results: each debtor pays
 * creditors in order until every balance is (almost) zero.
 * Each amount is rounded UP to one decimal (see `roundUpToTenth`), so the
 * same numbers are shown on screen and exported to Tricount.
 */
export function computeSettlements(nets: { id: string; net: number }[]): Settlement[] {
  const d = nets.filter((t) => t.net < 0).map((t) => ({ id: t.id, bal: -t.net }));
  const c = nets.filter((t) => t.net > 0).map((t) => ({ id: t.id, bal: t.net }));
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

/**
 * Reverse a transaction (undo).
 */
export function reverseTransaction(
  players: SessionPlayer[],
  tx: Transaction
): SessionPlayer[] {
  return players.map((p) => {
    if (p.playerId === tx.fromPlayerId) {
      return { ...p, balance: p.balance + tx.amount };
    }
    if (p.playerId === tx.toPlayerId) {
      return { ...p, balance: p.balance - tx.amount };
    }
    return p;
  });
}
