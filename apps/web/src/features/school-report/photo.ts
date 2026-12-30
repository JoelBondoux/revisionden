/**
 * Report photos in the browser (workstream SR1). The parent cuts off the top and bottom and blacks
 * out anything else, and a new picture is drawn from what is left: only that picture is sent, so
 * the covered parts, and the photo's hidden details such as its location, never leave the device.
 * A PDF page is turned into a picture first (pdf.ts), then treated the same.
 */
import { MAX_REPORT_PHOTO_CHARS } from '@revisionden/core';

/** Percent cut off each end. */
export interface Trim {
  top: number;
  bottom: number;
}
/** A blacked-out area, as fractions of the whole photo. */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}
interface Point {
  x: number;
  y: number;
}

/** The long side sent: enough to read small print, without paying for detail Claude can't use. */
const LONG_SIDE = 1568;
/** The least that is left showing, in percent. */
export const MIN_VISIBLE = 10;

export function shrink(width: number, height: number, longSide: number) {
  const scale = Math.min(1, longSide / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** The rows of pixels left after trimming, rounded so that the cut never shows a covered line. */
export function keptArea(height: number, { top, bottom }: Trim) {
  const y = Math.ceil((height * Math.min(top, 100 - MIN_VISIBLE)) / 100);
  const end = Math.floor((height * (100 - bottom)) / 100);
  return { y, height: Math.max(end - y, Math.ceil((height * MIN_VISIBLE) / 100)) };
}

const onPhoto = (n: number) => Math.min(1, Math.max(0, n));

/** The box between two corners, or null for a tap. */
export function boxBetween(a: Point, b: Point): Box | null {
  const [x1, x2] = [onPhoto(Math.min(a.x, b.x)), onPhoto(Math.max(a.x, b.x))];
  const [y1, y2] = [onPhoto(Math.min(a.y, b.y)), onPhoto(Math.max(a.y, b.y))];
  const box = { x: x1, y: y1, width: x2 - x1, height: y2 - y1 };
  return box.width < 0.01 || box.height < 0.003 ? null : box;
}

export interface ReportPhoto {
  /** For showing it on this device only. */
  url: string;
  width: number;
  height: number;
  /** For a PDF: which page this is, and how many there are. */
  page?: number;
  pages?: number;
  /** A new JPEG of what is left, as base64. */
  toJpeg(trim: Trim, boxes: readonly Box[]): Promise<string>;
  close(): void;
}

export const isPdf = (file: File) =>
  file.type === 'application/pdf' || (!file.type && /\.pdf$/i.test(file.name));

/** Opens a chosen picture, or one page of a PDF. Rejects when the browser can't read it. */
export async function openReportPhoto(file: File, page = 1): Promise<ReportPhoto> {
  if (!isPdf(file)) return openPicture(file);
  const { pdfPage } = await import('./pdf');
  const { picture, pages } = await pdfPage(file, page);
  return { ...(await openPicture(picture)), page, pages };
}

async function openPicture(file: Blob): Promise<ReportPhoto> {
  const picture = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const url = URL.createObjectURL(file);
  return {
    url,
    width: picture.width,
    height: picture.height,
    close: () => {
      URL.revokeObjectURL(url);
      picture.close();
    },
    toJpeg: async (trim, boxes) => {
      const kept = keptArea(picture.height, trim);
      const size = shrink(picture.width, kept.height, LONG_SIDE);
      const canvas = document.createElement('canvas');
      canvas.width = size.width;
      canvas.height = size.height;
      const draw = canvas.getContext('2d');
      if (!draw) throw new Error('This browser cannot draw pictures');
      draw.fillStyle = '#fff';
      draw.fillRect(0, 0, size.width, size.height);
      draw.drawImage(picture, 0, kept.y, picture.width, kept.height, 0, 0, size.width, size.height);
      draw.fillStyle = '#000';
      const scale = size.height / kept.height;
      for (const box of boxes) {
        // One pixel over on each side, so no edge of a name shows.
        draw.fillRect(
          Math.floor(box.x * size.width) - 1,
          Math.floor((box.y * picture.height - kept.y) * scale) - 1,
          Math.ceil(box.width * size.width) + 2,
          Math.ceil(box.height * picture.height * scale) + 2,
        );
      }
      for (const quality of [0.85, 0.7, 0.5]) {
        const image = canvas.toDataURL('image/jpeg', quality).split(',')[1] ?? '';
        if (image.length <= MAX_REPORT_PHOTO_CHARS) return image;
      }
      throw new Error('The picture is too big');
    },
  };
}
