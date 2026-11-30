jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useHistoryStore } from '../historyStore';
import { ArchivedSession, BANCA_ID, Player, Session } from '../../types';

const store = () => useHistoryStore.getState();
const stored = async (): Promise<ArchivedSession[]> =>
  JSON.parse((await AsyncStorage.getItem('@timba:history')) ?? '[]');

const playerMap: Record<string, Player> = {
  a: { id: 'a', name: 'Ana', createdAt: 0 },
  b: { id: 'b', name: 'Beto', createdAt: 0 },
};

const session: Session = {
  id: 's1',
  startedAt: 1000,
  isActive: false,
  players: [
    { playerId: BANCA_ID, balance: 0 },
    { playerId: 'a', balance: 0 },
    { playerId: 'b', balance: 0 },
  ],
  transactions: [
    { id: 't1', timestamp: 1100, fromPlayerId: 'a', toPlayerId: BANCA_ID, amount: 100, note: 'Compra a banca' },
    { id: 't2', timestamp: 1200, fromPlayerId: 'a', toPlayerId: 'b', amount: 30 },
  ],
};

beforeEach(async () => {
  await AsyncStorage.clear();
  useHistoryStore.setState({ archivedSessions: [], isLoaded: false });
});

describe('historyStore', () => {
  it('archiva resultados, estadísticas y los movimientos', async () => {
    await store().archiveSession(session, playerMap, 4550, { a: -30, b: 30 });
    const [archived] = await stored();
    expect(archived.playerResults).toEqual([
      { playerId: 'a', playerName: 'Ana', netResult: -30 },
      { playerId: 'b', playerName: 'Beto', netResult: 30 },
    ]);
    expect(archived.transactions).toEqual(session.transactions);
    expect(archived.transactionCount).toBe(2);
    expect(archived.biggestWinner).toEqual({ name: 'Beto', amount: 30 });
    expect(archived.biggestLoser).toEqual({ name: 'Ana', amount: -30 });
    expect(archived.totalInPlay).toBe(4550 * 2);
  });

  it('un doble toque no archiva la misma partida dos veces', async () => {
    await Promise.all([
      store().archiveSession(session, playerMap, 4550, { a: -30, b: 30 }),
      store().archiveSession(session, playerMap, 4550, { a: -30, b: 30 }),
    ]);
    expect(store().archivedSessions).toHaveLength(1);
    expect(await stored()).toHaveLength(1);
  });

  it('migra partidas v1 completando estadísticas y elimina duplicados', async () => {
    const v1 = {
      id: 'old',
      startedAt: 0,
      endedAt: 3_600_000,
      playerResults: [
        { playerId: 'a', playerName: 'Ana', netResult: 500 },
        { playerId: 'b', playerName: 'Beto', netResult: -500 },
      ],
      transactionCount: 4,
      gameValue: 4550,
    };
    await AsyncStorage.setItem('@timba:history', JSON.stringify([v1, v1]));

    await store().loadHistory();

    expect(store().archivedSessions).toHaveLength(1);
    const [migrated] = store().archivedSessions;
    expect(migrated.durationMs).toBe(3_600_000);
    expect(migrated.totalInPlay).toBe(4550);
    expect(migrated.biggestWinner).toEqual({ name: 'Ana', amount: 500 });
    expect(migrated.biggestLoser).toEqual({ name: 'Beto', amount: -500 });
    expect(await AsyncStorage.getItem('@timba:history:version')).toBe('2');
    expect(await stored()).toHaveLength(1);
  });

  it('loadHistory sin datos deja la lista vacía (necesario para restaurar backups)', async () => {
    useHistoryStore.setState({ archivedSessions: [{ ...(session as any), endedAt: 0 }] });
    await store().loadHistory();
    expect(store().archivedSessions).toEqual([]);
  });

  it('deleteSession borra de memoria y de disco', async () => {
    await store().archiveSession(session, playerMap, 4550, { a: -30, b: 30 });
    await store().deleteSession('s1');
    expect(store().archivedSessions).toEqual([]);
    expect(await stored()).toEqual([]);
  });
});
