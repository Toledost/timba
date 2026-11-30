import React from 'react';
import { Modal, View, Text, StyleSheet } from 'react-native';
import { Colors, Spacing, FontSize, Radius } from '../theme';
import { Button } from './ui/Button';

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message?: string;
  /** Sin `confirmLabel` el diálogo solo muestra el botón de cancelar (aviso). */
  confirmLabel?: string;
  cancelLabel?: string;
  /** danger = rojo (borrar/terminar), primary = azul. */
  tone?: 'danger' | 'primary';
  /** Texto del mensaje en amarillo (advertencia). */
  warning?: boolean;
  onConfirm?: () => void;
  onCancel: () => void;
}

/**
 * Diálogo centrado de confirmación. Reemplaza a `Alert.alert`, que no
 * funciona en web.
 */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancelar',
  tone = 'danger',
  warning = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <Text style={styles.title}>{title}</Text>
          {message ? <Text style={[styles.message, warning && styles.warning]}>{message}</Text> : null}
          {confirmLabel && onConfirm ? (
            <Button
              variant={tone === 'danger' ? 'danger' : 'primary'}
              label={confirmLabel}
              onPress={onConfirm}
              style={styles.confirmBtn}
            />
          ) : null}
          <Button variant="ghost" label={cancelLabel} onPress={onCancel} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    maxWidth: 440,
    padding: Spacing.md,
    width: '100%',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.lg,
    fontWeight: '700',
    marginBottom: 6,
  },
  message: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    marginBottom: Spacing.md,
    lineHeight: 20,
  },
  warning: {
    color: Colors.yellow,
  },
  confirmBtn: {
    marginBottom: Spacing.xs,
  },
});
