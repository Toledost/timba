import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { AvatarColors, Colors } from '../../theme';

/** Hash simple y estable: el mismo id siempre da el mismo color. */
export function avatarColor(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return AvatarColors[Math.abs(h) % AvatarColors.length];
}

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

interface AvatarProps {
  id: string;
  name: string;
  size?: number;
}

export function Avatar({ id, name, size = 40 }: AvatarProps) {
  const color = avatarColor(id);
  return (
    <View
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color + '26', // ~15% de opacidad
          borderColor: color,
        },
      ]}
    >
      <Text style={[styles.text, { color, fontSize: size * 0.38 }]}>{initials(name)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  text: { fontWeight: '800', color: Colors.text },
});
