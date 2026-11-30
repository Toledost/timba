import React, { useState, useCallback, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Player, SessionPlayer } from '../types';
import { formatCurrency, parsePositiveAmount } from '../utils/currency';
import { Colors, Spacing, FontSize } from '../theme';

interface TransactionModalProps {
  visible: boolean;
  players: SessionPlayer[];
  playerMap: Record<string, Player>;
  gameValue: number;
  initialFromId?: string;
  initialToId?: string;
  /** Al editar un movimiento: monto en $ y nota originales. */
  initialAmount?: number;
  initialNote?: string;
  title?: string;
  onClose: () => void;
  onConfirm: (fromId: string, toId: string, amount: number, note?: string) => void;
}

export function TransactionModal({
  visible,
  players,
  playerMap,
  gameValue,
  initialFromId,
  initialToId,
  initialAmount,
  initialNote,
  title = 'Nueva Transacción',
  onClose,
  onConfirm,
}: TransactionModalProps) {
  const [fromId, setFromId] = useState<string>(initialFromId ?? '');
  const [toId, setToId] = useState<string>(initialToId ?? '');
  const [amountStr, setAmountStr] = useState<string>('1');
  const [note, setNote] = useState<string>('');
  const [useGames, setUseGames] = useState(true);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!confirmed) return;
    const t = setTimeout(() => setConfirmed(false), 1500);
    return () => clearTimeout(t);
  }, [confirmed]);

  // Al abrir, el formulario arranca con los valores iniciales (tarjeta tocada
  // o movimiento a editar). Antes solo se tomaban al montar el componente.
  const reset = useCallback(() => {
    setFromId(initialFromId ?? '');
    setToId(initialToId ?? '');
    setAmountStr(initialAmount !== undefined ? String(initialAmount).replace('.', ',') : '1');
    setNote(initialNote ?? '');
    setUseGames(initialAmount === undefined);
    setError('');
  }, [initialFromId, initialToId, initialAmount, initialNote]);

  useEffect(() => {
    if (visible) reset();
  }, [visible, reset]);

  useEffect(() => {
    setError('');
  }, [fromId, toId, amountStr, useGames]);

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleConfirm = () => {
    if (!toId) return setError('Elegí quién vende');
    if (!fromId) return setError('Elegí quién compra');
    if (fromId === toId) return setError('Quien compra y quien vende no pueden ser el mismo jugador');

    const value = parsePositiveAmount(amountStr);
    if (value === null) {
      return setError(useGames ? 'Ingresá un número de juegos mayor a 0' : 'Ingresá un monto mayor a 0');
    }
    const amount = useGames ? value * gameValue : value;

    setError('');
    onConfirm(fromId, toId, amount, note.trim() || undefined);
    setConfirmed(true);
    setAmountStr('1');
    setNote('');
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <TouchableOpacity onPress={handleClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Text style={styles.closeBtn}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {/* TO selector — vendedor arriba */}
            <Text style={styles.sectionLabel}>VENDE (cancela deuda)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.playerScroll}>
              {players.map((sp) => {
                const p = playerMap[sp.playerId];
                if (!p) return null;
                const selected = toId === sp.playerId;
                return (
                  <TouchableOpacity
                    key={sp.playerId}
                    style={[styles.playerChip, selected && styles.playerChipToSelected]}
                    onPress={() => setToId(sp.playerId)}
                  >
                    <Text style={[styles.playerChipText, selected && styles.playerChipTextSelected]}>
                      {p.alias || p.name}
                    </Text>
                    <Text style={[styles.playerChipBalance, { color: sp.balance >= 0 ? Colors.green : Colors.red }]}>
                      {formatCurrency(sp.balance)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* FROM selector — comprador abajo */}
            <Text style={styles.sectionLabel}>COMPRA (aumenta deuda)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.playerScroll}>
              {players.map((sp) => {
                const p = playerMap[sp.playerId];
                if (!p) return null;
                const selected = fromId === sp.playerId;
                return (
                  <TouchableOpacity
                    key={sp.playerId}
                    style={[styles.playerChip, selected && styles.playerChipFromSelected]}
                    onPress={() => setFromId(sp.playerId)}
                  >
                    <Text style={[styles.playerChipText, selected && styles.playerChipTextSelected]}>
                      {p.alias || p.name}
                    </Text>
                    <Text style={[styles.playerChipBalance, { color: sp.balance >= 0 ? Colors.green : Colors.red }]}>
                      {formatCurrency(sp.balance)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Amount type toggle */}
            <Text style={styles.sectionLabel}>TIPO DE MONTO</Text>
            <View style={styles.toggle}>
              <TouchableOpacity
                style={[styles.toggleBtn, useGames && styles.toggleBtnActive]}
                onPress={() => { setUseGames(true); setAmountStr(''); }}
              >
                <Text style={[styles.toggleBtnText, useGames && styles.toggleBtnTextActive]}>
                  Juegos ({formatCurrency(gameValue)})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.toggleBtn, !useGames && styles.toggleBtnActive]}
                onPress={() => { setUseGames(false); setAmountStr(''); }}
              >
                <Text style={[styles.toggleBtnText, !useGames && styles.toggleBtnTextActive]}>
                  Monto $
                </Text>
              </TouchableOpacity>
            </View>

            {/* Amount input */}
            <View style={styles.inputRow}>
              <Text style={styles.inputPrefix}>{useGames ? 'Juegos' : '$'}</Text>
              <TextInput
                style={styles.input}
                value={amountStr}
                onChangeText={setAmountStr}
                keyboardType="decimal-pad"
                placeholder={useGames ? '1' : String(gameValue)}
                placeholderTextColor={Colors.textSecondary}
              />
            </View>
            {(() => {
              const value = parsePositiveAmount(amountStr);
              return value === null ? null : (
                <Text style={styles.amountPreview}>
                  = {formatCurrency(useGames ? value * gameValue : value)}
                </Text>
              );
            })()}

            {/* Note */}
            <Text style={styles.sectionLabel}>NOTA (opcional)</Text>
            <TextInput
              style={[styles.input, styles.noteInput]}
              value={note}
              onChangeText={setNote}
              placeholder="Ej: buy-in, rebuy..."
              placeholderTextColor={Colors.textSecondary}
              maxLength={80}
            />

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            {/* Confirm */}
            <TouchableOpacity
              style={[styles.confirmBtn, confirmed && styles.confirmBtnDone]}
              onPress={handleConfirm}
            >
              <Text style={styles.confirmBtnText}>
                {confirmed ? '✓ Registrado' : 'Registrar Transacción'}
              </Text>
            </TouchableOpacity>

            <View style={{ height: 24 }} />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    maxHeight: '90%',
    paddingTop: 16,
    paddingHorizontal: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.lg,
    fontWeight: '700',
  },
  closeBtn: {
    color: Colors.textSecondary,
    fontSize: FontSize.lg,
    padding: 4,
  },
  sectionLabel: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: '600',
    letterSpacing: 1,
    marginTop: 16,
    marginBottom: 8,
  },
  playerScroll: {
    marginBottom: 4,
  },
  playerChip: {
    backgroundColor: Colors.surfaceRaised,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    alignItems: 'center',
  },
  playerChipFromSelected: {
    borderColor: Colors.red,
    backgroundColor: '#3a1a1a',
  },
  playerChipToSelected: {
    borderColor: Colors.green,
    backgroundColor: '#1a3a1a',
  },
  playerChipText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '600',
  },
  playerChipTextSelected: {
    color: Colors.text,
  },
  playerChipBalance: {
    fontSize: FontSize.xs,
    marginTop: 2,
  },
  toggle: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceRaised,
    borderRadius: 8,
    padding: 3,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 6,
  },
  toggleBtnActive: {
    backgroundColor: Colors.blue,
  },
  toggleBtnText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '600',
  },
  toggleBtnTextActive: {
    color: Colors.white,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    gap: 8,
  },
  inputPrefix: {
    color: Colors.textSecondary,
    fontSize: FontSize.md,
    fontWeight: '600',
    minWidth: 44,
  },
  input: {
    flex: 1,
    backgroundColor: Colors.surfaceRaised,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    color: Colors.text,
    fontSize: FontSize.lg,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  noteInput: {
    marginTop: 0,
    flex: 0,
  },
  amountPreview: {
    color: Colors.blue,
    fontSize: FontSize.sm,
    marginTop: 4,
    marginLeft: 52,
  },
  confirmBtn: {
    backgroundColor: Colors.blue,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 20,
  },
  confirmBtnText: {
    color: Colors.white,
    fontSize: FontSize.md,
    fontWeight: '700',
  },
  confirmBtnDone: {
    backgroundColor: Colors.green,
  },
  errorText: {
    color: Colors.red,
    fontSize: FontSize.sm,
    marginTop: 16,
    marginBottom: -8,
    textAlign: 'center',
  },
});
