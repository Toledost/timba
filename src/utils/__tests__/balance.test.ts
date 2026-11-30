import {
  computeBalances,
  computeSettlements,
  roundUpToTenth,
  Settlement,
  validateZeroSum,
} from '../balance';
import { Transaction } from '../../types';

const tx = (fromPlayerId: string, toPlayerId: string, amount: number): Transaction => ({
  id: `${fromPlayerId}-${toPlayerId}-${amount}`,
  timestamp: 0,
  fromPlayerId,
  toPlayerId,
  amount,
});
const players = (...ids: string[]) => ids.map((playerId) => ({ playerId, balance: 0 }));

describe('computeBalances', () => {
  it('recalcula desde cero sin drift de coma flotante', () => {
    const result = computeBalances(players('a', 'b'), [tx('a', 'b', 0.1), tx('a', 'b', 0.2), tx('b', 'a', 0.3)]);
    expect(result).toEqual([
      { playerId: 'a', balance: 0 },
      { playerId: 'b', balance: 0 },
    ]);
  });

  it('ignora saldos previos y jugadores que no están', () => {
    const result = computeBalances([{ playerId: 'a', balance: 999 }], [tx('a', 'x', 5)]);
    expect(result).toEqual([{ playerId: 'a', balance: -5 }]);
  });

  it('muchas transacciones con centavos siguen sumando cero', () => {
    const txs = Array.from({ length: 500 }, (_, i) => tx(i % 2 ? 'a' : 'b', i % 3 ? 'c' : 'a', 0.07 * (i + 1)));
    expect(validateZeroSum(computeBalances(players('a', 'b', 'c'), txs))).toBe(true);
  });
});

const nets = (o: Record<string, number>) => Object.entries(o).map(([id, net]) => ({ id, net }));

/** Total que paga (negativo) o cobra (positivo) cada jugador según los pagos. */
const settledBalances = (settlements: Settlement[]) => {
  const out: Record<string, number> = {};
  for (const s of settlements) {
    out[s.from] = (out[s.from] ?? 0) - s.amount;
    out[s.to] = (out[s.to] ?? 0) + s.amount;
  }
  return out;
};

describe('roundUpToTenth', () => {
  it('redondea hacia arriba a 1 decimal', () => {
    expect(roundUpToTenth(10.67)).toBe(10.7);
    expect(roundUpToTenth(10.33)).toBe(10.4);
    expect(roundUpToTenth(10.01)).toBe(10.1);
  });

  it('no toca montos que ya tienen 1 decimal o son enteros', () => {
    expect(roundUpToTenth(10.7)).toBe(10.7);
    expect(roundUpToTenth(4550)).toBe(4550);
    expect(roundUpToTenth(0.1)).toBe(0.1);
    expect(roundUpToTenth(1.2)).toBe(1.2);
  });

  it('nunca devuelve menos que el monto original', () => {
    for (let cents = 1; cents <= 10000; cents++) {
      const amount = cents / 100;
      expect(roundUpToTenth(amount)).toBeGreaterThanOrEqual(amount - 1e-9);
      expect(roundUpToTenth(amount) - amount).toBeLessThan(0.1);
    }
  });
});

describe('computeSettlements', () => {
  it('sin deudas no genera pagos', () => {
    expect(computeSettlements(nets({ a: 0, b: 0 }))).toEqual([]);
    expect(computeSettlements([])).toEqual([]);
  });

  it('un perdedor le paga a un ganador', () => {
    expect(computeSettlements(nets({ a: -4550, b: 4550 }))).toEqual([
      { from: 'a', to: 'b', amount: 4550 },
    ]);
  });

  it('caso real: dos perdedores le pagan al mismo ganador', () => {
    const result = computeSettlements(nets({ sandia: -4550, santiago: -4400, chula: 8950 }));
    expect(result).toEqual([
      { from: 'sandia', to: 'chula', amount: 4550 },
      { from: 'santiago', to: 'chula', amount: 4400 },
    ]);
  });

  it('un perdedor le paga a varios ganadores', () => {
    const result = computeSettlements(nets({ a: -300, b: 100, c: 200 }));
    expect(settledBalances(result)).toEqual({ a: -300, b: 100, c: 200 });
  });

  it('cada pago es positivo y entre jugadores distintos', () => {
    const result = computeSettlements(nets({ a: -1234.5, b: -200, c: 800, d: 634.5 }));
    for (const s of result) {
      expect(s.amount).toBeGreaterThan(0);
      expect(s.from).not.toBe(s.to);
    }
  });

  it('cubre todas las deudas (con montos enteros, exacto)', () => {
    const input = { a: -1000, b: -2500, c: 1500, d: 1200, e: 800 };
    const result = computeSettlements(nets(input));
    expect(settledBalances(result)).toEqual(input);
  });

  it('con centavos: redondea hacia arriba y nadie cobra menos de lo que le corresponde', () => {
    // 32 / 3 = 10.666...  → los pagos deberían ser 10.7
    const input = { a: -32, b: 10.67, c: 10.67, d: 10.66 };
    const result = computeSettlements(nets(input));
    for (const s of result) {
      expect(Math.round(s.amount * 10)).toBeCloseTo(s.amount * 10, 9); // 1 decimal
    }
    const got = settledBalances(result);
    for (const id of ['b', 'c', 'd']) {
      expect(got[id]).toBeGreaterThanOrEqual(input[id as 'b' | 'c' | 'd']);
    }
  });

  it('ejemplo del pedido: 10.67 y 10.33 → 10.7 y 10.4', () => {
    const result = computeSettlements(nets({ a: -21, b: 10.67, c: 10.33 }));
    expect(result).toEqual([
      { from: 'a', to: 'b', amount: 10.7 },
      { from: 'a', to: 'c', amount: 10.4 },
    ]);
  });

  it('el que más debe le paga primero al que más cobra', () => {
    const result = computeSettlements(nets({ chico: -100, grande: -900, c1: 200, c2: 800 }));
    expect(result[0]).toEqual({ from: 'grande', to: 'c2', amount: 800 });
    expect(settledBalances(result)).toEqual({ chico: -100, grande: -900, c1: 200, c2: 800 });
    expect(result).toHaveLength(3);
  });

  it('el redondeo agrega como mucho 0.1 por pago', () => {
    const input = { a: -33.33, b: -66.67, c: 50.01, d: 49.99 };
    const result = computeSettlements(nets(input));
    const got = settledBalances(result);
    for (const [id, net] of Object.entries(input)) {
      const extra = Math.abs(got[id]) - Math.abs(net);
      const payments = result.filter((s) => s.from === id || s.to === id).length;
      expect(extra).toBeGreaterThanOrEqual(-1e-9);
      expect(extra).toBeLessThan(0.1 * payments + 1e-9);
    }
  });
});
