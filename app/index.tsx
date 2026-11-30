import React, { useState, useMemo, useEffect, useLayoutEffect, useCallback } from 'react';
import { useRouter, useNavigation } from 'expo-router';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSessionStore, usePlayersStore, useConfigStore } from '../src/store';
import { useSessionGame } from '../src/hooks/useSessionGame';
import { PlayerCard } from '../src/components/PlayerCard';
import { TransactionModal } from '../src/components/TransactionModal';
import { ConfirmDialog } from '../src/components/ConfirmDialog';
import { Button } from '../src/components/ui/Button';
import { BottomSheet } from '../src/components/ui/BottomSheet';
import { AmountPicker } from '../src/components/ui/AmountPicker';
import { Avatar } from '../src/components/ui/Avatar';
import { ChipLogo } from '../src/components/ui/ChipLogo';
import { Icon, IconName } from '../src/components/ui/Icon';
import { Toast, ToastData } from '../src/components/ui/Toast';
import { formatCurrency } from '../src/utils/currency';
import { validateZeroSum } from '../src/utils/balance';
import { hapticSuccess } from '../src/utils/haptics';
import { Colors, Spacing, FontSize, Radius, tabularNums } from '../src/theme';
import { Player, BANCA_ID } from '../src/types';

const pad2 = (n: number) => String(n).padStart(2, '0');
const formatElapsed = (s: number) => `${pad2(Math.floor(s / 3600))}:${pad2(Math.floor((s % 3600) / 60))}:${pad2(s % 60)}`;

type SortMode = 'balance' | 'arrival';

function StatChip({ icon, value, label, highlight }: { icon: IconName; value: string; label: string; highlight?: boolean }) {
  return (
    <View style={styles.statChip} accessibilityLabel={`${label}: ${value}`}>
      <Icon name={icon} size={16} color={highlight ? Colors.accent : Colors.textSecondary} />
      <View>
        <Text style={[styles.statValue, tabularNums, highlight && { color: Colors.accent }]} numberOfLines={1}>
          {value}
        </Text>
        <Text style={styles.statLabel}>{label}</Text>
      </View>
    </View>
  );
}

