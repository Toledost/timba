import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Session, Transaction, GameConfig, BANCA_ID } from '../types';
import { computeBalances, isZeroAmount, roundToCents } from '../utils/balance';
import { createPersister } from './persist';

const SESSION_KEY = '@timba:session';
const BUY_NOTE = 'Compra a banca';
const RETURN_NOTE = 'Devuelve a banca';

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

interface StartSessionOptions {
  /** Config a congelar en la sesión (ver `Session.config`). */
  config?: GameConfig;
  /** Si es > 0, cada jugador arranca comprando este monto a la banca. */
  buyIn?: number;
}

interface SessionState {
  session: Session | null;
  isLoaded: boolean;
  loadSession: () => Promise<void>;
  startSession: (playerIds: string[], options?: StartSessionOptions) => Promise<void>;
  markSessionEnding: () => Promise<void>;
  endSession: () => Promise<void>;
  addTransaction: (
    fromPlayerId: string,
    toPlayerId: string,
    amount: number,
    note?: string
  ) => Promise<void>;
  undoLastTransaction: () => Promise<void>;
  removeTransaction: (txId: string) => Promise<void>;
  editTransaction: (txId: string, fromPlayerId: string, toPlayerId: string, amount: number, note?: string) => Promise<void>;
  buyFromBanca: (playerId: string, amount: number) => Promise<void>;
  returnToBanca: (playerId: string, amount: number) => Promise<void>;
  /** Suma al jugador y, si `buyIn` > 0, registra su compra a banca en el mismo guardado. */
  addPlayerToSession: (playerId: string, buyIn?: number) => Promise<void>;
  removePlayerFromSession: (playerId: string) => Promise<void>;
}

const persist = createPersister(SESSION_KEY);

/** Devuelve la sesión con esas transacciones y los saldos recalculados desde cero. */
function withTransactions(session: Session, transactions: Transaction[]): Session {
  return { ...session, transactions, players: computeBalances(session.players, transactions) };
}

function newTransaction(fromPlayerId: string, toPlayerId: string, amount: number, note?: string): Transaction {
  return {
    id: generateId(),
    timestamp: Date.now(),
    fromPlayerId,
    toPlayerId,
    amount: roundToCents(amount),
    note,
  };
}

const buyInTransaction = (playerId: string, amount: number) =>
  newTransaction(playerId, BANCA_ID, amount, BUY_NOTE);

export const useSessionStore = create<SessionState>((set, get) => {
  /**
   * Actualiza el estado en memoria de forma SÍNCRONA y después guarda.
   * Como `set` ocurre antes de cualquier await, la siguiente acción que
   * haga `get()` ya ve este cambio y no lo pisa.
   */
  const commit = (session: Session | null): Promise<void> => {
    set({ session });
    return persist(session);
  };

  const appendTransactions = (...txs: Transaction[]): Promise<void> => {
    const { session } = get();
    if (!session) return Promise.resolve();
    return commit(withTransactions(session, [...session.transactions, ...txs]));
  };

  return {
    session: null,
    isLoaded: false,

    loadSession: async () => {
      try {
        const raw = await AsyncStorage.getItem(SESSION_KEY);
        if (raw) {
          const stored: Session = JSON.parse(raw);
          // Normaliza saldos guardados por versiones anteriores (podían tener drift de coma flotante)
          set({ session: withTransactions(stored, stored.transactions), isLoaded: true });
        } else {
          set({ session: null, isLoaded: true });
        }
      } catch {
        set({ isLoaded: true });
      }
    },

    // Todo en un solo commit: si la app se cierra no quedan buy-ins a medias.
    startSession: (playerIds, { config, buyIn } = {}) => {
      const session: Session = {
        id: generateId(),
        startedAt: Date.now(),
        players: [
          { playerId: BANCA_ID, balance: 0 },
          ...playerIds.map((playerId) => ({ playerId, balance: 0 })),
        ],
        transactions: [],
        isActive: true,
        config,
      };
      const buyIns = buyIn && buyIn > 0 ? playerIds.map((id) => buyInTransaction(id, buyIn)) : [];
      return commit(withTransactions(session, buyIns));
    },

    markSessionEnding: async () => {
      const { session } = get();
      if (!session) return;
      await commit({ ...session, isActive: false });
    },

    endSession: () => commit(null),

    addTransaction: (fromPlayerId, toPlayerId, amount, note) =>
      appendTransactions(newTransaction(fromPlayerId, toPlayerId, amount, note)),

    editTransaction: async (txId, fromPlayerId, toPlayerId, amount, note) => {
      const { session } = get();
      if (!session) return;
      const updated = session.transactions.map((tx) =>
        tx.id === txId ? { ...tx, fromPlayerId, toPlayerId, amount: roundToCents(amount), note } : tx
      );
      await commit(withTransactions(session, updated));
    },

    removeTransaction: async (txId: string) => {
      const { session } = get();
      if (!session) return;
      await commit(withTransactions(session, session.transactions.filter((tx) => tx.id !== txId)));
    },

    undoLastTransaction: async () => {
      const { session } = get();
      if (!session || session.transactions.length === 0) return;
      await commit(withTransactions(session, session.transactions.slice(0, -1)));
    },

    // Comprar a banca = jugador se endeuda (balance baja), banca recibe (balance sube)
    buyFromBanca: (playerId: string, amount: number) =>
      appendTransactions(buyInTransaction(playerId, amount)),

    // Devolver a banca = jugador cobra (balance sube), banca paga (balance baja)
    returnToBanca: (playerId: string, amount: number) =>
      appendTransactions(newTransaction(BANCA_ID, playerId, amount, RETURN_NOTE)),

    addPlayerToSession: async (playerId: string, buyIn?: number) => {
      const { session } = get();
      if (!session) return;
      if (session.players.some((p) => p.playerId === playerId)) return;
      const withPlayer = { ...session, players: [...session.players, { playerId, balance: 0 }] };
      const txs = buyIn && buyIn > 0
        ? [...session.transactions, buyInTransaction(playerId, buyIn)]
        : session.transactions;
      await commit(withTransactions(withPlayer, txs));
    },

    removePlayerFromSession: async (playerId: string) => {
      const { session } = get();
      if (!session) return;

      // Solo se puede sacar a alguien con saldo $0 (comparado en centavos)
      const player = session.players.find((p) => p.playerId === playerId);
      if (!player || !isZeroAmount(player.balance)) return;

      await commit({ ...session, players: session.players.filter((p) => p.playerId !== playerId) });
    },
  };
});
