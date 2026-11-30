import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Transaction } from '../types';
import { formatCurrency, formatDateTime } from '../utils/currency';
import { Colors, Spacing, FontSize } from '../theme';

interface Props {
  /** En orden cronológico (se muestran del más nuevo al más viejo). */
  transactions: Transaction[];
  /** Jugadores por los que se puede filtrar. */
  playerIds: string[];
  getName: (id: string) => string;
  /** Sin `onEdit`/`onDelete` la lista es de solo lectura (partidas archivadas). */
  onEdit?: (txId: string) => void;
  onDelete?: (txId: string) => void;
}

const HIT = { top: 10, bottom: 10, left: 10, right: 10 };

/** Movimientos con filtro por jugador. */
export function TransactionList({ transactions, playerIds, getName, onEdit, onDelete }: Props) {
  const [filterId, setFilterId] = useState<string | null>(null);

  const newestFirst = [...transactions].reverse();
  const visible = filterId
    ? newestFirst.filter((t) => t.fromPlayerId === filterId || t.toPlayerId === filterId)
    : newestFirst;

  return (
    <>
      {playerIds.length > 0 && (
        <View style={styles.filterRow}>
          <FilterChip label="Todos" active={!filterId} onPress={() => setFilterId(null)} />
          {playerIds.map((id) => (
            <FilterChip
              key={id}
              label={getName(id)}
              active={filterId === id}
              onPress={() => setFilterId(filterId === id ? null : id)}
            />
          ))}
        </View>
      )}
      {filterId && (
        <Text style={styles.count}>{visible.length} de {transactions.length} movimientos</Text>
      )}
      {visible.length === 0 ? (
        <Text style={styles.empty}>{filterId ? 'Sin movimientos para este jugador' : 'Sin movimientos'}</Text>
      ) : (
        visible.map((tx) => (
          <View key={tx.id} style={styles.row}>
            <View style={styles.left}>
              <View style={styles.players}>
                <Text style={styles.from}>{getName(tx.fromPlayerId)}</Text>
                <Text style={styles.arrow}>→</Text>
                <Text style={styles.to}>{getName(tx.toPlayerId)}</Text>
              </View>
              <Text style={styles.time}>{formatDateTime(tx.timestamp)}</Text>
              {tx.note ? <Text style={styles.note}>{tx.note}</Text> : null}
            </View>
            <View style={styles.right}>
              <Text style={styles.amount}>{formatCurrency(tx.amount)}</Text>
              {(onEdit || onDelete) && (
                <View style={styles.actions}>
                  {onEdit && (
                    <TouchableOpacity onPress={() => onEdit(tx.id)} hitSlop={HIT} accessibilityLabel="Editar movimiento">
                      <Text style={styles.editBtn}>✏️</Text>
                    </TouchableOpacity>
                  )}
                  {onDelete && (
                    <TouchableOpacity onPress={() => onDelete(tx.id)} hitSlop={HIT} accessibilityLabel="Eliminar movimiento">
                      <Text style={styles.deleteBtn}>↩</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>
          </View>
        ))
      )}
    </>
  );
}

function FilterChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity style={[styles.chip, active && styles.chipActive]} onPress={onPress}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    padding: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  chip: {
    backgroundColor: Colors.surfaceRaised,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  chipActive: { borderColor: Colors.blue, backgroundColor: '#0d1f36' },
  chipText: { color: Colors.textSecondary, fontSize: FontSize.xs, fontWeight: '600' },
  chipTextActive: { color: Colors.blue },
  count: { color: Colors.textSecondary, fontSize: FontSize.xs, paddingHorizontal: Spacing.md, paddingTop: Spacing.sm },
  empty: { color: Colors.textSecondary, padding: Spacing.md, fontSize: FontSize.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  left: { flex: 1 },
  players: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  from: { color: Colors.red, fontSize: FontSize.md, fontWeight: '700' },
  arrow: { color: Colors.textSecondary, fontSize: FontSize.sm },
  to: { color: Colors.green, fontSize: FontSize.md, fontWeight: '700' },
  time: { color: Colors.textSecondary, fontSize: FontSize.xs, marginTop: 4 },
  note: { color: Colors.textSecondary, fontSize: FontSize.xs, fontStyle: 'italic', marginTop: 2 },
  right: { alignItems: 'flex-end' },
  amount: { color: Colors.text, fontSize: FontSize.md, fontWeight: '800' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 6, justifyContent: 'flex-end' },
  editBtn: { fontSize: FontSize.md },
  deleteBtn: { color: Colors.red, fontSize: FontSize.lg, fontWeight: '700' },
});
