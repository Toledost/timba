import React, { useRef } from 'react';
import { Modal, View, Text, TouchableOpacity, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import { ArchivedSession } from '../types';
import { ResultCard } from './ResultCard';
import { shareViewAsImage, canShareImage } from '../utils/shareImage';
import { Colors, Spacing, FontSize } from '../theme';

interface Props {
  session: ArchivedSession | null;
  onClose: () => void;
}

/** Tarjeta de resultado de una partida, con opción de compartirla como imagen. */
export function ResultCardModal({ session, onClose }: Props) {
  const cardRef = useRef<View>(null);
  const { height } = useWindowDimensions();

  return (
    <Modal visible={!!session} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.sheet, { maxHeight: height * 0.85 }]}>
          <ScrollView style={{ flexGrow: 0, flexShrink: 1 }}>
            {session && (
              <View ref={cardRef} collapsable={false} style={{ backgroundColor: Colors.surface }}>
                <ResultCard session={session} />
              </View>
            )}
          </ScrollView>
          {canShareImage && (
            <TouchableOpacity
              style={styles.shareBtn}
              onPress={async () => {
                try {
                  await shareViewAsImage(cardRef, 'Compartir resultado');
                } catch (e) {
                  console.warn('No se pudo compartir la imagen', e);
                }
              }}
            >
              <Text style={styles.shareText}>📸 Compartir imagen</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeText}>Cerrar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: Spacing.md,
    width: '100%',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  shareBtn: {
    backgroundColor: Colors.blue,
    borderRadius: 10,
    marginTop: Spacing.sm,
    paddingVertical: 12,
    alignItems: 'center',
  },
  shareText: { color: Colors.white, fontSize: FontSize.sm, fontWeight: '700' },
  closeBtn: { paddingVertical: 12, alignItems: 'center' },
  closeText: { color: Colors.textSecondary, fontSize: FontSize.sm },
});
