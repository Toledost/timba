import React, { useMemo } from 'react';
import { Modal, View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { ArchivedSession, Player } from '../types';
import { computePlayerStats } from '../utils/playerStats';
import { formatCurrency, formatDateTime, formatShortDate } from '../utils/currency';
import { LineChart } from './LineChart';
import { Colors, Spacing, FontSize } from '../theme';

const signColor = (n: number) => (n > 0 ? Colors.green : n < 0 ? Colors.red : Colors.textSecondary);
const signed = (n: number) => `${n > 0 ? '+' : ''}${formatCurrency(n)}`;

interface Props {
  player: Player | null;
  archivedSessions: ArchivedSession[];
  onEdit: (player: Player) => void;
  onClose: () => void;
}

export function PlayerStatsModal({ player, archivedSessions, onEdit, onClose }: Props) {
  const stats = useMemo(
    () => (player ? computePlayerStats(archivedSessions, player.id) : null),
    [player, archivedSessions]
  );

  return (
    <Modal visible={!!player} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          {player && stats && (
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.title}>
                {player.alias ?? player.name}
                {player.alias ? <Text style={styles.titleSub}> ({player.name})</Text> : ''}
              </Text>

              {stats.results.length === 0 ? (
                <Text style={styles.empty}>Sin partidas registradas aún</Text>
              ) : (
                <>
                  <WinLossBar {...stats} games={stats.results.length} />

                  <View style={[styles.totalRow, stats.totalNet > 0 ? styles.totalPos : stats.totalNet < 0 ? styles.totalNeg : styles.totalZero]}>
                    <Text style={styles.totalLabel}>Resultado total</Text>
                    <Text style={[styles.totalVal, { color: signColor(stats.totalNet) }]}>{signed(stats.totalNet)}</Text>
                  </View>

                  {stats.cumulative.length >= 2 && (
                    <View style={styles.chartBlock}>
                      <Text style={styles.sectionLabel}>EVOLUCIÓN (ACUMULADO)</Text>
                      <LineChart
                        points={stats.cumulative.map((c) => ({
                          value: c.total,
                          label: formatShortDate(c.startedAt),
                          detail: `partida ${signed(c.netResult)}`,
                        }))}
                        formatValue={signed}
                        accessibilityLabel={`Evolución del resultado acumulado de ${player.alias ?? player.name}`}
                      />
                    </View>
                  )}

                  {stats.best && (
                    <View style={styles.extremesRow}>
                      <View style={styles.extremeChip}>
                        <Text style={styles.chipLbl}>Mejor partida</Text>
                        <Text style={[styles.chipVal, { color: signColor(stats.best.netResult) }]}>{signed(stats.best.netResult)}</Text>
                      </View>
                      <View style={styles.extremeChip}>
                        <Text style={styles.chipLbl}>Peor partida</Text>
                        <Text style={[styles.chipVal, { color: signColor(stats.worst?.netResult ?? 0) }]}>
                          {signed(stats.worst?.netResult ?? 0)}
                        </Text>
                      </View>
                    </View>
                  )}

                  {stats.streak > 0 && (
                    <View style={[styles.streakRow, { borderColor: stats.streakType === 'win' ? Colors.green : Colors.red }]}>
                      <Text style={[styles.streakText, { color: stats.streakType === 'win' ? Colors.green : Colors.red }]}>
                        {stats.streakType === 'win' ? '🔥' : '❄️'} Racha de {stats.streak}{' '}
                        {stats.streakType === 'win' ? 'cierres positivos' : 'cierres negativos'}
                      </Text>
                    </View>
                  )}

                  <Text style={[styles.sectionLabel, { marginTop: Spacing.md }]}>HISTORIAL</Text>
                  {stats.results.map((r) => (
                    <View key={r.sessionId} style={styles.historyRow}>
                      <Text style={styles.historyDate}>{formatDateTime(r.startedAt)}</Text>
                      <Text style={[styles.historyNet, { color: signColor(r.netResult) }]}>{signed(r.netResult)}</Text>
                    </View>
                  ))}
                </>
              )}
            </ScrollView>
          )}

          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.actionBtn, styles.actionSecondary]}
              onPress={() => { if (player) { onClose(); onEdit(player); } }}
            >
              <Text style={[styles.actionText, { color: Colors.text }]}>Editar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actionBtn, styles.actionPrimary]} onPress={onClose}>
              <Text style={styles.actionText}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function WinLossBar({ wins, losses, games, totalWon, totalLost }: {
  wins: number; losses: number; games: number; totalWon: number; totalLost: number;
}) {
  const volume = totalWon + totalLost;
  const pctWin = volume > 0 ? (totalWon / volume) * 100 : 0;
  const pctLoss = volume > 0 ? (totalLost / volume) * 100 : 0;
  const even = games - wins - losses;
  return (
    <View style={styles.winBarSection}>
      <Text style={styles.winBarLabel}>
        <Text style={{ color: Colors.green }}>{wins} positivas</Text>
        {even > 0 ? <Text style={{ color: Colors.textSecondary }}>  ·  {even} neutras</Text> : null}
        <Text style={{ color: Colors.red }}>  ·  {losses} negativas</Text>
        <Text style={{ color: Colors.textSecondary }}>  ({games} partidas)</Text>
      </Text>
      <View style={styles.winBar}>
        {pctWin > 0 && <View style={[styles.winBarSegment, { flex: pctWin, backgroundColor: Colors.green }]} />}
        {pctLoss > 0 && <View style={[styles.winBarSegment, { flex: pctLoss, backgroundColor: Colors.red }]} />}
      </View>
      {volume > 0 && (
        <View style={styles.winBarPctRow}>
          <Text style={[styles.winBarPct, { color: Colors.green }]}>{Math.round(pctWin)}% ganado</Text>
          <Text style={[styles.winBarPct, { color: Colors.red }]}>{Math.round(pctLoss)}% perdido</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: Colors.overlay, justifyContent: 'center', padding: Spacing.md },
  sheet: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    maxHeight: '88%',
  },
  title: { color: Colors.text, fontSize: FontSize.lg, fontWeight: '700', marginBottom: Spacing.md },
  titleSub: { color: Colors.textSecondary, fontSize: FontSize.sm },
  empty: { color: Colors.textSecondary, fontSize: FontSize.sm, textAlign: 'center', marginVertical: Spacing.md },
  sectionLabel: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginBottom: Spacing.xs,
  },
  chartBlock: { marginBottom: Spacing.md },
  winBarSection: { marginBottom: Spacing.sm },
  winBarLabel: { fontSize: FontSize.xs, marginBottom: Spacing.xs },
  winBar: { flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', backgroundColor: Colors.border, gap: 2 },
  winBarSegment: { height: 10 },
  winBarPctRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 3 },
  winBarPct: { fontSize: FontSize.xs, fontWeight: '700' },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 8,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
  },
  totalPos: { backgroundColor: Colors.greenMuted, borderColor: Colors.green },
  totalNeg: { backgroundColor: Colors.redMuted, borderColor: Colors.red },
  totalZero: { backgroundColor: Colors.surfaceRaised, borderColor: Colors.border },
  totalLabel: { color: Colors.textSecondary, fontSize: FontSize.sm, fontWeight: '600' },
  totalVal: { fontSize: FontSize.xl, fontWeight: '800' },
  extremesRow: { flexDirection: 'row', gap: 8, marginBottom: Spacing.sm },
  extremeChip: {
    flex: 1,
    backgroundColor: Colors.surfaceRaised,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.sm,
    alignItems: 'center',
  },
  chipLbl: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginTop: 2,
  },
  chipVal: { fontSize: FontSize.lg, fontWeight: '800' },
  streakRow: { borderRadius: 8, borderWidth: 1, padding: Spacing.sm, alignItems: 'center', marginBottom: Spacing.sm },
  streakText: { fontWeight: '700', fontSize: FontSize.sm },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  historyDate: { color: Colors.textSecondary, fontSize: FontSize.xs },
  historyNet: { fontSize: FontSize.sm, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: 8, marginTop: Spacing.md },
  actionBtn: { borderRadius: 10, paddingVertical: 13, alignItems: 'center' },
  actionSecondary: { flex: 1, backgroundColor: Colors.surfaceRaised, borderWidth: 1, borderColor: Colors.border },
  actionPrimary: { flex: 2, backgroundColor: Colors.blue },
  actionText: { color: Colors.white, fontSize: FontSize.md, fontWeight: '700' },
});
