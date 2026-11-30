/**
 * Formato del archivo de backup (lógica pura, sin I/O).
 *
 * El backup guarda tal cual todos los valores de AsyncStorage cuyas claves
 * empiezan con `@timba:` (config, jugadores, partida activa, historial,
 * conteos de fichas, versión del historial). Así no depende de la forma
 * interna de cada store y las migraciones existentes siguen funcionando al
 * restaurar.
 */

export const BACKUP_KEY_PREFIX = '@timba:';
export const BACKUP_FORMAT_VERSION = 1;

export interface TimbaBackup {
  app: 'timba';
  formatVersion: number;
  exportedAt: number;
  data: Record<string, string>;
}

export interface BackupSummary {
  exportedAt: number;
  players: number;
  archivedSessions: number;
  hasActiveSession: boolean;
}

export function createBackup(entries: [string, string | null][], now: number = Date.now()): TimbaBackup {
  const data: Record<string, string> = {};
  for (const [key, value] of entries) {
    if (key.startsWith(BACKUP_KEY_PREFIX) && value != null) data[key] = value;
  }
  return { app: 'timba', formatVersion: BACKUP_FORMAT_VERSION, exportedAt: now, data };
}

/** Valida el texto de un archivo de backup. Lanza un Error con mensaje para el usuario. */
export function parseBackup(text: string): TimbaBackup {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('El archivo no es un JSON válido.');
  }
  const b = parsed as Partial<TimbaBackup> | null;
  if (!b || typeof b !== 'object' || b.app !== 'timba' || typeof b.data !== 'object' || b.data === null) {
    throw new Error('El archivo no es un backup de Timba.');
  }
  if (typeof b.formatVersion !== 'number' || b.formatVersion > BACKUP_FORMAT_VERSION) {
    throw new Error('El backup es de una versión más nueva de la app. Actualizá Timba e intentá de nuevo.');
  }
  for (const [key, value] of Object.entries(b.data)) {
    if (!key.startsWith(BACKUP_KEY_PREFIX) || typeof value !== 'string') {
      throw new Error('El backup tiene datos inválidos.');
    }
  }
  return {
    app: 'timba',
    formatVersion: b.formatVersion,
    exportedAt: typeof b.exportedAt === 'number' ? b.exportedAt : 0,
    data: b.data as Record<string, string>,
  };
}

const countArray = (raw: string | undefined) => {
  if (!raw) return 0;
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.length : 0;
  } catch {
    return 0;
  }
};

export function summarizeBackup(backup: TimbaBackup): BackupSummary {
  return {
    exportedAt: backup.exportedAt,
    players: countArray(backup.data['@timba:players']),
    archivedSessions: countArray(backup.data['@timba:history']),
    hasActiveSession: !!backup.data['@timba:session'],
  };
}
