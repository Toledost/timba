import {
  formatCurrency,
  formatDateTime,
  formatGames,
  formatNumber,
  parsePositiveAmount,
} from '../currency';

describe('formatCurrency (es-AR)', () => {
  it.each([
    [4550, '$4.550'],
    [-1000, '-$1.000'],
    [0, '$0'],
    [10.5, '$10,5'],
    [1234567.89, '$1.234.567,89'],
    [-0.001, '$0'],
    [999, '$999'],
  ])('%p → %p', (input, expected) => {
    expect(formatCurrency(input)).toBe(expected);
  });
});

describe('formatNumber', () => {
  it('no deja ceros decimales de más', () => {
    expect(formatNumber(10.1)).toBe('10,1');
    expect(formatNumber(10.0)).toBe('10');
  });
});

describe('formatGames', () => {
  it('usa coma decimal y signo', () => {
    expect(formatGames(9100, 4550)).toBe('+2,00j');
    expect(formatGames(-2275, 4550)).toBe('-0,50j');
    expect(formatGames(0, 4550)).toBe('0,00j');
    expect(formatGames(-1, 4550)).toBe('0,00j');
  });
});

describe('formatDateTime', () => {
  it('formato corto en español, 24 h', () => {
    expect(formatDateTime(new Date(2026, 10, 30, 9, 5).getTime())).toBe('30 nov 09:05');
  });
});

describe('parsePositiveAmount', () => {
  it('acepta coma o punto decimal', () => {
    expect(parsePositiveAmount('10,5')).toBe(10.5);
    expect(parsePositiveAmount(' 10.5 ')).toBe(10.5);
  });
  it('rechaza vacíos, cero, negativos y texto', () => {
    expect(parsePositiveAmount('')).toBeNull();
    expect(parsePositiveAmount('0')).toBeNull();
    expect(parsePositiveAmount('-3')).toBeNull();
    expect(parsePositiveAmount('abc')).toBeNull();
  });
});
