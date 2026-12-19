import type { CompareReport, PhotoReport } from '../types';
import { photoForPdf } from './photoForPdf';

/**
 * PDF EXPORT, WEB VERSION. The website loads this file; the phone app loads exportPdf.ts instead.
 * (The bundler picks ".web.ts" for the web by itself. Both files export the same names.)
 *
 * What happens when you press "Download PDF":
 * 1. the photo is turned into a JPEG the PDF can show (photoForPdf.ts);
 * 2. the PDF code is downloaded, the first time only (makePdf.tsx with react-pdf, about 1.5 MB);
 * 3. the PDF is built in the browser. Nothing is sent to a server;
 * 4. the browser saves it as a file.
 */

/** The screens show the "Download PDF" button only when this is true. */
export const canExportPdf: boolean = true;

/** Saves the report for one photo as "DatePe-photo-report-2026-12-19.pdf". */
export async function downloadReportPdf(report: PhotoReport, photoUri: string): Promise<void> {
  const photo = await photoForPdf(photoUri);
  const { reportPdfBlob } = await import('./makePdf');
  saveFile(await reportPdfBlob(report, photo), `DatePe-photo-report-${today()}.pdf`);
}

/**
 * Saves a comparison as "DatePe-photo-comparison-2026-12-19.pdf".
 * `photoUris` are the photos in the order they were added, so photoUris[0] is "Photo 1".
 */
export async function downloadComparePdf(result: CompareReport, photoUris: string[]): Promise<void> {
  const photos = await Promise.all(photoUris.map(photoForPdf));
  const { comparePdfBlob } = await import('./makePdf');
  saveFile(await comparePdfBlob(result, photos), `DatePe-photo-comparison-${today()}.pdf`);
}

/** Today's date as YYYY-MM-DD, for the file name. */
function today(): string {
  const now = new Date();
  const twoDigits = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${twoDigits(now.getMonth() + 1)}-${twoDigits(now.getDate())}`;
}

/**
 * Hands the finished file to the browser, by clicking a hidden <a download> link for the user.
 * - Computers and Android phones save it to Downloads.
 * - iPhones ask "Do you want to download…?" first.
 * - A browser that does not know the `download` attribute opens the PDF in a new tab instead.
 */
function saveFile(file: Blob, fileName: string): void {
  const url = URL.createObjectURL(file); // a temporary address for the file in memory
  const link = document.createElement('a');
  link.href = url;
  if ('download' in HTMLAnchorElement.prototype) link.download = fileName;
  else link.target = '_blank';

  document.body.appendChild(link);
  link.click();
  link.remove();

  // Free the memory later. Not at once: a slow phone may still be reading the file.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
