import React, { useState, useEffect, useMemo } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { View, Text, ScrollView, StyleSheet, Share } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSessionStore, usePlayersStore, useHistoryStore } from '../src/store';
import { useSessionGame } from '../src/hooks/useSessionGame';
import { ArchivedSession, BANCA_ID, Player } from '../src/types';
import { formatCurrency, formatDateTime } from '../src/utils/currency';
import { Colors, Spacing, FontSize } from '../src/theme';
import { ChipCountSection } from '../src/components/ChipCountSection';
import { TransactionModal } from '../src/components/TransactionModal';
import { TransactionList } from '../src/components/TransactionList';
import { CollapsibleSection } from '../src/components/CollapsibleSection';
import { ConfirmDialog } from '../src/components/ConfirmDialog';
import { ArchivedSessionCard, buildShareText } from '../src/components/ArchivedSessionCard';
import { ResultCardModal } from '../src/components/ResultCardModal';
import { Icon } from '../src/components/ui/Icon';

export default function HistoryScreen() {
  const { session, removeTransaction, editTransaction, endSession } = useSessionStore();
  const { players } = usePlayersStore();
  const { archivedSessions, deleteSession, archiveSession } = useHistoryStore();
  // Config congelada de la partida: el conteo de fichas y el archivo usan esos valores.
  const { config, gameValue } = useSessionGame();
  const { openChips } = useLocalSearchParams<{ openChips?: string }>();

  const playerMap = useMemo(
    () => Object.fromEntries(players.map((p) => [p.id, p])) as Record<string, Player>,
    [players]
  );

  const [txOpen, setTxOpen] = useState(true);
  const [chipCountOpen, setChipCountOpen] = useState(false);
  const [archivedOpen, setArchivedOpen] = useState(false);
  const [editTxId, setEditTxId] = useState<string | null>(null);
  const [deleteTxId, setDeleteTxId] = useState<string | null>(null);
  const [deleteSessionId, setDeleteSessionId] = useState<string | null>(null);
  const [resultCardSession, setResultCardSession] = useState<ArchivedSession | null>(null);

  useEffect(() => {
    if (openChips === '1') {
      setChipCountOpen(true);
      setTxOpen(false);
    }
  }, [openChips]);

  const getName = (id: string) =>
    id === BANCA_ID ? 'Banca' : playerMap[id]?.alias || playerMap[id]?.name || id;

  const sessionPlayers = session?.players.filter((sp) => sp.playerId !== BANCA_ID) ?? [];
  const editTx = session?.transactions.find((t) => t.id === editTxId);
  const deleteTx = session?.transactions.find((t) => t.id === deleteTxId);
  const deleteSessionTarget = archivedSessions.find((s) => s.id === deleteSessionId);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        {session ? (
          <>
            <CollapsibleSection
              title={`Movimientos (${session.transactions.length})`}
              icon="swap-horizontal"
              open={txOpen}
              onToggle={() => setTxOpen((v) => !v)}
            >
              <TransactionList
                transactions={session.transactions}
                playerIds={sessionPlayers.map((sp) => sp.playerId)}
                getName={getName}
                onEdit={setEditTxId}
                onDelete={setDeleteTxId}
              />
            </CollapsibleSection>

            <CollapsibleSection
              title="Conteo de fichas"
              icon="poker-chip"
              open={chipCountOpen}
              onToggle={() => setChipCountOpen((v) => !v)}
            >
              <ChipCountSection
                sessionId={session.id}
                sessionPlayers={session.players}
                allPlayers={session.players}
                playerMap={playerMap}
                config={config}
                onArchiveAndClose={async (netResults) => {
                  await archiveSession(session, playerMap, gameValue, netResults);
                  await endSession();
                }}
              />
            </CollapsibleSection>
          </>
        ) : archivedSessions.length === 0 ? (
          <View style={styles.empty}>
            <Icon name="history" size={64} color={Colors.textSecondary} />
            <Text style={styles.emptyTitle}>Sin partidas</Text>
            <Text style={styles.emptySubtitle}>Las partidas guardadas aparecen aquí</Text>
          </View>
        ) : null}

        <CollapsibleSection
          title={`Partidas anteriores (${archivedSessions.length})`}
          icon="book-open-variant"
          open={archivedOpen}
          onToggle={() => setArchivedOpen((v) => !v)}
        >
          {archivedSessions.length === 0 ? (
            <Text style={styles.noArchived}>Sin partidas anteriores</Text>
          ) : (
            archivedSessions.map((as) => (
              <ArchivedSessionCard
                key={as.id}
                session={as}
                onShowResult={() => setResultCardSession(as)}
                onShare={() => Share.share({ message: buildShareText(as) })}
                onDelete={() => setDeleteSessionId(as.id)}
              />
            ))
          )}
        </CollapsibleSection>
      </ScrollView>

      {session && (
        <TransactionModal
          visible={!!editTxId}
          title="Editar movimiento"
          players={sessionPlayers}
          playerMap={playerMap}
          gameValue={gameValue}
          initialFromId={editTx?.fromPlayerId}
          initialToId={editTx?.toPlayerId}
          initialAmount={editTx?.amount}
          initialNote={editTx?.note}
          onClose={() => setEditTxId(null)}
          onConfirm={(fromId, toId, amount, note) => {
            editTransaction(editTxId!, fromId, toId, amount, note);
            setEditTxId(null);
          }}
        />
      )}

      <ConfirmDialog
        visible={!!deleteTxId}
        title="¿Eliminar movimiento?"
        message={deleteTx ? `${getName(deleteTx.fromPlayerId)} → ${getName(deleteTx.toPlayerId)} · ${formatCurrency(deleteTx.amount)}` : undefined}
        confirmLabel="Eliminar"
        onConfirm={() => { const id = deleteTxId!; setDeleteTxId(null); removeTransaction(id); }}
        onCancel={() => setDeleteTxId(null)}
      />

      <ConfirmDialog
        visible={!!deleteSessionId}
        title="¿Eliminar partida?"
        message={deleteSessionTarget ? formatDateTime(deleteSessionTarget.startedAt) : undefined}
        confirmLabel="Eliminar"
        onConfirm={() => { deleteSession(deleteSessionId!); setDeleteSessionId(null); }}
        onCancel={() => setDeleteSessionId(null)}
      />

      <ResultCardModal session={resultCardSession} onClose={() => setResultCardSession(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  empty: { alignItems: 'center', justifyContent: 'center', marginTop: 80, padding: Spacing.xl },
  emptyTitle: { color: Colors.text, fontSize: FontSize.xl, fontWeight: '700', marginTop: Spacing.md },
  emptySubtitle: { color: Colors.textSecondary, fontSize: FontSize.sm, textAlign: 'center', marginTop: Spacing.sm },
  noArchived: { color: Colors.textSecondary, padding: Spacing.md, fontSize: FontSize.sm },
});
