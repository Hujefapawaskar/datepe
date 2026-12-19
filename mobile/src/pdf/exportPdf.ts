import type { CompareReport, PhotoReport } from '../types';

/**
 * PDF EXPORT, PHONE-APP VERSION (iPhone and Android, e.g. in Expo Go).
 *
 * The PDF is made with react-pdf, and react-pdf only runs in a web browser, not in React Native.
 * So there are two files with the same exports, and the bundler picks one by its name:
 * the website gets exportPdf.web.ts, the phone app gets this file. react-pdf never ends up in the app.
 *
 * In the phone app `canExportPdf` is false: the screens hide the "Download PDF" button,
 * and "Share report" still shares the report as text.
 */
export const canExportPdf: boolean = false;

export async function downloadReportPdf(report: PhotoReport, photoUri: string): Promise<void> {
  throw new Error('PDF export is only available on the website.');
}

export async function downloadComparePdf(result: CompareReport, photoUris: string[]): Promise<void> {
  throw new Error('PDF export is only available on the website.');
}
