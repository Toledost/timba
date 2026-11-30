import { buildTricountCsv } from '../tricountCsv';
import { computeSettlements } from '../balance';

const names: Record<string, string> = { s1: 'sandia', s2: 'santiago', c: 'chula' };
const getName = (id: string) => names[id] ?? id;
const date = new Date(2026, 10, 30); // 30/11/2026, hora local

describe('buildTricountCsv', () => {
  it('genera el formato de exportación de Splitwise', () => {
    const csv = buildTricountCsv(
      [
        { from: 's1', to: 'c', amount: 4550 },
        { from: 's2', to: 'c', amount: 4400 },
      ],
      ['s1', 's2', 'c'],
      getName,
      date,
    );
    expect(csv).toBe(
      [
        'Date,Description,Category,Cost,Currency,sandia,santiago,chula',
        '',
        '2026-11-30,Timba - sandia le paga a chula,General,4550.00,ARS,-4550.00,0.00,4550.00',
        '2026-11-30,Timba - santiago le paga a chula,General,4400.00,ARS,0.00,-4400.00,4400.00',
        '',
        '2026-11-30,Total balance, , ,ARS,-4550.00,-4400.00,8950.00',
        '',
      ].join('\n'),
    );
  });

  it('cada fila suma cero', () => {
    const csv = buildTricountCsv(
      computeSettlements([
        { id: 's1', net: -21 },
        { id: 's2', net: 10.67 },
        { id: 'c', net: 10.33 },
      ]),
      ['s1', 's2', 'c'],
      getName,
      date,
    );
    const rows = csv.split('\n').filter((l) => l && !l.startsWith('Date'));
    for (const row of rows) {
      const perPlayer = row.split(',').slice(5).map(Number);
      expect(perPlayer.reduce((a, b) => a + b, 0)).toBeCloseTo(0, 9);
    }
  });

  it('usa los mismos montos redondeados que se ven en pantalla', () => {
    const settlements = computeSettlements([
      { id: 's1', net: -21 },
      { id: 's2', net: 10.67 },
      { id: 'c', net: 10.33 },
    ]);
    const csv = buildTricountCsv(settlements, ['s1', 's2', 'c'], getName, date);
    expect(csv).toContain('Timba - sandia le paga a santiago,General,10.70,ARS,-10.70,10.70,0.00');
    expect(csv).toContain('Timba - sandia le paga a chula,General,10.40,ARS,-10.40,0.00,10.40');
    expect(csv).toContain('Total balance, , ,ARS,-21.10,10.70,10.40');
  });

  it('escapa nombres con comas o comillas', () => {
    const csv = buildTricountCsv(
      [{ from: 'a', to: 'b', amount: 10 }],
      ['a', 'b'],
      (id) => (id === 'a' ? 'Perez, Juan' : 'El "Tano"'),
      date,
    );
    const [header, , row] = csv.split('\n');
    expect(header).toBe('Date,Description,Category,Cost,Currency,"Perez, Juan","El ""Tano"""');
    expect(row).toBe('2026-11-30,"Timba - Perez, Juan le paga a El ""Tano""",General,10.00,ARS,-10.00,10.00');
  });

  it('jugadores sin pagos quedan en 0', () => {
    const csv = buildTricountCsv([{ from: 'a', to: 'b', amount: 5 }], ['a', 'b', 'x'], (id) => id, date);
    expect(csv).toContain('Total balance, , ,ARS,-5.00,5.00,0.00');
  });
});
