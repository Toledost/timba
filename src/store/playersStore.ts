import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Player } from '../types';
import { createPersister } from './persist';
import { useSessionStore } from './sessionStore';

const PLAYERS_KEY = '@timba:players';

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/** True si el jugador está en la partida actual (activa o pendiente de cerrar). */
export function isInCurrentSession(playerId: string): boolean {
  const { session } = useSessionStore.getState();
  return !!session?.players.some((sp) => sp.playerId === playerId);
}

interface PlayersState {
  players: Player[];
  isLoaded: boolean;
  loadPlayers: () => Promise<void>;
  addPlayer: (name: string, alias?: string) => Promise<Player>;
  updatePlayer: (id: string, name: string, alias?: string) => Promise<void>;
  /** No borra a un jugador que está en la partida actual (su saldo quedaría invisible). */
  deletePlayer: (id: string) => Promise<void>;
  getPlayer: (id: string) => Player | undefined;
}

const persist = createPersister(PLAYERS_KEY);

export const usePlayersStore = create<PlayersState>((set, get) => {
  const commit = (players: Player[]): Promise<void> => {
    set({ players });
    return persist(players);
  };

  return {
    players: [],
    isLoaded: false,

    loadPlayers: async () => {
      try {
        const raw = await AsyncStorage.getItem(PLAYERS_KEY);
        set({ players: raw ? JSON.parse(raw) : [], isLoaded: true });
      } catch {
        set({ isLoaded: true });
      }
    },

    addPlayer: async (name: string, alias?: string) => {
      const newPlayer: Player = {
        id: generateId(),
        name: name.trim(),
        alias: alias?.trim() || undefined,
        createdAt: Date.now(),
      };
      await commit([...get().players, newPlayer]);
      return newPlayer;
    },

    updatePlayer: (id: string, name: string, alias?: string) =>
      commit(
        get().players.map((p) =>
          p.id === id ? { ...p, name: name.trim(), alias: alias?.trim() || undefined } : p
        )
      ),

    deletePlayer: async (id: string) => {
      if (isInCurrentSession(id)) return;
      await commit(get().players.filter((p) => p.id !== id));
    },

    getPlayer: (id: string) => get().players.find((p) => p.id === id),
  };
});
