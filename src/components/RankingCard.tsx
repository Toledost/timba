import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { RankingRow } from '../utils/ranking';
import { formatCurrency } from '../utils/currency';
import { Colors, Spacing, FontSize } from '../theme';

const signColor = (n: number) => (n > 0 ? Colors.green : n < 0 ? Colors.red : Colors.textSecondary);
const signed = (n: number) => `${n > 0 ? '+' : ''}${formatCurrency(n)}`;

export function RankingCard({ ranking }: { ranking: RankingRow[] }) {
  const [open, setOpen] = useState(true);
  if (ranking.length === 0) return null;

  return (
    <View style={styles.card}>
      <TouchableOpacity style={styles.header} onPress={() => setOpen((v) => !v)} activeOpacity={0.7}>
        <Text style={styles.title}>🏆 Ranking</Text>
        <Text style={styles.chevron}>{open ? '▲' : '▼'}</Text>
      </TouchableOpacity>
      {open && (
        <>
          <View style={[styles.row, styles.headRow]}>
            <Text style={[styles.pos, styles.head]}>#</Text>
            <Text style={[styles.name, styles.head]}>Jugador</Text>
            <Text style={[styles.num, styles.head]}>PJ</Text>
            <Text style={[styles.num, styles.head]}>G</Text>
            <Text style={[styles.money, styles.head]}>Prom.</Text>
            <Text style={[styles.money, styles.head]}>Total</Text>
          </View>
          {ranking.map((r, i) => {
            const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : String(i + 1);
            return (
              <View key={r.playerId} style={styles.row}>
                <Text style={styles.pos}>{medal}</Text>
                <Text style={styles.name} numberOfLines={1}>{r.name}</Text>
                <Text style={styles.num}>{r.games}</Text>
                <Text style={styles.num}>{r.wins}</Text>
                <Text style={[styles.money, { color: signColor(r.average) }]} numberOfLines={1}>
                  {signed(Math.round(r.average))}
                </Text>
                <Text style={[styles.money, styles.total, { color: signColor(r.total) }]} numberOfLines={1}>
                  {signed(r.total)}
                </Text>
              </View>
            );
          })}
          <Text style={styles.legend}>PJ: partidas jugadas · G: partidas ganadas</Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.md,
  },
  title: { color: Colors.text, fontSize: FontSize.md, fontWeight: '700' },
  chevron: { color: Colors.textSecondary, fontSize: FontSize.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  headRow: { borderTopWidth: 0, paddingTop: 0 },
  head: { color: Colors.textSecondary, fontSize: FontSize.xs, fontWeight: '700' },
  pos: { width: 28, color: Colors.textSecondary, fontSize: FontSize.sm, fontWeight: '700' },
  name: { flex: 1, color: Colors.text, fontSize: FontSize.sm, fontWeight: '600' },
  num: { width: 28, textAlign: 'center', color: Colors.textSecondary, fontSize: FontSize.sm },
  money: { width: 74, textAlign: 'right', fontSize: FontSize.xs },
  total: { fontSize: FontSize.sm, fontWeight: '700' },
  legend: { color: Colors.textSecondary, fontSize: FontSize.xs, marginTop: Spacing.xs },
});
