/**
 * Turns a page of a PDF report into a picture, on the parent's own device (workstream SR1). The
 * PDF itself is never sent: the picture goes through the same covering as a photo.
 *
 * Loaded only when a parent picks a PDF, as the reader is big. The "legacy" build is the one that
 * supports older phones.
 */
import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import jbig2 from 'pdfjs-dist/wasm/jbig2.wasm?url';
import openjpeg from 'pdfjs-dist/wasm/openjpeg.wasm?url';

GlobalWorkerOptions.workerSrc = workerUrl;

/** Sharper than what is sent, so small print survives the covering step. */
const LONG_SIDE = 2400;

/** The decoders for scanned pages, from this app's own files. */
const DECODERS: Record<string, string> = { 'jbig2.wasm': jbig2, 'openjpeg.wasm': openjpeg };
class OwnFiles {
  async fetch({ filename }: { filename: string }) {
    const url = DECODERS[filename];
    if (!url) throw new Error(`Not included: ${filename}`);
    return new Uint8Array(await (await fetch(url)).arrayBuffer());
  }
}

export async function pdfPage(file: File, number: number) {
  const loading = getDocument({
    data: await file.arrayBuffer(),
    BinaryDataFactory: OwnFiles,
    useWorkerFetch: false,
    disableWorkerRendering: true,
  });
  try {
    const pdf = await loading.promise;
    const page = await pdf.getPage(number);
    const { width, height } = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: LONG_SIDE / Math.max(width, height) });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    await page.render({ canvas, viewport }).promise;
    const picture = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'));
    if (!picture) throw new Error('This browser cannot draw pictures');
    return { picture, pages: pdf.numPages };
  } finally {
    await loading.destroy();
  }
}
