import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors, Spacing, FontSize, Radius } from '../theme';
import { Icon, IconName } from './ui/Icon';

interface Props {
  title: string;
  icon?: IconName;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

/** Tarjeta con encabezado que se pliega/despliega (secciones del Historial). */
export function CollapsibleSection({ title, icon, open, onToggle, children }: Props) {
  return (
    <View style={styles.section}>
      <TouchableOpacity
        style={styles.header}
        onPress={onToggle}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
      >
        <View style={styles.titleRow}>
          {icon ? <Icon name={icon} size={20} color={Colors.textSecondary} /> : null}
          <Text style={styles.title}>{title}</Text>
        </View>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={22} color={Colors.textSecondary} />
      </TouchableOpacity>
      {open && <View style={styles.body}>{children}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginHorizontal: Spacing.md,
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  title: { color: Colors.text, fontSize: FontSize.md, fontWeight: '700' },
  body: { borderTopWidth: 1, borderTopColor: Colors.border },
});
