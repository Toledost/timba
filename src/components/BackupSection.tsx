import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet, ActivityIndicator } from 'react-native';
import { useConfigStore, usePlayersStore, useSessionStore, useHistoryStore } from '../store';
import { exportBackup, pickBackup, restoreBackup } from '../utils/backup';
import { TimbaBackup, summarizeBackup } from '../utils/backupFormat';
import { formatDateTime } from '../utils/currency';
import { Colors, Spacing, FontSize } from '../theme';

type Status = { kind: 'ok' | 'error'; text: string } | null;

export function BackupSection() {
  const loadConfig = useConfigStore((s) => s.loadConfig);
  const loadPlayers = usePlayersStore((s) => s.loadPlayers);
  const loadSession = useSessionStore((s) => s.loadSession);
  const loadHistory = useHistoryStore((s) => s.loadHistory);

  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const [pending, setPending] = useState<TimbaBackup | null>(null);

  const onExport = async () => {
    setBusy(true);
    setStatus(null);
    try {
      await exportBackup();
    } catch (e) {
      setStatus({ kind: 'error', text: 'No se pudo exportar el backup.' });
      console.warn('Backup export failed', e);
    }
    setBusy(false);
  };

  const onPick = async () => {
    setStatus(null);
    try {
      const backup = await pickBackup();
      if (backup) setPending(backup);
    } catch (e) {
      setStatus({ kind: 'error', text: e instanceof Error ? e.message : 'No se pudo leer el archivo.' });
    }
  };

  const onConfirmRestore = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      await restoreBackup(pending);
      await Promise.all([loadConfig(), loadPlayers(), loadSession(), loadHistory()]);
      setStatus({ kind: 'ok', text: '✓ Backup restaurado' });
    } catch (e) {
      setStatus({ kind: 'error', text: 'No se pudo restaurar el backup.' });
      console.warn('Backup restore failed', e);
    }
    setPending(null);
    setBusy(false);
  };

  const summary = pending ? summarizeBackup(pending) : null;

  return (
    <View style={styles.section}>
      <Text style={styles.title}>BACKUP</Text>
      <Text style={styles.hint}>
        Guardá un archivo con jugadores, configuración y todas las partidas para no perderlos si cambiás de celular.
      </Text>

      <View style={styles.row}>
        <TouchableOpacity style={[styles.btn, styles.btnPrimary]} onPress={onExport} disabled={busy}>
          <Text style={styles.btnPrimaryText}>⬆ Exportar backup</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.btn} onPress={onPick} disabled={busy}>
          <Text style={styles.btnText}>⬇ Restaurar</Text>
        </TouchableOpacity>
      </View>

      {busy && <ActivityIndicator color={Colors.blue} style={{ marginTop: Spacing.sm }} />}
      {status && (
        <Text style={[styles.status, { color: status.kind === 'ok' ? Colors.green : Colors.red }]}>
          {status.text}
        </Text>
      )}

      <Modal visible={!!pending} transparent animationType="fade" onRequestClose={() => setPending(null)}>
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>¿Restaurar backup?</Text>
            {summary && (
              <Text style={styles.sheetText}>
                {summary.exportedAt ? `Backup del ${formatDateTime(summary.exportedAt)}\n` : ''}
                {summary.players} jugador{summary.players !== 1 ? 'es' : ''} · {summary.archivedSessions} partida{summary.archivedSessions !== 1 ? 's' : ''}
                {summary.hasActiveSession ? ' · con partida en curso' : ''}
              </Text>
            )}
            <Text style={styles.sheetWarn}>
              Esto reemplaza TODOS los datos actuales de la app (incluida la partida en curso, si hay una).
            </Text>
            <TouchableOpacity style={styles.confirmBtn} onPress={onConfirmRestore} disabled={busy}>
              <Text style={styles.confirmText}>Restaurar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setPending(null)}>
              <Text style={styles.cancelText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    margin: Spacing.md,
    padding: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  title: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 6,
  },
  hint: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    marginBottom: Spacing.md,
    lineHeight: 18,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  btn: {
    flex: 1,
    backgroundColor: Colors.surfaceRaised,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  btnPrimary: {
    backgroundColor: Colors.blue,
    borderColor: Colors.blue,
  },
  btnText: {
    color: Colors.text,
    fontSize: FontSize.sm,
    fontWeight: '700',
  },
  btnPrimaryText: {
    color: Colors.white,
    fontSize: FontSize.sm,
    fontWeight: '700',
  },
  status: {
    marginTop: Spacing.sm,
    fontSize: FontSize.sm,
    fontWeight: '600',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    padding: Spacing.md,
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sheetTitle: {
    color: Colors.text,
    fontSize: FontSize.lg,
    fontWeight: '700',
    marginBottom: 6,
  },
  sheetText: {
    color: Colors.text,
    fontSize: FontSize.sm,
    marginBottom: Spacing.sm,
    lineHeight: 20,
  },
  sheetWarn: {
    color: Colors.yellow,
    fontSize: FontSize.sm,
    marginBottom: Spacing.md,
    lineHeight: 18,
  },
  confirmBtn: {
    backgroundColor: Colors.red,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
  },
  confirmText: {
    color: Colors.white,
    fontSize: FontSize.md,
    fontWeight: '700',
  },
  cancelBtn: {
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  cancelText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
  },
});
