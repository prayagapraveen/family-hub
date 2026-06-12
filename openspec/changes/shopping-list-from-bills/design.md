## Context

Family Hub is a client-only React Native Web app (renders in the browser) talking directly to Firebase. The `add-shopping-list` change established the family-scoped shopping model (`shoppingItems`, `shops`, `shoppingPresets`/`shoppingUsage`) and the services `shoppingService`, `shopsService`, `shoppingPresetsService`. This change adds a way to *populate* that model from a receipt photo.

The chosen approach is **on-device OCR in the browser via Tesseract.js**, for an explicitly **free, no-backend, private** first version. A paid cloud vision model (Claude/Gemini) and native ML Kit were both considered and deferred:
- **Cloud vision LLM** — best accuracy, but needs a secret key → a backend (Cloud Function) → per-call cost → a spend cap. Rejected for v1 to keep it free and simple.
- **Google ML Kit on-device** — free and high quality, but it is a **native** Android/iOS SDK and does not run in a browser (even a mobile browser or a PWA). It becomes the upgrade path when the app ships as a **native Android app**, not before.

## Goals / Non-Goals

**Goals:**
- Turn a receipt photo into a ready-to-tick shopping list with minimal typing, for **zero marginal cost** and **no backend**.
- Keep the image **on the device** (privacy by construction).
- Reuse the existing shopping model/services for the writes — this is an input adapter, not a new store.
- Isolate OCR behind an interface so a future native build can swap to ML Kit with no change to parse/review/import.

**Non-Goals:**
- Cloud OCR / vision models, API keys, backends, or spend caps (deferred; not needed for the free path).
- A per-user scan limit or paid tier (the prior cost-control limits are dropped — there is no per-scan cost to control; see Decisions).
- Expanding abbreviated names, price/total tracking, multi-receipt import, or storing images.

## Decisions

### OCR = Tesseract.js, client-side, behind a service interface
`receiptOcrService` exposes `recognize(image) → { shopName, items[] }`. The v1 implementation uses Tesseract.js (WASM). Load the engine **lazily** on first scan; cache the WASM core + language data afterward.
**Why:** it's the only mature OCR that runs fully in a browser — free, private, no infra. **Why an interface:** when the app goes native, a `receiptOcrService.native.ts` backed by ML Kit drops in with no caller changes. Alternative (cloud vision) deferred for cost/backend; alternative (browser `TextDetector`) rejected — effectively unsupported.

### Parsing is a pure, tested heuristic — not part of OCR
`src/utils/receiptParse.ts` takes raw OCR text and returns candidates: split lines → drop non-item lines (price-only, total/subtotal/tax/change/loyalty, header/footer) → strip trailing prices → keep names; best-effort `shopName` from the top lines.
**Why separate:** parsing is where most of the logic and all of the testability lives; keeping it a pure function (no Tesseract, no Firebase) means fast, reliable unit tests and an easy place to tune heuristics. It deliberately does **not** expand abbreviations — that's the review step's job (or a future cleanup model).

### Input types: images + PDFs, routed by content
`receiptOcrService` inspects the file and routes:
- **Image** (jpg/png/heic→canvas) → downscale → Tesseract OCR.
- **PDF with a text layer** → extract text directly with `pdf.js` (`getTextContent`), **no OCR** — the most accurate path, used for emailed/digital receipts.
- **PDF without a usable text layer** (scanned image in a PDF) → render the page(s) to a canvas with `pdf.js`, then Tesseract OCR like an image.
Both libraries load lazily; text-PDFs never pull in Tesseract.
**Why both PDF paths:** digital receipts usually have a perfect text layer (free accuracy), while some PDFs are just wrapped scans (need OCR). Detecting "has usable text" (non-trivial `getTextContent` output) picks the right path automatically. **Why pdf.js:** it's the standard browser PDF engine, runs client-side, and gives both text extraction and page rendering.

### Quantity + unit extraction (best-effort, in the parser)
`receiptParse` attempts to pull a quantity and unit off each item line — multipliers (`2 x Milk`, `3 @ ...`), weights (`Bananas 1.230 kg`, `0.5 L`), and pack counts — mapping the unit to the app's existing `QuantityUnit` set (`pcs|kg|g|L|ml|pack`) where possible, leaving them null when unsure. The review row exposes name/quantity/unit as **editable**, so a misread quantity is one tap to fix; import passes them straight into the existing `addShoppingItem`.
**Why best-effort + editable:** receipt quantity formats are messy and OCR-noisy, so the parser captures what it confidently can and the human confirms the rest — never blocking import on a bad parse. Unmatched units fall back to null (title-only item), which is always valid.

### The review step carries the accuracy
On-device OCR is noisier than a vision model and won't clean up cryptic names. Mitigation is the **pre-ticked, editable review screen**: candidates are checked by default, names are editable, junk is one tap to remove. Correctness is a human confirm, not a model guarantee. This is the accepted trade for free + private.

### No limits in v1 (the cost controls are dropped)
The earlier **3-scan/user limit** and **15 CHF/month cap** existed solely to bound *paid API cost*. With free, client-side OCR there is **no marginal cost**, so both are removed. A client-only limit would also be trivially bypassable and would only annoy users for no benefit. If a limit is wanted later as **product gating** (e.g. to differentiate a paid tier), it should be (re)introduced **with the cloud/native backend that can enforce it server-side** — not as a soft client check here.

### Reuse for writes
On confirm, ticked rows loop through the existing `shoppingSlice.addShoppingItem` (which already records usage and triggers preset auto-promotion), tagged to the chosen shop. Shop matching is a case-insensitive name compare against `selectShops`; no match → offer `shopsService.addShop` or leave untagged.

## Risks / Trade-offs

- **Lower accuracy than a vision model** (missed items, garbled names, no abbreviation expansion) → the editable, pre-ticked review step; tune `receiptParse` against real receipts; the hybrid/cloud upgrade remains open behind the same interface.
- **Tesseract bundle/first-run weight** (WASM + language data, a few MB) → lazy-load on first scan, cache after; never blocks app startup.
- **Photo quality variance** (angles, lighting, crumpled receipts) → downscale + a capture hint in the UI; accept that some receipts won't read well and fall back to manual entry.
- **Perf on low-end phones** (WASM OCR is CPU-heavy) → downscale the image before OCR; show a clear progress state.

## Migration Plan

- Purely additive and client-only: a new dependency + service + util + screen. **No** Cloud Function, **no** `firebase.json` change, **no** Firestore rules change, **no** data migration.
- Rollback: hide the "Scan a receipt" button. Nothing server-side to undo.
- Native upgrade (later): add `receiptOcrService.native.ts` (ML Kit) under a platform-branched resolver; the rest of the feature is untouched.

## Open Questions

- **PDF support — decided: in.** Images + both PDF paths (text-layer extract, and render→OCR for scanned PDFs).
- **Quantity on review — decided: in.** The parser extracts best-effort quantity/unit and the review row makes them editable.
- Tune-now vs ship-then-tune the parser heuristics — depends on the spread of stores you actually shop at (COOP/Migros/IKEA receipts differ); plan to iterate `receiptParse` (item filtering **and** quantity/unit patterns) on real samples.
