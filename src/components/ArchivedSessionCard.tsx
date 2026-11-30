import React, { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { ArchivedSession, BANCA_ID } from '../types';
import { formatCurrency, formatDateTime } from '../utils/currency';
import { computeSettlements } from '../utils/balance';
import { buildTricountCsv, shareTricountCsv } from '../utils/tricount';
import { TransactionList } from './TransactionList';
import { Colors, Spacing, FontSize } from '../theme';
import { Icon } from './ui/Icon';

const HIT = { top: 8, bottom: 8, left: 8, right: 8 };
const pad2 = (n: number) => String(n).padStart(2, '0');
const signColor = (n: number) => (n > 0 ? Colors.green : n < 0 ? Colors.red : Colors.textSecondary);

export function formatDuration(as: ArchivedSession): string {
  const ms = as.durationMs ?? as.endedAt - as.startedAt;
  return `${pad2(Math.floor(ms / 3600000))}:${pad2(Math.floor((ms % 3600000) / 60000))}`;
}

/** Texto para compartir el resultado de una partida. */
export function buildShareText(as: ArchivedSession): string {
  const lines = [
    `🃏 Timba — ${formatDateTime(as.startedAt)}`,
    `⏱ Duración: ${formatDuration(as)}  |  🔄 ${as.transactionCount} movimientos`,
    '',
    '📊 Resultado:',
    ...as.playerResults.map((pr) => `  ${pr.playerName}: ${pr.netResult > 0 ? '+' : ''}${formatCurrency(pr.netResult)}`),
  ];
  if (as.totalInPlay != null) lines.push('', `💰 Total en juego: ${formatCurrency(as.totalInPlay)}`);
  return lines.join('\n');
}

interface Props {
  session: ArchivedSession;
  onShowResult: () => void;
  onShare: () => void;
  onDelete: () => void;
}

export function ArchivedSessionCard({ session: as, onShowResult, onShare, onDelete }: Props) {
  const [showTxs, setShowTxs] = useState(false);

  const getName = (id: string) =>
    id === BANCA_ID ? 'Banca' : as.playerResults.find((pr) => pr.playerId === id)?.playerName ?? id;

  const settlements = useMemo(
    () => computeSettlements(as.playerResults.map((pr) => ({ id: pr.playerId, net: pr.netResult }))),
    [as.playerResults]
  );

  const exportTricount = async () => {
    const date = new Date(as.startedAt);
    const csv = buildTricountCsv(settlements, as.playerResults.map((pr) => pr.playerId), getName, date);
    try {
      await shareTricountCsv(csv, date);
    } catch (e) {
      console.warn('No se pudo exportar a Tricount', e);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.date}>{formatDateTime(as.startedAt)}</Text>
        <View style={styles.headerActions}>
          <Text style={styles.meta}>{formatDuration(as)} · {as.transactionCount} mov.</Text>
          <TouchableOpacity onPress={onShowResult} hitSlop={HIT} accessibilityLabel="Ver tarjeta de resultado">
            <Icon name="trophy-outline" size={20} color={Colors.accent} />
          </TouchableOpacity>
          <TouchableOpacity onPress={onShare} hitSlop={HIT} accessibilityLabel="Compartir como texto">
            <Icon name="share-variant" size={20} color={Colors.blue} />
          </TouchableOpacity>
          <TouchableOpacity onPress={onDelete} hitSlop={HIT} accessibilityLabel="Eliminar partida">
            <Icon name="trash-can-outline" size={20} color={Colors.red} />
          </TouchableOpacity>
        </View>
      </View>

      {as.playerResults.map((pr) => (
        <View key={pr.playerId} style={styles.playerRow}>
          <Text style={styles.playerName}>{pr.playerName}</Text>
          <Text style={[styles.playerResult, { color: signColor(pr.netResult) }]}>
            {pr.netResult > 0 ? '+' : ''}{formatCurrency(pr.netResult)}
          </Text>
        </View>
      ))}

      {settlements.length > 0 && (
        <View style={styles.block}>
          <View style={styles.blockHeader}>
            <Text style={styles.blockTitle}>PAGOS A REALIZAR</Text>
            <TouchableOpacity onPress={exportTricount} hitSlop={HIT} style={styles.iconLink}>
              <Icon name="export-variant" size={16} color={Colors.blue} />
              <Text style={styles.link}>Tricount</Text>
            </TouchableOpacity>
          </View>
          {settlements.map((s, idx) => (
            <Text key={idx} style={styles.settlementRow}>
              <Text style={{ color: Colors.red, fontWeight: '700' }}>{getName(s.from)}</Text>
              <Text style={{ color: Colors.textSecondary }}> le paga a </Text>
              <Text style={{ color: Colors.green, fontWeight: '700' }}>{getName(s.to)}</Text>
              <Text style={{ color: Colors.text, fontWeight: '700' }}> {formatCurrency(s.amount)}</Text>
            </Text>
          ))}
        </View>
      )}

      {(as.biggestWinner || as.biggestLoser || as.totalInPlay != null) && (
        <View style={styles.statsRow}>
          {as.totalInPlay != null && (
            <StatChip label="En juego" value={formatCurrency(as.totalInPlay)} />
          )}
          {as.biggestWinner && (
            <StatChip label="Mayor ganador" value={`${as.biggestWinner.name} +${formatCurrency(as.biggestWinner.amount)}`} color={Colors.green} />
          )}
          {as.biggestLoser && (
            <StatChip label="Mayor perdedor" value={`${as.biggestLoser.name} ${formatCurrency(as.biggestLoser.amount)}`} color={Colors.red} />
          )}
        </View>
      )}

      {as.transactions && as.transactions.length > 0 && (
        <View style={styles.block}>
          <TouchableOpacity onPress={() => setShowTxs((v) => !v)} hitSlop={HIT}>
            <Text style={styles.link}>
              {showTxs ? '▲ Ocultar movimientos' : `▼ Ver movimientos (${as.transactions.length})`}
            </Text>
          </TouchableOpacity>
          {showTxs && (
            <View style={styles.txBox}>
              <TransactionList
                transactions={as.transactions}
                playerIds={as.playerResults.map((pr) => pr.playerId)}
                getName={getName}
              />
            </View>
          )}
        </View>
      )}
    </View>
  );
}

function StatChip({ label, value, color = Colors.text }: { label: string; value: string; color?: string }) {
  return (
    <View style={styles.statChip}>
      <Text style={styles.statChipLabel}>{label}</Text>
      <Text style={[styles.statChipValue, { color }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderTopWidth: 1, borderTopColor: Colors.border, padding: Spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  date: { color: Colors.text, fontSize: FontSize.sm, fontWeight: '700' },
  meta: { color: Colors.textSecondary, fontSize: FontSize.xs },
  link: { color: Colors.blue, fontSize: FontSize.sm, fontWeight: '700' },
  iconLink: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  playerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 3 },
  playerName: { color: Colors.textSecondary, fontSize: FontSize.sm },
  playerResult: { fontSize: FontSize.sm, fontWeight: '700' },
  block: { marginTop: Spacing.sm, paddingTop: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.border },
  blockHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  blockTitle: { color: Colors.textSecondary, fontSize: FontSize.xs, fontWeight: '700', letterSpacing: 1 },
  settlementRow: { fontSize: FontSize.sm, paddingVertical: 3 },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  statChip: {
    backgroundColor: Colors.surfaceRaised,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statChipLabel: { color: Colors.textSecondary, fontSize: FontSize.xs },
  statChipValue: { fontSize: FontSize.xs, fontWeight: '700' },
  txBox: {
    marginTop: Spacing.sm,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
});
