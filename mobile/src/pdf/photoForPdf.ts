/** A photo that is ready for the PDF: a JPEG written as a "data:" link, and its size in pixels. */
export type PdfPhoto = { src: string; width: number; height: number };

/** The longest side of the photo inside the PDF, in pixels. Sharp enough for print, small enough for a light file. */
const MAX_SIDE = 1000;

/**
 * Gets a photo ready for the PDF. (Web only: it uses the browser's <img> and <canvas>.)
 *
 * Why: react-pdf can only draw JPG and PNG files, but the chosen photo may be a WEBP, and its address
 * may be a temporary "blob:" link. So every photo is drawn onto a canvas and saved again as a JPEG.
 * The photo keeps its shape; it only gets smaller if it is very large.
 */
export async function photoForPdf(uri: string): Promise<PdfPhoto> {
  const image = await loadImage(uri);
  const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.round(image.naturalWidth * scale);
  const height = Math.round(image.naturalHeight * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser could not prepare the photo for the PDF.');

  context.fillStyle = '#FFFFFF'; // a JPEG has no see-through pixels, so those of a PNG turn white, not black
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height); // same shape as the original, so nothing is stretched
  return { src: canvas.toDataURL('image/jpeg', 0.85), width, height };
}

/** Loads the photo into an <img> element that is never shown on the page. */
function loadImage(uri: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = document.createElement('img');
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('The photo could not be read for the PDF.'));
    image.src = uri;
  });
}

/** The biggest size that fits inside maxWidth × maxHeight (in pt) and keeps the photo's shape. */
export function fitInside(photo: PdfPhoto, maxWidth: number, maxHeight: number): { width: number; height: number } {
  const scale = Math.min(maxWidth / photo.width, maxHeight / photo.height);
  return { width: photo.width * scale, height: photo.height * scale };
}
