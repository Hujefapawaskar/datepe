import type { PhotoMeasurements } from '../types';

/**
 * The measured numbers as [label, value] rows, ready to show.
 * The report screen and the PDF both use this, so they always say the same thing.
 */
export function measurementRows(m: PhotoMeasurements): [string, string][] {
  return [
    ['Size', `${m.width} × ${m.height} px`],
    ['Shape', `${describeShape(m.aspectRatio)} (width ÷ height = ${m.aspectRatio.toFixed(2)})`],
    ['Brightness', `${Math.round(m.brightness)} of 255 (darkest 5%: ${m.shadowLevel}, brightest 5%: ${m.highlightLevel})`],
    ['Contrast', `${Math.round(m.contrast)}`],
    ['Sharpness', `${Math.round(m.sharpness)} (higher is sharper)`],
    ['Taken', m.takenAt ? new Date(m.takenAt).toLocaleDateString() : 'Unknown (no date saved in the photo)'],
  ];
}

function describeShape(aspectRatio: number): string {
  if (aspectRatio < 0.9) return 'Portrait';
  if (aspectRatio <= 1.1) return 'Square';
  return 'Landscape';
}
