import { shareTextFile } from './shareFile';
import { isoDate } from './tricountCsv';

export { buildTricountCsv, TRICOUNT_CURRENCY } from './tricountCsv';

/** Guarda el CSV y abre el diálogo de compartir (o lo descarga en web). */
export async function shareTricountCsv(csv: string, date: Date = new Date()): Promise<void> {
  await shareTextFile(
    csv,
    `timba-tricount-${isoDate(date)}.csv`,
    'text/csv',
    'Exportar a Tricount',
    'public.comma-separated-values-text',
  );
}
