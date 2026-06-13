import { Platform } from 'react-native';
import type { ExtractedReceipt } from '../types/receipt';
import { parseReceiptText } from '../utils/receiptParse';

// Reads a receipt FILE entirely on the device and returns candidate items.
//
// Tesseract.js and pdf.js are loaded from a CDN as classic <script> tags at
// first use — NOT bundled via import(). The npm builds use `import.meta`, which
// Metro's web bundler cannot transpile ("Cannot use 'import.meta' outside a
// module"). The CDN UMD builds expose `window.Tesseract` / `window.pdfjsLib`
// and load fine in the browser, sidestepping the bundler.
//
// Privacy: the receipt file is processed locally in the browser. Only the OCR
// engine code, its worker/wasm/language data, and the PDF worker are fetched
// from a CDN — the receipt itself is never uploaded.

const TESSERACT_CDN = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
const PDFJS_CDN = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/legacy/build/pdf.min.js';
const PDFJS_WORKER = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/legacy/build/pdf.worker.min.js';

const MAX_EDGE = 1500; // downscale long edge before OCR (speed + memory)
const OCR_LANGS = 'eng+deu'; // Swiss receipts are often German
const MIN_TEXT_LETTERS = 20; // a PDF with at least this many letters is "text-based"
const MAX_PDF_OCR_PAGES = 3; // receipts are short; bound render-OCR work

const scriptCache = new Map<string, Promise<void>>();
function loadScript(src: string): Promise<void> {
  const cached = scriptCache.get(src);
  if (cached) return cached;
  const p = new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(s);
  });
  scriptCache.set(src, p);
  return p;
}

async function getTesseract(): Promise<any> {
  await loadScript(TESSERACT_CDN);
  const T = (window as any).Tesseract;
  if (!T) throw new Error('Tesseract failed to load from CDN');
  return T;
}

async function getPdfjs(): Promise<any> {
  await loadScript(PDFJS_CDN);
  const lib = (window as any).pdfjsLib;
  if (!lib) throw new Error('pdf.js failed to load from CDN');
  lib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
  return lib;
}

function isPdf(file: File | Blob): boolean {
  if (file.type) return file.type === 'application/pdf';
  return (file as File).name?.toLowerCase().endsWith('.pdf') ?? false;
}

function drawDownscaled(source: CanvasImageSource, width: number, height: number): HTMLCanvasElement {
  const scale = Math.min(1, MAX_EDGE / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

async function fileToCanvas(file: Blob): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file);
  return drawDownscaled(bitmap, bitmap.width, bitmap.height);
}

async function ocrCanvas(canvas: HTMLCanvasElement): Promise<string> {
  const Tesseract = await getTesseract();
  const { data } = await Tesseract.recognize(canvas, OCR_LANGS);
  return data?.text ?? '';
}

// Rebuild visual lines from pdf.js text items by grouping on their Y position
// (transform[5]) and ordering each line left-to-right by X. Without this, all
// text items collapse into one line and column layouts (Migros, etc.) are lost.
function reconstructLines(items: any[]): string {
  const rows = new Map<number, { x: number; str: string }[]>();
  for (const it of items) {
    if (typeof it.str !== 'string' || !it.str.trim()) continue;
    const y = Math.round(it.transform?.[5] ?? 0);
    const x = it.transform?.[4] ?? 0;
    const arr = rows.get(y) ?? [];
    arr.push({ x, str: it.str });
    rows.set(y, arr);
  }
  return [...rows.keys()]
    .sort((a, b) => b - a) // top → bottom (PDF y grows upward)
    .map((y) =>
      rows
        .get(y)!
        .sort((a, b) => a.x - b.x)
        .map((t) => t.str)
        .join(' ')
        .replace(/\s{2,}/g, ' ')
        .trim(),
    )
    .filter(Boolean)
    .join('\n');
}

async function readPdf(file: Blob): Promise<string> {
  const pdfjs = await getPdfjs();
  const data = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data }).promise;

  // 1) Try the text layer first (digital receipts) — most accurate, no OCR.
  let text = '';
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    text += reconstructLines(content.items) + '\n';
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
    if (Platform.OS !== 'web' || typeof document === 'undefined') {
      throw new Error('Receipt scanning is currently supported on the web only.');
    }
    const text = isPdf(file) ? await readPdf(file) : await ocrCanvas(await fileToCanvas(file));
    // eslint-disable-next-line no-console
    console.log('[receipt OCR] raw text:\n' + text);
    return parseReceiptText(text);
  },
};
