import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet, LayoutChangeEvent } from 'react-native';
import { Colors, FontSize } from '../theme';

export interface LinePoint {
  value: number;
  /** Etiqueta corta del punto (ej. fecha), se muestra al seleccionarlo. */
  label: string;
  /** Texto extra del punto seleccionado (ej. resultado de esa partida). */
  detail?: string;
}

interface LineChartProps {
  points: LinePoint[];
  formatValue: (v: number) => string;
  height?: number;
  color?: string;
  accessibilityLabel?: string;
}

const PAD_X = 12;
const PAD_Y = 10;
const DOT = 8;
const HIT = 32;
const LINE = 2;

/**
 * Gráfico de línea de una sola serie hecho con Views (sin dependencias
 * nativas, funciona igual en Android, iOS y web). Tocar un punto muestra su
 * valor arriba del gráfico; por defecto queda seleccionado el último.
 * Incluye la línea de $0 como referencia.
 */
export function LineChart({
  points,
  formatValue,
  height = 140,
  color = Colors.blue,
  accessibilityLabel,
}: LineChartProps) {
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);

  if (points.length === 0) return null;

  const active = selected !== null && selected < points.length ? selected : points.length - 1;
  const values = points.map((p) => p.value);
  let min = Math.min(0, ...values);
  let max = Math.max(0, ...values);
  if (min === max) { min -= 1; max += 1; }

  const innerW = Math.max(0, width - PAD_X * 2);
  const innerH = height - PAD_Y * 2;
  const x = (i: number) => PAD_X + (points.length === 1 ? innerW / 2 : (innerW * i) / (points.length - 1));
  const y = (v: number) => PAD_Y + ((max - v) / (max - min)) * innerH;
  const zeroY = y(0);

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const point = points[active];

  return (
    <View accessible accessibilityLabel={accessibilityLabel}>
      <View style={styles.readout}>
        <Text style={styles.readoutValue}>{formatValue(point.value)}</Text>
        <Text style={styles.readoutLabel} numberOfLines={1}>
          {point.label}{point.detail ? ` · ${point.detail}` : ''}
        </Text>
      </View>

      <View style={[styles.plot, { height }]} onLayout={onLayout}>
        {/* Escala: máximo y mínimo */}
        <Text style={[styles.axisLabel, { top: 0 }]}>{formatValue(max)}</Text>
        <Text style={[styles.axisLabel, { bottom: 0 }]}>{formatValue(min)}</Text>

        {/* Línea de $0 */}
        <View style={[styles.zeroLine, { top: zeroY }]} />

        {width > 0 && (
          <>
            {/* Guía vertical del punto seleccionado */}
            <View style={[styles.guide, { left: x(active), height }]} />

            {/* Segmentos */}
            {points.slice(1).map((p, i) => {
              const x1 = x(i), y1 = y(points[i].value);
              const x2 = x(i + 1), y2 = y(p.value);
              const len = Math.hypot(x2 - x1, y2 - y1);
              const angle = Math.atan2(y2 - y1, x2 - x1);
              return (
                <View
                  key={`s${i}`}
                  style={{
                    position: 'absolute',
                    left: (x1 + x2) / 2 - len / 2,
                    top: (y1 + y2) / 2 - LINE / 2,
                    width: len,
                    height: LINE,
                    borderRadius: LINE / 2,
                    backgroundColor: color,
                    transform: [{ rotate: `${angle}rad` }],
                  }}
                />
              );
            })}

            {/* Puntos (con área táctil más grande que el punto) */}
            {points.map((p, i) => {
              const isActive = i === active;
              const size = isActive ? DOT + 4 : DOT;
              return (
                <Pressable
                  key={`p${i}`}
                  onPress={() => setSelected(i)}
                  hitSlop={4}
                  style={[styles.hit, { left: x(i) - HIT / 2, top: y(p.value) - HIT / 2 }]}
                  accessibilityLabel={`${p.label}: ${formatValue(p.value)}`}
                >
                  <View
                    style={{
                      width: size,
                      height: size,
                      borderRadius: size / 2,
                      backgroundColor: color,
                      borderWidth: 2,
                      borderColor: isActive ? Colors.text : Colors.surface,
                    }}
                  />
                </Pressable>
              );
            })}
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  readout: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginBottom: 6,
  },
  readoutValue: {
    color: Colors.text,
    fontSize: FontSize.md,
    fontWeight: '800',
  },
  readoutLabel: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    flexShrink: 1,
  },
  plot: {
    position: 'relative',
    backgroundColor: Colors.surfaceRaised,
    borderRadius: 8,
    overflow: 'hidden',
  },
  axisLabel: {
    position: 'absolute',
    left: 6,
    color: Colors.textSecondary,
    fontSize: 10,
    opacity: 0.8,
  },
  zeroLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: Colors.border,
  },
  guide: {
    position: 'absolute',
    top: 0,
    width: 1,
    backgroundColor: Colors.border,
  },
  hit: {
    position: 'absolute',
    width: HIT,
    height: HIT,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