export default function SessionScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const {
    session, startSession, markSessionEnding, addTransaction, buyFromBanca, returnToBanca,
    addPlayerToSession, removeTransaction,
  } = useSessionStore();
  const { players } = usePlayersStore();
  const currentConfig = useConfigStore((s) => s.config);
  // Con partida en curso: el valor congelado al empezar. Sin partida: el de la config actual.
  const { gameValue } = useSessionGame();

  const [txModalVisible, setTxModalVisible] = useState(false);
  const [txInitialFrom, setTxInitialFrom] = useState<string | undefined>();
  const [selectPlayersVisible, setSelectPlayersVisible] = useState(false);
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<Set<string>>(new Set());
  const [confirmEndVisible, setConfirmEndVisible] = useState(false);
  const [addPlayerVisible, setAddPlayerVisible] = useState(false);
  const [addPlayerBuyIn, setAddPlayerBuyIn] = useState<{ id: string; name: string } | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [sortMode, setSortMode] = useState<SortMode>('balance');
  const [toast, setToast] = useState<(ToastData & { txId?: string }) | null>(null);

  const playerMap = useMemo(
    () => Object.fromEntries(players.map((p) => [p.id, p])) as Record<string, Player>,
    [players]
  );

  const isActive = !!session?.isActive;

  useEffect(() => {
    if (!session?.isActive) { setElapsed(0); return; }
    const tick = () => setElapsed(Math.floor((Date.now() - session.startedAt) / 1000));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [session?.id, session?.isActive]);

  // "Terminar" va en el header, lejos del botón principal, para no tocarlo sin querer.
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: isActive
        ? () => (
          <TouchableOpacity
            style={styles.headerEndBtn}
            onPress={() => setConfirmEndVisible(true)}
            accessibilityLabel="Terminar partida"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Icon name="flag-checkered" size={18} color={Colors.red} />
            <Text style={styles.headerEndText}>Terminar</Text>
          </TouchableOpacity>
        )
        : undefined,
    });
  }, [navigation, isActive]);

  // ---- Toast con "Deshacer" ----

  const nameOf = useCallback(
    (id: string) => (id === BANCA_ID ? 'la banca' : playerMap[id]?.alias || playerMap[id]?.name || '?'),
    [playerMap]
  );

  /** Muestra el aviso del último movimiento. El store hace `set` síncrono, así que ya está en el estado. */
  const showTxToast = (message: string) => {
    const txs = useSessionStore.getState().session?.transactions ?? [];
    const last = txs[txs.length - 1];
    setToast({ key: last?.id ?? String(Date.now()), message, actionLabel: last ? 'Deshacer' : undefined, txId: last?.id });
  };

  const handleUndo = () => {
    if (toast?.txId) removeTransaction(toast.txId);
    setToast(null);
  };

  // ---- Handlers ----

  const handleCardPress = (playerId: string) => {
    setTxInitialFrom(playerId);
    setTxModalVisible(true);
  };

  const handleTxConfirm = (fromId: string, toId: string, amount: number, note?: string) => {
    addTransaction(fromId, toId, amount, note);
    hapticSuccess();
    setTxModalVisible(false);
    showTxToast(`${nameOf(fromId)} le compró a ${nameOf(toId)} · ${formatCurrency(amount)}`);
  };

  const handleBuy = (playerId: string, amount: number) => {
    buyFromBanca(playerId, amount);
    hapticSuccess();
    showTxToast(`${nameOf(playerId)} compró ${formatCurrency(amount)} a la banca`);
  };

  const handleReturn = (playerId: string, amount: number) => {
    returnToBanca(playerId, amount);
    hapticSuccess();
    showTxToast(`${nameOf(playerId)} vendió ${formatCurrency(amount)} a la banca`);
  };

  const handleStartSession = async () => {
    if (selectedPlayerIds.size < 2) return;
    // Un solo guardado: sesión + buy-in de cada jugador + config congelada.
    await startSession(Array.from(selectedPlayerIds), { config: currentConfig, buyIn: gameValue });
    hapticSuccess();
    setSelectPlayersVisible(false);
    setSelectedPlayerIds(new Set());
  };

  const closeAddPlayer = () => {
    setAddPlayerBuyIn(null);
    setAddPlayerVisible(false);
  };

  const confirmAddPlayer = async (amount: number) => {
    const { id, name } = addPlayerBuyIn!;
    closeAddPlayer();
    await addPlayerToSession(id, amount);
    hapticSuccess();
    // Sin "Deshacer": borrar el buy-in dejaría al jugador sentado sin fichas.
    setToast({ key: `add-${id}-${Date.now()}`, message: `${name} se sumó con ${formatCurrency(amount)}` });
  };

  const togglePlayerSelect = (id: string) => {
    setSelectedPlayerIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allSelected = players.length > 0 && selectedPlayerIds.size === players.length;
  const toggleAll = () =>
    setSelectedPlayerIds(allSelected ? new Set() : new Set(players.map((p) => p.id)));

  // ---- No active session ----
  if (!session || !session.isActive) {
    const canStart = selectedPlayerIds.size >= 2;
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.empty}>
          <ChipLogo size={120} />
          <Text style={styles.emptyTitle}>Timba</Text>

          {session && !session.isActive ? (
            <>
              <Text style={styles.emptySubtitle}>Tenés una partida sin guardar</Text>
              <Button
                icon="flag-checkered"
                label="Ir a cerrar la partida"
                onPress={() => router.push('/history?openChips=1')}
                style={styles.emptyBtn}
              />
            </>
          ) : players.length === 0 ? (
            <>
              <Text style={styles.emptySubtitle}>Para empezar, agregá a los jugadores</Text>
              <Button
                icon="account-plus"
                label="Agregar jugadores"
                onPress={() => router.push('/players')}
                style={styles.emptyBtn}
              />
            </>
          ) : (
            <>
              <Text style={styles.emptySubtitle}>No hay partida activa</Text>
              <Button
                icon="cards-playing-spade"
                label="Nueva Partida"
                onPress={() => setSelectPlayersVisible(true)}
                style={styles.emptyBtn}
              />
              <Text style={styles.hint}>Buy-in: {formatCurrency(gameValue)} por jugador</Text>
            </>
          )}
        </View>

        <BottomSheet
          visible={selectPlayersVisible}
          onClose={() => setSelectPlayersVisible(false)}
          title="Seleccionar jugadores"
          subtitle={`${selectedPlayerIds.size} seleccionados (mínimo 2) · buy-in ${formatCurrency(gameValue)}`}
          subtitleColor={!canStart && selectedPlayerIds.size > 0 ? Colors.yellow : undefined}
          subtitleRight={
            <TouchableOpacity onPress={toggleAll} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text style={styles.linkText}>{allSelected ? 'Ninguno' : 'Todos'}</Text>
            </TouchableOpacity>
          }
        >
          <ScrollView style={styles.sheetList}>
            {players.map((p) => {
              const sel = selectedPlayerIds.has(p.id);
              return (
                <TouchableOpacity
                  key={p.id}
                  style={[styles.selectItem, sel && styles.selectItemActive]}
                  onPress={() => togglePlayerSelect(p.id)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: sel }}
                >
                  <Avatar id={p.id} name={p.alias || p.name} size={32} />
                  <Text style={styles.selectItemText} numberOfLines={1}>
                    {p.name}{p.alias ? ` (${p.alias})` : ''}
                  </Text>
                  <Icon
                    name={sel ? 'check-circle' : 'circle-outline'}
                    size={22}
                    color={sel ? Colors.blue : Colors.border}
                  />
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <Button
            icon="cards-playing-spade"
            label="Comenzar Partida"
            onPress={handleStartSession}
            disabled={!canStart}
          />
          <Button variant="ghost" label="Cancelar" onPress={() => setSelectPlayersVisible(false)} style={{ marginTop: Spacing.xs }} />
        </BottomSheet>
      </SafeAreaView>
    );
  }

  // ---- Active session ----
  const sessionPlayers = session.players.filter((p) => p.playerId !== BANCA_ID);
  const sortedPlayers = sortMode === 'balance'
    ? [...sessionPlayers].sort((a, b) => b.balance - a.balance)
    : sessionPlayers;
  const maxBalance = Math.max(0, ...sessionPlayers.map((p) => p.balance));
  const leaderId = maxBalance > 0 ? sessionPlayers.find((p) => p.balance === maxBalance)?.playerId : undefined;
  const inPlay = session.players.find((p) => p.playerId === BANCA_ID)?.balance ?? 0;
  const playersNotInSession = players.filter((p) => !session.players.some((sp) => sp.playerId === p.id));
  const isBalanced = validateZeroSum(session.players);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.stats}>
        <StatChip icon="timer-outline" value={formatElapsed(elapsed)} label="tiempo" />
        <StatChip icon="account" value={String(sessionPlayers.length)} label="jugadores" />
        <StatChip icon="swap-horizontal" value={String(session.transactions.length)} label="movs." />
        <StatChip icon="poker-chip" value={formatCurrency(inPlay)} label="en mesa" highlight />
      </View>

      <View style={styles.listHeader}>
        <Text style={styles.listHeaderText}>Jugadores</Text>
        <TouchableOpacity
          style={styles.sortBtn}
          onPress={() => setSortMode((m) => (m === 'balance' ? 'arrival' : 'balance'))}
          accessibilityLabel={`Ordenar por ${sortMode === 'balance' ? 'llegada' : 'saldo'}`}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Icon name="sort-descending" size={16} color={Colors.textSecondary} />
          <Text style={styles.sortText}>{sortMode === 'balance' ? 'Por saldo' : 'Por llegada'}</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={sortedPlayers}
        keyExtractor={(sp) => sp.playerId}
        renderItem={({ item: sp }) => {
          // Fallback por si el jugador no existe (no debería: no se puede borrar
          // a alguien que está en la partida), para no esconder su saldo.
          const player = playerMap[sp.playerId] ?? { id: sp.playerId, name: 'Jugador eliminado', createdAt: 0 };
          return (
            <PlayerCard
              player={player}
              sessionPlayer={sp}
              gameValue={gameValue}
              isLeader={sp.playerId === leaderId}
              onPress={handleCardPress}
              onBuyFromBanca={handleBuy}
              onReturnToBanca={handleReturn}
            />
          );
        }}
        ListEmptyComponent={
          <Text style={styles.emptyList}>Sin jugadores en la sesión</Text>
        }
        contentContainerStyle={{ paddingBottom: 16 }}
      />

      <View style={styles.footer}>
        <Button
          icon="plus"
          label="Transacción"
          onPress={() => { setTxInitialFrom(undefined); setTxModalVisible(true); }}
          style={{ flex: 1 }}
        />
        <Button
          variant="outline"
          icon="account-plus"
          onPress={() => setAddPlayerVisible(true)}
          accessibilityLabel="Agregar jugador a la partida"
          style={styles.iconBtn}
        />
      </View>

      <Toast toast={toast} onAction={handleUndo} onHide={() => setToast(null)} />

      <BottomSheet
        visible={addPlayerVisible && !addPlayerBuyIn}
        onClose={closeAddPlayer}
        title="Agregar jugador"
        subtitle="Elegí quién se suma a la partida"
      >
        <ScrollView style={styles.sheetList}>
          {playersNotInSession.length === 0 ? (
            <Text style={styles.emptyList}>Todos los jugadores ya están en la partida</Text>
          ) : (
            playersNotInSession.map((p) => (
              <TouchableOpacity
                key={p.id}
                style={styles.selectItem}
                onPress={() => setAddPlayerBuyIn({ id: p.id, name: p.alias || p.name })}
              >
                <Avatar id={p.id} name={p.alias || p.name} size={32} />
                <Text style={styles.selectItemText} numberOfLines={1}>
                  {p.name}{p.alias ? ` (${p.alias})` : ''}
                </Text>
                <Icon name="plus" size={20} color={Colors.blue} />
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
        <Button variant="ghost" label="Cancelar" onPress={closeAddPlayer} />
      </BottomSheet>

      <BottomSheet
        visible={!!addPlayerBuyIn}
        onClose={() => setAddPlayerBuyIn(null)}
        title={`Buy-in — ${addPlayerBuyIn?.name ?? ''}`}
      >
        <AmountPicker
          gameValue={gameValue}
          onConfirm={confirmAddPlayer}
          onCancel={() => setAddPlayerBuyIn(null)}
          cancelLabel="Volver"
        />
      </BottomSheet>

      <TransactionModal
        visible={txModalVisible}
        players={sessionPlayers}
        playerMap={playerMap}
        gameValue={gameValue}
        initialFromId={txInitialFrom}
        onClose={() => setTxModalVisible(false)}
        onConfirm={handleTxConfirm}
      />

      {isBalanced ? (
        <ConfirmDialog
          visible={confirmEndVisible}
          title="¿Terminás la partida?"
          message="Vas a poder contar las fichas antes de ver los pagos."
          confirmLabel="Terminar"
          onConfirm={async () => {
            setConfirmEndVisible(false);
            await markSessionEnding();
            router.push('/history?openChips=1');
          }}
          onCancel={() => setConfirmEndVisible(false)}
        />
      ) : (
        <ConfirmDialog
          visible={confirmEndVisible}
          title="¿Terminás la partida?"
          message="⚠ Los saldos no suman cero. Revisá las transacciones antes de cerrar."
          warning
          cancelLabel="Volver"
          onCancel={() => setConfirmEndVisible(false)}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  emptyTitle: {
    color: Colors.text,
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: 2,
    marginTop: Spacing.lg,
  },
  emptySubtitle: {
    color: Colors.textSecondary,
    fontSize: FontSize.md,
    marginTop: Spacing.sm,
    marginBottom: Spacing.xl,
    textAlign: 'center',
  },
  emptyBtn: {
    alignSelf: 'stretch',
  },
  hint: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    textAlign: 'center',
    marginTop: Spacing.md,
  },
  emptyList: {
    color: Colors.textSecondary,
    textAlign: 'center',
    marginVertical: Spacing.xl,
    fontSize: FontSize.sm,
  },
  linkText: {
    color: Colors.blue,
    fontSize: FontSize.sm,
    fontWeight: '700',
  },
  headerEndBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginRight: Spacing.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.sm + 2,
    borderWidth: 1,
    borderColor: Colors.redBorder,
    backgroundColor: Colors.redMuted,
  },
  headerEndText: {
    color: Colors.red,
    fontSize: FontSize.sm,
    fontWeight: '700',
  },
  stats: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
  },
  statChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  statValue: {
    color: Colors.text,
    fontSize: FontSize.sm,
    fontWeight: '700',
  },
  statLabel: {
    color: Colors.textSecondary,
    fontSize: 10,
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xs,
  },
  listHeaderText: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: '600',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  sortText: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    padding: Spacing.md,
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.background,
  },
  iconBtn: {
    width: 56,
    paddingHorizontal: 0,
  },
  sheetList: {
    maxHeight: 320,
    marginBottom: Spacing.md,
  },
  selectItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.surfaceRaised,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm + 2,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: Spacing.xs,
  },
  selectItemActive: {
    borderColor: Colors.blue,
    backgroundColor: Colors.blueMuted,
  },
  selectItemText: {
    flex: 1,
    color: Colors.text,
    fontSize: FontSize.md,
    fontWeight: '500',
  },
});
