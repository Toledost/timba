import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ArchivedSession, Session, Player, BANCA_ID } from '../types';
import { createPersister } from './persist';

const HISTORY_KEY = '@timba:history';
const HISTORY_VERSION_KEY = '@timba:history:version';
const CURRENT_VERSION = 2;

type PlayerResult = ArchivedSession['playerResults'][number];

function extremes(results: PlayerResult[]): Pick<ArchivedSession, 'biggestWinner' | 'biggestLoser'> {
  if (results.length === 0) return {};
  const winner = results.reduce((a, b) => (a.netResult > b.netResult ? a : b));
  const loser = results.reduce((a, b) => (a.netResult < b.netResult ? a : b));
  return {
    biggestWinner: winner.netResult > 0 ? { name: winner.playerName, amount: winner.netResult } : undefined,
    biggestLoser: loser.netResult < 0 ? { name: loser.playerName, amount: loser.netResult } : undefined,
  };
}

/** v1 → v2: completa las estadísticas que las partidas viejas no tenían. */
export function migrateArchivedSession(raw: ArchivedSession): ArchivedSession {
  const stats = extremes(raw.playerResults);
  return {
    ...raw,
    durationMs: raw.durationMs ?? raw.endedAt - raw.startedAt,
    totalInPlay: raw.totalInPlay ?? raw.gameValue,
    biggestWinner: raw.biggestWinner ?? stats.biggestWinner,
    biggestLoser: raw.biggestLoser ?? stats.biggestLoser,
  };
}

function dedupeById(sessions: ArchivedSession[]): ArchivedSession[] {
  const seen = new Set<string>();
  return sessions.filter((s) => {
    if (seen.has(s.id)) return false;
    seen.add(s.id);
    return true;
  });
}

interface HistoryState {
  archivedSessions: ArchivedSession[];
  isLoaded: boolean;
  loadHistory: () => Promise<void>;
  archiveSession: (
    session: Session,
    playerMap: Record<string, Player>,
    gameValue: number,
    netResults: Record<string, number>
  ) => Promise<void>;
  deleteSession: (id: string) => Promise<void>;
  clearHistory: () => Promise<void>;
}

const persist = createPersister(HISTORY_KEY);

export const useHistoryStore = create<HistoryState>((set, get) => {
  /** Igual que en sessionStore: `set` síncrono antes de guardar. */
  const commit = (archivedSessions: ArchivedSession[]): Promise<void> => {
    set({ archivedSessions });
    return persist(archivedSessions);
  };

  return {
    archivedSessions: [],
    isLoaded: false,

    loadHistory: async () => {
      try {
        const [[, raw], [, versionRaw]] = await AsyncStorage.multiGet([HISTORY_KEY, HISTORY_VERSION_KEY]);
        const storedVersion = versionRaw ? parseInt(versionRaw, 10) : 1;
        if (!raw) {
          await AsyncStorage.setItem(HISTORY_VERSION_KEY, String(CURRENT_VERSION));
          set({ archivedSessions: [], isLoaded: true });
          return;
        }
        const parsed: ArchivedSession[] = JSON.parse(raw);
        const needsMigration = storedVersion < CURRENT_VERSION;
        const archivedSessions = dedupeById(needsMigration ? parsed.map(migrateArchivedSession) : parsed);
        set({ archivedSessions, isLoaded: true });
        if (needsMigration || archivedSessions.length !== parsed.length) {
          await persist(archivedSessions);
          await AsyncStorage.setItem(HISTORY_VERSION_KEY, String(CURRENT_VERSION));
        }
      } catch {
        set({ isLoaded: true });
      }
    },

    archiveSession: async (session, playerMap, gameValue, netResults) => {
      // Chequeo y `set` sin await en el medio: un doble toque no archiva dos veces.
      const { archivedSessions } = get();
      if (archivedSessions.some((s) => s.id === session.id)) return;

      const endedAt = Date.now();
      const playerResults: PlayerResult[] = session.players
        .filter((sp) => sp.playerId !== BANCA_ID)
        .map((sp) => ({
          playerId: sp.playerId,
          playerName: playerMap[sp.playerId]?.name ?? sp.playerId,
          netResult: netResults[sp.playerId] ?? 0,
        }));

      const archived: ArchivedSession = {
        id: session.id,
        startedAt: session.startedAt,
        endedAt,
        playerResults,
        transactionCount: session.transactions.length,
        transactions: session.transactions,
        gameValue,
        durationMs: endedAt - session.startedAt,
        totalInPlay: gameValue * playerResults.length,
        ...extremes(playerResults),
      };

      await commit([archived, ...archivedSessions]);
    },

    deleteSession: (id: string) => commit(get().archivedSessions.filter((s) => s.id !== id)),

    clearHistory: async () => {
      set({ archivedSessions: [] });
      await persist(null);
    },
  };
});
