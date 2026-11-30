jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSessionStore } from '../sessionStore';
import { BANCA_ID, Session } from '../../types';

const store = () => useSessionStore.getState();
const balanceOf = (id: string) => store().session!.players.find((p) => p.playerId === id)!.balance;
const stored = async (): Promise<Session | null> => {
  const raw = await AsyncStorage.getItem('@timba:session');
  return raw ? JSON.parse(raw) : null;
};

beforeEach(async () => {
  await AsyncStorage.clear();
  useSessionStore.setState({ session: null, isLoaded: false });
  await store().startSession(['a', 'b', 'c']);
});

describe('sessionStore', () => {
  it('acciones disparadas sin esperar no se pisan (doble toque)', async () => {
    await Promise.all([
      store().addTransaction('a', 'b', 100),
      store().addTransaction('a', 'c', 50),
      store().buyFromBanca('b', 30),
      store().returnToBanca('c', 10),
    ]);
    expect(store().session!.transactions).toHaveLength(4);
    expect(balanceOf('a')).toBe(-150);
    expect(balanceOf('b')).toBe(70);
    expect(balanceOf('c')).toBe(60);
    expect(balanceOf(BANCA_ID)).toBe(20);

    // Lo guardado en disco es el último estado, no uno intermedio
    expect((await stored())!.transactions).toHaveLength(4);
  });

  it('deshacer con decimales deja los saldos exactamente en 0', async () => {
    await store().addTransaction('a', 'b', 0.1);
    await store().addTransaction('a', 'b', 0.2);
    await store().addTransaction('b', 'a', 0.3);
    expect(balanceOf('a')).toBe(0);
    expect(balanceOf('b')).toBe(0);

    await store().undoLastTransaction();
    expect(balanceOf('a')).toBe(-0.3);
    expect(balanceOf('b')).toBe(0.3);
    await store().undoLastTransaction();
    await store().undoLastTransaction();
    expect(balanceOf('a')).toBe(0);
    expect(balanceOf('b')).toBe(0);
    expect(store().session!.transactions).toHaveLength(0);
  });

  it('se puede sacar a un jugador que quedó en $0 por decimales', async () => {
    await store().addTransaction('a', 'b', 0.1);
    await store().addTransaction('a', 'b', 0.2);
    await store().addTransaction('b', 'a', 0.3);
    await store().removePlayerFromSession('a');
    expect(store().session!.players.some((p) => p.playerId === 'a')).toBe(false);
  });

  it('no deja sacar a un jugador con saldo', async () => {
    await store().addTransaction('a', 'b', 10);
    await store().removePlayerFromSession('a');
    expect(store().session!.players.some((p) => p.playerId === 'a')).toBe(true);
  });

  it('editar y borrar recalculan los saldos', async () => {
    await store().addTransaction('a', 'b', 100);
    await store().addTransaction('b', 'c', 40);
    const [first, second] = store().session!.transactions;

    await store().editTransaction(first.id, 'c', 'a', 25.5);
    expect(balanceOf('a')).toBe(25.5);
    expect(balanceOf('b')).toBe(-40);
    expect(balanceOf('c')).toBe(14.5);

    await store().removeTransaction(second.id);
    expect(balanceOf('b')).toBe(0);
    expect(balanceOf('c')).toBe(-25.5);
  });

  it('loadSession normaliza saldos con drift guardados por versiones viejas', async () => {
    const s = store().session!;
    await AsyncStorage.setItem(
      '@timba:session',
      JSON.stringify({
        ...s,
        players: s.players.map((p) => (p.playerId === 'a' ? { ...p, balance: 5.551115123125783e-17 } : p)),
      })
    );
    await store().loadSession();
    expect(balanceOf('a')).toBe(0);
  });

  it('startSession con buy-in guarda todo de una vez y congela la config', async () => {
    const config = { multiplier: 2, denominations: [{ value: 10, count: 5 }] };
    const setItem = AsyncStorage.setItem as jest.Mock;
    setItem.mockClear();
    await store().startSession(['x', 'y'], { config, buyIn: 100 });

    expect(setItem).toHaveBeenCalledTimes(1);
    const s = (await stored())!;
    expect(s.config).toEqual(config);
    expect(s.transactions).toHaveLength(2);
    expect(s.transactions.every((t) => t.toPlayerId === BANCA_ID && t.amount === 100)).toBe(true);
    expect(balanceOf('x')).toBe(-100);
    expect(balanceOf(BANCA_ID)).toBe(200);
  });

  it('addPlayerToSession con buy-in suma jugador y compra en un solo guardado', async () => {
    const setItem = AsyncStorage.setItem as jest.Mock;
    setItem.mockClear();
    await store().addPlayerToSession('d', 50);
    expect(setItem).toHaveBeenCalledTimes(1);
    expect(balanceOf('d')).toBe(-50);
    expect((await stored())!.players.some((p) => p.playerId === 'd')).toBe(true);
  });

  it('addPlayerToSession no duplica a un jugador que ya está', async () => {
    await store().addPlayerToSession('a', 50);
    expect(store().session!.players.filter((p) => p.playerId === 'a')).toHaveLength(1);
    expect(store().session!.transactions).toHaveLength(0);
  });

  it('endSession borra la sesión de memoria y de disco', async () => {
    await store().addTransaction('a', 'b', 10);
    await store().endSession();
    expect(store().session).toBeNull();
    expect(await stored()).toBeNull();
  });
});
