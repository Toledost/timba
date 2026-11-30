import { computeRanking } from '../ranking';
import { ArchivedSession } from '../../types';

const session = (id: string, results: [string, string, number][]): ArchivedSession => ({
  id,
  startedAt: 0,
  endedAt: 0,
  playerResults: results.map(([playerId, playerName, netResult]) => ({ playerId, playerName, netResult })),
  transactionCount: 0,
  gameValue: 4550,
} as ArchivedSession);

describe('computeRanking', () => {
  const sessions = [
    session('1', [['a', 'Ana', 1000], ['b', 'Beto', -1000]]),
    session('2', [['a', 'Ana', -200], ['b', 'Beto', 500], ['c', 'Caro', -300]]),
  ];

  it('suma partidas, ganadas, total y promedio, ordenado por total', () => {
    expect(computeRanking(sessions)).toEqual([
      { playerId: 'a', name: 'Ana', games: 2, wins: 1, total: 800, average: 400 },
      { playerId: 'c', name: 'Caro', games: 1, wins: 0, total: -300, average: -300 },
      { playerId: 'b', name: 'Beto', games: 2, wins: 1, total: -500, average: -250 },
    ]);
  });

  it('usa el nombre actual si existe y el guardado si el jugador fue borrado', () => {
    const ranking = computeRanking(sessions, (id) => (id === 'a' ? 'Anita' : undefined));
    expect(ranking.map((r) => r.name)).toEqual(['Anita', 'Caro', 'Beto']);
  });

  it('sin partidas devuelve lista vacía', () => {
    expect(computeRanking([])).toEqual([]);
  });
});
