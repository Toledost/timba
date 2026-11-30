import React from 'react';
import { TouchableOpacity, Text, StyleSheet, StyleProp, ViewStyle, View } from 'react-native';
import { Colors, FontSize, Radius, TOUCH_MIN } from '../../theme';
import { Icon, IconName } from './Icon';

export type ButtonVariant =
  | 'primary'        // azul lleno: acción principal
  | 'outline'        // azul con borde
  | 'danger'         // rojo lleno
  | 'dangerOutline'  // rojo con borde
  | 'successOutline' // verde con borde
  | 'ghost';         // solo texto gris (cancelar / volver)

interface ButtonProps {
  label?: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  disabled?: boolean;
  /** Más bajo, para usar dentro de cards. */
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const VARIANTS: Record<ButtonVariant, { bg: string; border: string; fg: string }> = {
  primary: { bg: Colors.blue, border: Colors.blue, fg: Colors.white },
  outline: { bg: Colors.surfaceRaised, border: Colors.blue, fg: Colors.blue },
  danger: { bg: Colors.red, border: Colors.red, fg: Colors.white },
  dangerOutline: { bg: Colors.redMuted, border: Colors.redBorder, fg: Colors.red },
  successOutline: { bg: Colors.greenMuted, border: Colors.greenBorder, fg: Colors.green },
  ghost: { bg: 'transparent', border: 'transparent', fg: Colors.textSecondary },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  compact = false,
  style,
  accessibilityLabel,
}: ButtonProps) {
  const v = VARIANTS[variant];
  const ghost = variant === 'ghost';
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.75}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      style={[
        styles.base,
        compact && styles.compact,
        ghost && styles.ghost,
        { backgroundColor: v.bg, borderColor: v.border },
        disabled && styles.disabled,
        style,
      ]}
    >
      <View style={styles.content}>
        {icon ? <Icon name={icon} size={compact ? 16 : 20} color={v.fg} /> : null}
        {label ? (
          <Text
            style={[styles.label, compact && styles.labelCompact, ghost && styles.labelGhost, { color: v.fg }]}
            numberOfLines={1}
          >
            {label}
          </Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: TOUCH_MIN + 4,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compact: {
    minHeight: TOUCH_MIN,
    paddingHorizontal: 10,
    borderRadius: Radius.sm + 2,
  },
  ghost: { minHeight: TOUCH_MIN },
  content: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { fontSize: FontSize.md, fontWeight: '700' },
  labelCompact: { fontSize: FontSize.sm },
  labelGhost: { fontSize: FontSize.sm, fontWeight: '500' },
  disabled: { opacity: 0.4 },
});
