import React, { useEffect, useRef } from 'react';
import { Animated, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Colors, Spacing, FontSize, Radius } from '../../theme';
import { Icon } from './Icon';

export interface ToastData {
  /** Cambia en cada aviso nuevo (reinicia el temporizador). */
  key: string;
  message: string;
  actionLabel?: string;
}

interface ToastProps {
  toast: ToastData | null;
  onAction?: () => void;
  onHide: () => void;
  durationMs?: number;
}

const USE_NATIVE = Platform.OS !== 'web';

/** Aviso flotante con acción opcional (p. ej. "Deshacer"). Se oculta solo. */
export function Toast({ toast, onAction, onHide, durationMs = 4000 }: ToastProps) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!toast) return;
    anim.setValue(0);
    Animated.timing(anim, { toValue: 1, duration: 180, useNativeDriver: USE_NATIVE }).start();
    const t = setTimeout(() => {
      Animated.timing(anim, { toValue: 0, duration: 180, useNativeDriver: USE_NATIVE }).start(() => onHide());
    }, durationMs);
    return () => clearTimeout(t);
    // onHide no va en las deps: solo reinicia con un aviso nuevo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast?.key, durationMs, anim]);

  if (!toast) return null;

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.wrap,
        {
          opacity: anim,
          transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
        },
      ]}
    >
      <Animated.View style={styles.toast} accessibilityLiveRegion="polite">
        <Icon name="check-circle" size={18} color={Colors.green} />
        <Text style={styles.message} numberOfLines={2}>{toast.message}</Text>
        {toast.actionLabel && onAction ? (
          <TouchableOpacity
            onPress={onAction}
            style={styles.action}
            hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
          >
            <Icon name="undo" size={16} color={Colors.blue} />
            <Text style={styles.actionText}>{toast.actionLabel}</Text>
          </TouchableOpacity>
        ) : null}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: Spacing.md,
    right: Spacing.md,
    bottom: 88,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surfaceRaised,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    paddingVertical: 12,
    paddingHorizontal: 14,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  message: { flex: 1, color: Colors.text, fontSize: FontSize.sm },
  action: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actionText: { color: Colors.blue, fontSize: FontSize.sm, fontWeight: '700' },
});
