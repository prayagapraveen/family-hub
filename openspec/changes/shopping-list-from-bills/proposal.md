## Why

Typing a shopping list item by item is the slowest part of the shopping feature, and families re-buy mostly the same things every week. People already have a record of what they buy — the **receipt** from the last shop. Letting a user photograph or upload an old bill and turn it into a ready-to-tick shopping list removes most of the typing for recurring runs.

## What Changes

- **New "Scan a receipt" entry** in the Shopping section.
- The user **takes a photo, picks an image, or selects a PDF** of a past bill (mobile browsers open the camera via the file input's `capture` attribute).
- The app reads the text **entirely on-device, in the browser** — **no backend, no API key, no per-scan cost**, and the **file never leaves the device**:
  - **Images / scanned (image-only) PDFs** → OCR with **Tesseract.js** (a WebAssembly OCR engine; PDF pages are rendered to a canvas with `pdf.js` first).
  - **Text-based PDFs** (emailed/digital receipts with a real text layer) → text is pulled **directly via `pdf.js`** with **no OCR**, which is far more accurate.
- Lightweight **client-side parsing** turns the text lines into candidate items — dropping obvious non-items (price-only lines, totals, subtotals, tax, loyalty, change, header/footer) and extracting an **optional quantity + unit** per line where present (e.g. `2 x Milk`, `Bananas 1.2 kg`).
- A **review screen** shows the candidates as **pre-ticked rows** with an **editable name, quantity, and unit**, plus a **shop selector**. The user unticks junk, fixes mistakes, picks the shop, and taps **Add**.
- Ticked rows become **shopping items** on the family list (with quantity/unit when present), tagged to the chosen shop, via the existing `addShoppingItem` flow; their names flow through the existing usage/preset tracking so recurring items become quick-pick chips over time.
- **Architecture is OCR-agnostic**: the OCR step sits behind a small `receiptOcrService` interface so that when the app later ships as a **native Android app**, the implementation can swap to **Google ML Kit on-device** without touching the review/import flow.

This builds on the `add-shopping-list` change (shopping items, shop labels, presets) — it adds an import path into that existing model and does not change it.

## Capabilities

### New Capabilities
- `receipt-extraction`: client-side OCR (Tesseract.js) + heuristic line-parsing that turns a receipt image into a candidate `{ shopName?, items[] }` result, entirely in the browser.
- `receipt-import-review`: the client review-and-confirm UI — pick the shop, tick the items, and create shopping items from the parsed result.

### Modified Capabilities
<!-- No baseline specs in openspec/specs/ yet. The shopping-list / shop-labels / shopping-presets capabilities from add-shopping-list are reused as-is (the import calls their existing services), not modified at the spec level. -->

## Impact

- **No backend, no key, no cost**: the OCR runs in the browser via Tesseract.js. There is **no Cloud Function, no Anthropic/API key, and no spend cap** — those were only needed for a paid cloud model. `firebase.json` and `firestore.rules` are unchanged.
- **Client code**: new dependencies `tesseract.js` and `pdfjs-dist`; a `src/services/receiptOcrService.ts` (interface + a web implementation that routes by file type — image/scanned-PDF → Tesseract OCR, text-PDF → `pdf.js` text layer) returning `{ shopName, items[] }`; `src/utils/receiptParse.ts` (pure heuristic text→items parsing **incl. quantity/unit extraction**, unit-tested); a "Scan a receipt" entry on the Shopping tab; and a `ReceiptReviewScreen`/modal with editable name/quantity/unit rows. Reuses `shoppingService.addItem` and `shopsService`.
- **Accuracy trade-off**: on-device OCR returns raw text, not clean structured items — abbreviations are not expanded (`MLK 2% 1GAL` stays as-is) and item/non-item separation is heuristic and imperfect. The **pre-ticked review step is the safety net**: the user confirms and corrects before anything is written. This is the accepted cost of "free + in the browser."
- **Bundle / first-run**: Tesseract.js (WASM core + language data, a few MB) and `pdf.js` are both **lazy-loaded** only when the user starts a scan, and cached afterward — so the rest of the app is unaffected. Text-based PDFs skip Tesseract entirely (only `pdf.js` loads).
- **Privacy**: the receipt image is processed **locally** and never uploaded — strictly better than any cloud option; the UI can state this plainly.
- **Future native path**: when the app becomes a native Android app, swap the OCR implementation behind `receiptOcrService` to **ML Kit on-device** (free, faster, better layout data). No change to parsing/review/import is required.
- **No breaking changes**: existing shopping list, shop labels, presets, and the rest of the app are untouched; the feature is additive and degrades to manual entry if OCR fails.
- **Out of scope**: native ML Kit integration (future), an optional cloud "cleanup" model to tidy OCR names (future hybrid), price/total tracking, multi-receipt batch import, and storing receipt images.
