import { pdf } from '@react-pdf/renderer';
import type { CompareReport, PhotoReport } from '../types';
import { ComparePdf } from './ComparePdf';
import type { PdfPhoto } from './photoForPdf';
import { ReportPdf } from './ReportPdf';

/**
 * Turns a report into a PDF file with react-pdf. (A "Blob" is a file kept in the browser's memory.)
 *
 * react-pdf is a big library. This file, and everything it imports, is only downloaded when someone
 * presses "Download PDF": exportPdf.web.ts loads it with import('./makePdf').
 */

export function reportPdfBlob(report: PhotoReport, photo: PdfPhoto): Promise<Blob> {
  return pdf(<ReportPdf report={report} photo={photo} date={new Date()} />).toBlob();
}

export function comparePdfBlob(result: CompareReport, photos: PdfPhoto[]): Promise<Blob> {
  return pdf(<ComparePdf result={result} photos={photos} date={new Date()} />).toBlob();
}
