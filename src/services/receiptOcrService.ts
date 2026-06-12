import { Platform } from 'react-native';
import type { ExtractedReceipt } from '../types/receipt';
import { parseReceiptText } from '../utils/receiptParse';

// Reads a receipt FILE entirely on the device and returns candidate items.
// All OCR/PDF work is lazy-loaded so app startup is unaffected, and lives behind
// this single `recognize` entry point — a future native build can add a parallel
// implementation (e.g. ML Kit) without changing parse/review/import callers.
//
// Privacy: the receipt file is processed locally in the browser. Only the OCR
// engine assets (worker/wasm/language data) and the PDF worker are fetched from a
// CDN on first use — the receipt itself is never uploaded.

const MAX_EDGE = 1500; // downscale long edge before OCR (speed + memory)
const OCR_LANGS = 'eng+deu'; // Swiss receipts are often German
const MIN_TEXT_LETTERS = 20; // a PDF with at least this many letters is "text-based"
const MAX_PDF_OCR_PAGES = 3; // receipts are short; bound render-OCR work

function isPdf(file: File | Blob): boolean {
  if (file.type) return file.type === 'application/pdf';
  return (file as File).name?.toLowerCase().endsWith('.pdf') ?? false;
}

// Draw a bitmap onto a downscaled canvas for OCR.
async function fileToCanvas(file: Blob): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file);
  return bitmapToCanvas(bitmap, bitmap.width, bitmap.height);
}

function bitmapToCanvas(
  source: CanvasImageSource,
  width: number,
  height: number,
): HTMLCanvasElement {
  const scale = Math.min(1, MAX_EDGE / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

async function ocrCanvas(canvas: HTMLCanvasElement): Promise<string> {
  const Tesseract = (await import('tesseract.js')).default;
  const { data } = await Tesseract.recognize(canvas, OCR_LANGS);
  return data.text ?? '';
}

async function loadPdf(file: Blob) {
  const pdfjs: any = await import('pdfjs-dist');
  // Resolve the worker from a CDN matching the installed version — avoids
  // bundler worker-resolution issues under Metro/Expo web.
  pdfjs.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
  const data = await file.arrayBuffer();
  return { pdfjs, doc: await pdfjs.getDocument({ data }).promise };
}

async function readPdf(file: Blob): Promise<string> {
  const { doc } = await loadPdf(file);

  // 1) Try the text layer first (digital receipts) — most accurate, no OCR.
  let text = '';
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    text += content.items.map((it: any) => (typeof it.str === 'string' ? it.str : '')).join(' ') + '\n';
  }
  const letters = (text.match(/[a-zA-ZÀ-ÿ]/g) ?? []).length;
  if (letters >= MIN_TEXT_LETTERS) return text;

  // 2) Scanned PDF (no usable text layer) → render pages and OCR them.
  let ocr = '';
  const pages = Math.min(doc.numPages, MAX_PDF_OCR_PAGES);
  for (let p = 1; p <= pages; p++) {
    const page = await doc.getPage(p);
    const base = page.getViewport({ scale: 1 });
    const scale = Math.min(2, MAX_EDGE / Math.max(base.width, base.height));
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;
    await page.render({ canvasContext: ctx, viewport }).promise;
    ocr += (await ocrCanvas(canvas)) + '\n';
  }
  return ocr;
}

export const receiptOcrService = {
  /** Recognize a receipt image or PDF on-device and return candidate items. */
  recognize: async (file: File | Blob): Promise<ExtractedReceipt> => {
    if (Platform.OS !== 'web') {
      throw new Error('Receipt scanning is currently supported on the web only.');
    }
    const text = isPdf(file) ? await readPdf(file) : await ocrCanvas(await fileToCanvas(file));
    return parseReceiptText(text);
  },
};
