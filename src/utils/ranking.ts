import { ArchivedSession } from '../types';

export interface RankingRow {
  playerId: string;
  name: string;
  games: number;
  wins: number;
  total: number;
  average: number;
}

/**
 * Tabla general a partir de las partidas archivadas, ordenada por resultado
 * total (desempate: promedio por partida). Incluye jugadores borrados usando
 * el nombre guardado en la partida; `getName` permite usar el nombre/alias
 * actual de los jugadores que siguen existiendo.
 */
export function computeRanking(
  sessions: ArchivedSession[],
  getName?: (playerId: string) => string | undefined,
): RankingRow[] {
  const rows = new Map<string, RankingRow>();
  for (const s of sessions) {
    for (const pr of s.playerResults) {
      const row = rows.get(pr.playerId) ?? {
        playerId: pr.playerId,
        name: getName?.(pr.playerId) ?? pr.playerName,
        games: 0,
        wins: 0,
        total: 0,
        average: 0,
      };
      row.games += 1;
      if (pr.netResult > 0) row.wins += 1;
      row.total += pr.netResult;
      rows.set(pr.playerId, row);
    }
  }
  return [...rows.values()]
    .map((r) => ({ ...r, average: r.games > 0 ? r.total / r.games : 0 }))
    .sort((a, b) => b.total - a.total || b.average - a.average);
}
