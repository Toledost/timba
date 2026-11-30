import { RefObject } from 'react';
import { Platform, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';

/** Disponible en Android/iOS (react-native-view-shot) y en web (html2canvas). */
export const canShareImage = true;

/**
 * Saca una captura PNG de la vista y la comparte.
 * - Nativo: abre el menú de compartir del sistema.
 * - Web: usa el menú de compartir del navegador si soporta archivos
 *   (ej. Chrome en Android); si no, descarga el PNG.
 */
export async function shareViewAsImage(
  ref: RefObject<View>,
  dialogTitle: string,
  fileName = 'timba-resultado.png',
): Promise<void> {
  if (Platform.OS === 'web') {
    await shareViewAsImageWeb(ref, dialogTitle, fileName);
    return;
  }
  const uri = await captureRef(ref, { format: 'png', quality: 1, result: 'tmpfile' });
  await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle, UTI: 'public.png' });
}

async function shareViewAsImageWeb(ref: RefObject<View>, title: string, fileName: string) {
  // En react-native-web la ref de un View es el elemento del DOM.
  const node = ref.current as unknown as HTMLElement | null;
  if (!node) throw new Error('No se encontró la tarjeta para capturar');

  // require dentro de la función: html2canvas solo se carga en web.
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const html2canvas: typeof import('html2canvas').default = require('html2canvas').default;
  const canvas = await html2canvas(node, { backgroundColor: null, scale: 2, useCORS: true });
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('No se pudo generar la imagen');

  const file = new File([blob], fileName, { type: 'image/png' });
  if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return;
    } catch (e) {
      // El usuario cerró el menú de compartir: no hacer nada.
      if (e instanceof DOMException && e.name === 'AbortError') return;
      // Otro error: seguimos y descargamos el archivo.
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}
