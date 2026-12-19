import { useState } from 'react';

/**
 * Remembers how a PDF download is going, so a screen can show "Preparing PDF…" or an error.
 *
 * Usage:
 *   const pdf = usePdfDownload();
 *   pdf.start(() => downloadReportPdf(report, photoUri));
 *   pdf.busy   → true while the file is being made
 *   pdf.error  → a message to show if it failed, otherwise null
 */
export function usePdfDownload() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start(download: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await download();
    } catch (problem) {
      console.warn('PDF export failed:', problem); // the technical reason, for the browser console
      setError("We couldn't make the PDF. Check your internet connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, start };
}
