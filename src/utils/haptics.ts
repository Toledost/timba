import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

/** Vibración corta de "listo" al registrar un movimiento. No hace nada en web. */
export function hapticSuccess(): void {
  if (Platform.OS === 'web') return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}
