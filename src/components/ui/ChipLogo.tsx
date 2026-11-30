import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../../theme';

interface ChipLogoProps {
  size?: number;
}

const STRIPES = 8;

/** Ficha de póker dibujada con Views (sin imágenes): logo de la pantalla vacía. */
export function ChipLogo({ size = 112 }: ChipLogoProps) {
  const stripeW = size * 0.12;
  const stripeH = size * 0.16;
  const inner = size * 0.66;
  return (
    <View
      style={[styles.outer, { width: size, height: size, borderRadius: size / 2 }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {Array.from({ length: STRIPES }, (_, i) => (
        <View
          key={i}
          style={[StyleSheet.absoluteFill, { alignItems: 'center', transform: [{ rotate: `${(360 / STRIPES) * i}deg` }] }]}
        >
          <View style={{ width: stripeW, height: stripeH, backgroundColor: Colors.text, borderRadius: 2 }} />
        </View>
      ))}
      <View
        style={[
          styles.inner,
          { width: inner, height: inner, borderRadius: inner / 2, borderWidth: Math.max(2, size * 0.025) },
        ]}
      >
        <Text style={[styles.suit, { fontSize: inner * 0.5, lineHeight: inner * 0.62 }]}>♠</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    backgroundColor: Colors.felt,
    borderWidth: 3,
    borderColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  inner: {
    backgroundColor: Colors.background,
    borderColor: Colors.accent,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  suit: { color: Colors.accent, fontWeight: '700' },
});
