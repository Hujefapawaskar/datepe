import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { measureImage } from '../src/image/measureImage';

/** A checkerboard of 4px squares: lots of crisp edges, like a sharp photo. */
async function checkerboard(width: number, height: number): Promise<Buffer> {
  const pixels = Buffer.alloc(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      pixels[y * width + x] = ((x >> 2) + (y >> 2)) % 2 === 0 ? 230 : 25;
    }
  }
  return sharp(pixels, { raw: { width, height, channels: 1 } }).jpeg({ quality: 95 }).toBuffer();
}

/** A flat single-colour image. */
function flat(width: number, height: number, value: number): Promise<Buffer> {
  return sharp({ create: { width, height, channels: 3, background: { r: value, g: value, b: value } } })
    .jpeg()
    .toBuffer();
}

describe('measureImage (pixel measurements, no AI)', () => {
  it('reads the size and shape of the photo', async () => {
    const m = await measureImage(await flat(1080, 1350, 128));
    expect(m).toMatchObject({ width: 1080, height: 1350, aspectRatio: 0.8 });
  });

  it('measures a detailed image as sharp and a blurred copy as blurry', async () => {
    const sharpImage = await checkerboard(800, 1000);
    const blurred = await sharp(sharpImage).blur(8).toBuffer();
    expect((await measureImage(sharpImage)).sharpness).toBeGreaterThan(250);
    expect((await measureImage(blurred)).sharpness).toBeLessThan(25);
  });

  it('sees a black image as underexposed and a white one as washed out', async () => {
    expect((await measureImage(await flat(600, 800, 0))).highlightLevel).toBeLessThan(60);
    expect((await measureImage(await flat(600, 800, 255))).shadowLevel).toBeGreaterThan(190);
  });

  it('uses the date the app sends when the file has no EXIF date', async () => {
    const m = await measureImage(await flat(600, 800, 128), '2019:05:14 18:22:10');
    expect(new Date(m.takenAt!).getFullYear()).toBe(2019);
  });

  it('rejects files that are not images', async () => {
    await expect(measureImage(Buffer.from('this is not a photo'))).rejects.toThrow();
  });
});
