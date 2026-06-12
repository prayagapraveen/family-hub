## 1. OCR + parsing (client-side, free)

- [x] 1.1 Add the `tesseract.js` and `pdfjs-dist` dependencies; confirm they bundle and run under react-native-web (web target), lazy-loaded
- [x] 1.2 Create `src/types/receipt.ts` — `ExtractedReceipt` / `ExtractedItem` (`{ name, quantity, unit }`, reusing `QuantityUnit`)
- [x] 1.3 Create `src/utils/receiptParse.ts` — pure `parseReceiptText(text) => { shopName, items[] }`: split lines, drop non-item lines (price-only, total/subtotal/tax/change/loyalty, header/footer), strip trailing prices, best-effort shop name, and **best-effort quantity/unit extraction** (multipliers `2 x`, weights `1.2 kg`/`0.5 L`, packs) mapped to `QuantityUnit` (null when unsure). No Tesseract/Firebase imports.
- [x] 1.4 Create `src/services/receiptOcrService.ts` — interface `recognize(file) => Promise<ExtractedReceipt>` + a web implementation that **routes by file type**: image / scanned PDF → render (PDF via `pdf.js`) → downscale → Tesseract OCR; text-based PDF → `pdf.js` `getTextContent` (no OCR). Pipe the text through `parseReceiptText`.

## 2. UI — scan & review

- [x] 2.1 Add a "Scan a receipt" button to the Shopping tab + a file input (`<input type="file" accept="image/*,application/pdf" capture="environment">` on web) that opens the camera on mobile browsers and also accepts PDFs
- [x] 2.2 Show a loading/progress state while OCR/extraction runs (lazy engine load can take a moment on first use); note the file stays on-device
- [x] 2.3 Build `ReceiptReviewScreen`/modal: shop selector (match detected name to a label, offer create, or none) + candidate items as pre-ticked rows with **editable name, quantity, and unit**
- [x] 2.4 On confirm, create a shopping item per ticked row via the existing `addShoppingItem` thunk — passing quantity/unit when present — tagged to the chosen shop, `addedBy` = current user; show the "couldn't read this receipt" empty state when parsing returned nothing

## 3. Verification

- [x] 3.1 `npm run type-check` passes
- [x] 3.2 Unit-test `parseReceiptText` against real-receipt text samples: item lines kept, totals/tax dropped, trailing prices stripped, **quantity/unit extracted** (`2 x`, `1.2 kg`, `0.5 L`) and null when absent, empty input → empty result — under `__tests__/`
- [~] 3.3 Manual end-to-end — **left for the user** (needs real receipt files + a signed-in session): in a desktop + mobile browser, with a photo, a text-based PDF, and a scanned PDF: scan → review (edit a name/quantity, untick a couple) → pick shop → Add → items appear on the family list with quantity/unit and shop tag, and a second member sees them. Code path verified: type-check clean, parser 9/9 tests, bundle compiles with receipt code present.
- [~] 3.4 Manual — **left for the user**: confirm in DevTools the receipt file is not uploaded (only Tesseract/pdf.js worker+wasm/model assets load from CDN), text-based PDFs don't load Tesseract, and app startup is unaffected (engines load only on first scan)

## 4. Future-proofing (note only, not implemented here)

- [x] 4.1 Keep all OCR access behind `receiptOcrService` so a later native Android build can add `receiptOcrService.native.ts` (ML Kit) without touching parse/review/import
