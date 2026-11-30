import React, { useEffect, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Pressable,
} from 'react-native';
import { Colors, Spacing, FontSize, Radius } from '../../theme';
import { Icon } from './Icon';

interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  /** Color del subtítulo (p. ej. amarillo para avisos). */
  subtitleColor?: string;
  /** Contenido a la derecha del subtítulo (p. ej. "Todos"). */
  subtitleRight?: React.ReactNode;
  /** Altura máxima del sheet (por defecto 90%). */
  maxHeight?: `${number}%` | number;
  children: React.ReactNode;
}

const USE_NATIVE = Platform.OS !== 'web';

/**
 * Hoja inferior común a todos los modales: el fondo aparece con fade y el
 * sheet sube con una animación propia. Incluye la barrita (handle), el título
 * con botón de cerrar y `KeyboardAvoidingView` para los inputs.
 */
export function BottomSheet({
  visible,
  onClose,
  title,
  subtitle,
  subtitleColor,
  subtitleRight,
  maxHeight = '90%',
  children,
}: BottomSheetProps) {
  const translateY = useRef(new Animated.Value(400)).current;

  useEffect(() => {
    if (!visible) return;
    translateY.setValue(400);
    Animated.spring(translateY, {
      toValue: 0,
      useNativeDriver: USE_NATIVE,
      damping: 22,
      stiffness: 220,
      mass: 0.9,
    }).start();
  }, [visible, translateY]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Cerrar" />
        <Animated.View style={[styles.sheet, { maxHeight, transform: [{ translateY }] }]}>
          <View style={styles.handle} />
          {title ? (
            <View style={styles.header}>
              <Text style={styles.title} numberOfLines={2}>{title}</Text>
              <TouchableOpacity
                onPress={onClose}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityLabel="Cerrar"
              >
                <Icon name="close" size={22} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>
          ) : null}
          {subtitle || subtitleRight ? (
            <View style={styles.subtitleRow}>
              <Text style={[styles.subtitle, subtitleColor ? { color: subtitleColor } : null]}>
                {subtitle}
              </Text>
              {subtitleRight}
            </View>
          ) : null}
          {children}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.sheet,
    borderTopRightRadius: Radius.sheet,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: 32,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    marginBottom: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: 4,
  },
  title: {
    flex: 1,
    color: Colors.text,
    fontSize: FontSize.lg,
    fontWeight: '700',
  },
  subtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  subtitle: {
    flex: 1,
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
  },
});
