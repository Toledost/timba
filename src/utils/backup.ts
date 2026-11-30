import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { BACKUP_KEY_PREFIX, TimbaBackup, createBackup, parseBackup } from './backupFormat';
import { shareTextFile } from './shareFile';
import { isoDate } from './tricountCsv';

/** Junta todos los datos de Timba y abre el menú de compartir con el JSON. */
export async function exportBackup(): Promise<void> {
  const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(BACKUP_KEY_PREFIX));
  const entries = await AsyncStorage.multiGet(keys);
  const backup = createBackup(entries as [string, string | null][]);
  await shareTextFile(
    JSON.stringify(backup),
    `timba-backup-${isoDate(new Date())}.json`,
    'application/json',
    'Guardar backup de Timba',
    'public.json',
  );
}

/**
 * Abre el selector de archivos y devuelve el backup validado,
 * o null si el usuario canceló. Lanza Error si el archivo no es válido.
 */
export async function pickBackup(): Promise<TimbaBackup | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain', '*/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled || !result.assets?.length) return null;

  const asset = result.assets[0];
  const text = Platform.OS === 'web'
    ? await (asset.file ? asset.file.text() : fetch(asset.uri).then((r) => r.text()))
    : await FileSystem.readAsStringAsync(asset.uri, { encoding: FileSystem.EncodingType.UTF8 });

  return parseBackup(text);
}

/**
 * Reemplaza TODOS los datos de Timba por los del backup.
 * Después hay que recargar los stores (loadConfig, loadPlayers, ...).
 */
export async function restoreBackup(backup: TimbaBackup): Promise<void> {
  const current = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(BACKUP_KEY_PREFIX));
  if (current.length > 0) await AsyncStorage.multiRemove(current);
  const entries = Object.entries(backup.data);
  if (entries.length > 0) await AsyncStorage.multiSet(entries);
}
