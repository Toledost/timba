import { ArchivedSession } from '../types';

export interface PlayerSessionResult {
  sessionId: string;
  startedAt: number;
  netResult: number;
}

export interface PlayerStats {
  /** Partidas del jugador, de la más nueva a la más vieja. */
  results: PlayerSessionResult[];
  totalNet: number;
  best: PlayerSessionResult | null;
  worst: PlayerSessionResult | null;
  wins: number;
  losses: number;
  totalWon: number;
  totalLost: number;
  /** Racha actual (desde la última partida) de resultados del mismo signo. */
  streak: number;
  streakType: 'win' | 'loss' | null;
  /** Resultado acumulado después de cada partida, de la más vieja a la más nueva. */
  cumulative: (PlayerSessionResult & { total: number })[];
}

export function computePlayerStats(sessions: ArchivedSession[], playerId: string): PlayerStats {
  const results: PlayerSessionResult[] = sessions
    .flatMap((s) => {
      const pr = s.playerResults.find((r) => r.playerId === playerId);
      return pr ? [{ sessionId: s.id, startedAt: s.startedAt, netResult: pr.netResult }] : [];
    })
    .sort((a, b) => b.startedAt - a.startedAt);

  const pick = (better: (a: number, b: number) => boolean) =>
    results.length > 0 ? results.reduce((a, b) => (better(a.netResult, b.netResult) ? a : b)) : null;

  let streak = 0;
  let streakType: PlayerStats['streakType'] = null;
  for (const r of results) {
    const type = r.netResult > 0 ? 'win' : r.netResult < 0 ? 'loss' : null;
    if (!type) break; // un empate corta la racha
    if (streak === 0) { streak = 1; streakType = type; }
    else if (type === streakType) streak++;
    else break;
  }

  // Suma en centavos para no acumular errores de coma flotante.
  let cents = 0;
  const cumulative = [...results].reverse().map((r) => {
    cents += Math.round(r.netResult * 100);
    return { ...r, total: cents / 100 };
  });

  return {
    results,
    totalNet: cumulative.length > 0 ? cumulative[cumulative.length - 1].total : 0,
    best: pick((a, b) => a > b),
    worst: pick((a, b) => a < b),
    wins: results.filter((r) => r.netResult > 0).length,
    losses: results.filter((r) => r.netResult < 0).length,
    totalWon: results.reduce((s, r) => s + Math.max(0, r.netResult), 0),
    totalLost: results.reduce((s, r) => s + Math.max(0, -r.netResult), 0),
    streak,
    streakType,
    cumulative,
  };
}
