import { RefObject } from 'react';
import { Platform, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';

/** react-native-view-shot no soporta web. */
export const canShareImage = Platform.OS !== 'web';

/** Saca una captura PNG de la vista y abre el menú de compartir. */
export async function shareViewAsImage(ref: RefObject<View>, dialogTitle: string): Promise<void> {
  const uri = await captureRef(ref, { format: 'png', quality: 1, result: 'tmpfile' });
  await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle, UTI: 'public.png' });
}
