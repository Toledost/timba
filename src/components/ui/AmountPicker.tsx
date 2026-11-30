import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { formatCurrency, parsePositiveAmount } from '../../utils/currency';
import { Colors, Spacing, FontSize, Radius } from '../../theme';
import { Button, ButtonVariant } from './Button';

interface AmountPickerProps {
  gameValue: number;
  onConfirm: (amount: number) => void;
  onCancel: () => void;
  cancelLabel?: string;
  /** Estilo del botón "Confirmar monto". */
  confirmVariant?: ButtonVariant;
}

/**
 * "1 juego" o monto libre. Se usa para buy-in de un jugador que se suma y
 * para comprar/vender a la banca. El estado se reinicia solo porque el
 * contenido del Modal se desmonta al cerrarlo.
 */
export function AmountPicker({
  gameValue,
  onConfirm,
  onCancel,
  cancelLabel = 'Cancelar',
  confirmVariant = 'outline',
}: AmountPickerProps) {
  const [amountStr, setAmountStr] = useState('');
  const [error, setError] = useState('');

  const confirmAmount = () => {
    const val = parsePositiveAmount(amountStr);
    if (val === null) {
      setError('Ingresá un monto mayor a 0');
      return;
    }
    onConfirm(val);
  };

  return (
    <View>
      <Button
        variant="primary"
        icon="poker-chip"
        label={`1 juego (${formatCurrency(gameValue)})`}
        onPress={() => onConfirm(gameValue)}
      />

      <View style={styles.orRow}>
        <View style={styles.orLine} />
        <Text style={styles.orLabel}>o monto libre</Text>
        <View style={styles.orLine} />
      </View>

      <TextInput
        style={[styles.input, error ? styles.inputError : null]}
        value={amountStr}
        onChangeText={(v) => { setAmountStr(v); setError(''); }}
        keyboardType="decimal-pad"
        returnKeyType="done"
        onSubmitEditing={confirmAmount}
        placeholder={`Monto $ (1 juego = ${formatCurrency(gameValue)})`}
        placeholderTextColor={Colors.textSecondary}
      />
      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <Button variant={confirmVariant} label="Confirmar monto" onPress={confirmAmount} />
      <Button variant="ghost" label={cancelLabel} onPress={onCancel} style={{ marginTop: Spacing.xs }} />
    </View>
  );
}

const styles = StyleSheet.create({
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginVertical: Spacing.md,
  },
  orLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  orLabel: { color: Colors.textSecondary, fontSize: FontSize.xs },
  input: {
    backgroundColor: Colors.surfaceRaised,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm + 2,
    color: Colors.text,
    fontSize: FontSize.lg,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: Spacing.sm,
  },
  inputError: { borderColor: Colors.red },
  errorText: { color: Colors.red, fontSize: FontSize.xs, marginTop: -4, marginBottom: Spacing.sm },
});
