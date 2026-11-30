jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePlayersStore } from '../playersStore';
import { useSessionStore } from '../sessionStore';

const players = () => usePlayersStore.getState();

beforeEach(async () => {
  await AsyncStorage.clear();
  usePlayersStore.setState({ players: [], isLoaded: false });
  useSessionStore.setState({ session: null });
});

describe('playersStore', () => {
  it('no borra a un jugador que está en la partida (aunque se esté cerrando)', async () => {
    const ana = await players().addPlayer('Ana');
    await useSessionStore.getState().startSession([ana.id]);
    await useSessionStore.getState().markSessionEnding();

    await players().deletePlayer(ana.id);
    expect(players().players.map((p) => p.id)).toEqual([ana.id]);
  });

  it('borra a un jugador que no está en la partida', async () => {
    const ana = await players().addPlayer('Ana');
    const beto = await players().addPlayer('Beto');
    await useSessionStore.getState().startSession([ana.id]);

    await players().deletePlayer(beto.id);
    expect(players().players.map((p) => p.id)).toEqual([ana.id]);
    expect(JSON.parse((await AsyncStorage.getItem('@timba:players'))!)).toHaveLength(1);
  });
});
