import { computePlayerStats } from '../playerStats';
import { ArchivedSession } from '../../types';

const game = (id: string, startedAt: number, results: Record<string, number>): ArchivedSession => ({
  id,
  startedAt,
  endedAt: startedAt + 1,
  playerResults: Object.entries(results).map(([playerId, netResult]) => ({ playerId, playerName: playerId, netResult })),
  transactionCount: 0,
  gameValue: 4550,
});

describe('computePlayerStats', () => {
  const sessions = [
    game('g2', 200, { a: -50.1, b: 50.1 }),
    game('g1', 100, { a: 100.2, b: -100.2 }),
    game('g3', 300, { a: -20.1, b: 20.1 }),
    game('g4', 400, { b: 0 }),
  ];

  it('acumulado cronológico sin drift de coma flotante', () => {
    const stats = computePlayerStats(sessions, 'a');
    expect(stats.cumulative.map((c) => c.total)).toEqual([100.2, 50.1, 30]);
    expect(stats.totalNet).toBe(30);
  });

  it('resultados de la más nueva a la más vieja, mejor/peor y racha', () => {
    const stats = computePlayerStats(sessions, 'a');
    expect(stats.results.map((r) => r.sessionId)).toEqual(['g3', 'g2', 'g1']);
    expect(stats.best!.sessionId).toBe('g1');
    expect(stats.worst!.sessionId).toBe('g2');
    expect(stats.wins).toBe(1);
    expect(stats.losses).toBe(2);
    expect(stats.streak).toBe(2);
    expect(stats.streakType).toBe('loss');
  });

  it('un empate corta la racha', () => {
    const stats = computePlayerStats(sessions, 'b');
    expect(stats.streak).toBe(0);
    expect(stats.streakType).toBeNull();
  });

  it('jugador sin partidas', () => {
    const stats = computePlayerStats(sessions, 'zz');
    expect(stats.results).toEqual([]);
    expect(stats.totalNet).toBe(0);
    expect(stats.best).toBeNull();
  });
});
