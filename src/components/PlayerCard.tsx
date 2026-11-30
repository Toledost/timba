import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { Player, SessionPlayer } from '../types';
import { formatCurrency, formatGames } from '../utils/currency';
import { Colors, Spacing, FontSize, Radius, tabularNums } from '../theme';
import { Avatar } from './ui/Avatar';
import { Button } from './ui/Button';
import { BottomSheet } from './ui/BottomSheet';
import { AmountPicker } from './ui/AmountPicker';
import { Icon } from './ui/Icon';

interface PlayerCardProps {
  player: Player;
  sessionPlayer: SessionPlayer;
  gameValue: number;
  /** El que más gana en la mesa (muestra la corona). */
  isLeader?: boolean;
  onPress: (playerId: string) => void;
  onBuyFromBanca: (playerId: string, amount: number) => void;  // -B
  onReturnToBanca: (playerId: string, amount: number) => void; // +B
}

export function PlayerCard({
  player,
  sessionPlayer,
  gameValue,
  isLeader = false,
  onPress,
  onBuyFromBanca,
  onReturnToBanca,
}: PlayerCardProps) {
  const { balance } = sessionPlayer;
  const balanceColor =
    balance > 0 ? Colors.green : balance < 0 ? Colors.red : Colors.textSecondary;

  const displayName = player.alias ? `${player.name} (${player.alias})` : player.name;

  const [bancaType, setBancaType] = useState<'buy' | 'return' | null>(null);

  // ---- Flash al cambiar el saldo (verde si sube, rojo si baja) ----
  const flash = useRef(new Animated.Value(0)).current;
  const prevBalance = useRef(balance);
  const [flashUp, setFlashUp] = useState(true);

  useEffect(() => {
    if (prevBalance.current === balance) return;
    setFlashUp(balance > prevBalance.current);
    prevBalance.current = balance;
    flash.setValue(1);
    Animated.timing(flash, { toValue: 0, duration: 900, useNativeDriver: false }).start();
  }, [balance, flash]);

  const cardBg = flash.interpolate({
    inputRange: [0, 1],
    outputRange: [Colors.surface, flashUp ? Colors.greenMuted : Colors.redMuted],
  });

  const confirmBanca = (amount: number) => {
    if (bancaType === 'buy') onBuyFromBanca(sessionPlayer.playerId, amount);
    else onReturnToBanca(sessionPlayer.playerId, amount);
    setBancaType(null);
  };

  return (
    <>
      <TouchableOpacity
        onPress={() => onPress(sessionPlayer.playerId)}
        activeOpacity={0.75}
        accessibilityLabel={`${displayName}, saldo ${formatCurrency(balance)}. Tocá para registrar una transacción`}
      >
        <Animated.View style={[styles.card, { backgroundColor: cardBg, borderLeftColor: balanceColor }]}>
          <View>
            <Avatar id={player.id} name={player.alias || player.name} size={44} />
            {isLeader ? (
              <View style={styles.crown}>
                <Icon name="crown" size={14} color={Colors.accent} />
              </View>
            ) : null}
          </View>

          <View style={styles.left}>
            <Text style={styles.name} numberOfLines={1}>{displayName}</Text>
            <Text style={[styles.balance, tabularNums, { color: balanceColor }]}>
              {formatCurrency(balance)}
            </Text>
            <Text style={[styles.games, tabularNums, { color: balanceColor }]}>
              {formatGames(balance, gameValue)}
            </Text>
          </View>

          <View style={styles.buttons}>
            <Button
              compact
              variant="dangerOutline"
              icon="cash-minus"
              label="Comprar"
              onPress={() => setBancaType('buy')}
              accessibilityLabel={`${displayName} compra a la banca`}
              style={styles.btn}
            />
            <Button
              compact
              variant="successOutline"
              icon="cash-plus"
              label="Vender"
              onPress={() => setBancaType('return')}
              accessibilityLabel={`${displayName} vende a la banca`}
              style={styles.btn}
            />
          </View>
        </Animated.View>
      </TouchableOpacity>

      <BottomSheet
        visible={bancaType !== null}
        onClose={() => setBancaType(null)}
        title={bancaType === 'buy' ? 'Compra juego a la banca' : 'Vende juego a la banca'}
        subtitle={displayName}
      >
        <AmountPicker
          gameValue={gameValue}
          onConfirm={confirmBanca}
          onCancel={() => setBancaType(null)}
          confirmVariant={bancaType === 'buy' ? 'dangerOutline' : 'successOutline'}
        />
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    borderLeftWidth: 4,
    marginHorizontal: Spacing.md,
    marginVertical: Spacing.xs,
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  crown: {
    position: 'absolute',
    top: -8,
    right: -6,
    backgroundColor: Colors.background,
    borderRadius: Radius.pill,
    padding: 2,
  },
  left: { flex: 1 },
  name: {
    color: Colors.text,
    fontSize: FontSize.md,
    fontWeight: '600',
    marginBottom: 2,
  },
  balance: { fontSize: FontSize.xl, fontWeight: '800' },
  games: { fontSize: FontSize.sm, marginTop: 2 },
  buttons: { gap: 6 },
  btn: { minWidth: 104 },
});
