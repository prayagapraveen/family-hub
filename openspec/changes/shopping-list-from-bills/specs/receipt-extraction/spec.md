## ADDED Requirements

### Requirement: Client-side OCR of a receipt image
The system SHALL extract text from a receipt image entirely on-device in the browser using Tesseract.js, with no network upload of the image. The OCR step SHALL sit behind a `receiptOcrService` interface so the implementation can later be swapped (e.g. native ML Kit) without changing callers.

#### Scenario: Extract text locally
- **WHEN** the user provides a receipt image
- **THEN** the app runs OCR in the browser and produces the recognized text
- **AND** the image is not sent to any server

#### Scenario: OCR engine loads lazily
- **WHEN** the user starts their first scan
- **THEN** the Tesseract WASM core and language data load on demand (not at app startup) and are cached for subsequent scans

### Requirement: Accept images and PDFs, routed by content
The system SHALL accept image files and PDF files. PDFs with a usable text layer SHALL be read directly via `pdf.js` (no OCR); PDFs without one (scanned-image PDFs) SHALL be rendered to a canvas and OCR'd like an image. Both `pdf.js` and Tesseract SHALL load lazily, and a text-based PDF SHALL NOT load the OCR engine.

#### Scenario: Text-based PDF read without OCR
- **GIVEN** a digital PDF receipt with a real text layer
- **WHEN** the user selects it
- **THEN** the text is extracted with `pdf.js` and OCR is not run

#### Scenario: Scanned PDF falls back to OCR
- **GIVEN** a PDF that is just a scanned image with no usable text layer
- **WHEN** the user selects it
- **THEN** the page is rendered and OCR'd to recover the text

### Requirement: Heuristic parse of text into candidate items with quantity
The system SHALL convert the recognized text into a candidate result `{ shopName: string | null, items: Array<{ name: string, quantity: number | null, unit: QuantityUnit | null }> }` using pure, testable heuristics: split into lines, drop lines that are clearly not items (price-only lines, totals, subtotals, tax, change, loyalty, store header/footer), strip trailing prices, keep the remaining text as the item name, and **best-effort extract a quantity and unit** (multipliers like `2 x`, weights like `1.2 kg` / `0.5 L`, pack counts) mapping the unit to the app's `QuantityUnit` set when possible. Quantity and unit SHALL be null when not confidently detected. The parser SHALL NOT expand abbreviations (deferred to the review step / a future cleanup model).

#### Scenario: Item lines are kept, totals dropped
- **GIVEN** text containing item lines and a "TOTAL 42.50" line
- **WHEN** the text is parsed
- **THEN** the item lines appear as candidates and the total line does not

#### Scenario: Trailing prices are stripped from names
- **WHEN** a line reads "Bananas 2.30"
- **THEN** the candidate item name is "Bananas" (price removed)

#### Scenario: Quantity and unit extracted when present
- **WHEN** a line reads "2 x Milk" or "Bananas 1.2 kg"
- **THEN** the candidate carries `quantity: 2` (or `1.2`) and the mapped `unit` (e.g. `kg`)

#### Scenario: No detectable quantity
- **WHEN** a line is just an item name with no quantity
- **THEN** the candidate has `quantity: null` and `unit: null`

#### Scenario: Best-effort shop name
- **WHEN** the top of the receipt contains a recognizable store name
- **THEN** it is returned as `shopName`; otherwise `shopName` is null

### Requirement: Graceful handling of unreadable input
The system SHALL return an empty item list (not an error) when OCR or parsing yields no candidates, so the client can show a "couldn't read this receipt" message and fall back to manual entry.

#### Scenario: Unreadable image
- **WHEN** the image is blank, blurry, or not a receipt
- **THEN** the result is `{ shopName: null, items: [] }`
