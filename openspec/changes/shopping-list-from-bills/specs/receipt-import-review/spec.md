## ADDED Requirements

### Requirement: Scan-a-receipt entry point
The system SHALL provide a "Scan a receipt" action in the Shopping section that lets the user take a photo (mobile browser camera via the file input's `capture` attribute) or pick an image of a bill. Because OCR runs on-device, the UI MAY state that the image stays on the device and is not uploaded.

#### Scenario: Start a scan
- **WHEN** the user taps "Scan a receipt" and provides an image
- **THEN** the app shows a loading state while on-device OCR + parsing run, then opens the review screen

#### Scenario: Image is downscaled for OCR
- **WHEN** the selected image is very large
- **THEN** the client downscales it before OCR to keep recognition fast and memory bounded

### Requirement: Review screen with shop selection and item checkboxes
The system SHALL present the parsed result as a review screen: the detected shop (matched to an existing shop label by name when possible, otherwise offered as a new label or "no shop"), and every candidate item as a checkbox row, **pre-ticked by default**, with an **editable name, quantity, and unit** so the user can fix OCR/parse mistakes (a misread or missing quantity is one tap to correct).

#### Scenario: Detected shop matches an existing label
- **GIVEN** the family has a shop label "COOP"
- **WHEN** parsing returns `shopName: "Coop"`
- **THEN** the review screen pre-selects the "COOP" label

#### Scenario: Detected shop has no matching label
- **WHEN** parsing returns a shop name with no matching label
- **THEN** the review screen offers to create it as a new shop label, or to leave items untagged

#### Scenario: Fix or untick a candidate
- **WHEN** the user edits a misread name or unticks a junk row
- **THEN** the edit is reflected and unticked rows are excluded from import

### Requirement: Import ticked items into the shopping list
The system SHALL, on confirm, create a shopping item for each ticked row via the existing shopping-item flow — carrying the row's quantity and unit when present — tagged to the chosen shop, with the current user as `addedBy`. Imported titles SHALL flow through the existing usage/preset tracking so recurring items can auto-promote to quick-pick chips.

#### Scenario: Add ticked items with quantity
- **WHEN** the user confirms with 8 of 12 rows ticked and shop "COOP" selected
- **THEN** 8 shopping items are created on the family list, each with `shopId` set to COOP and `addedBy` set to the user
- **AND** rows that had a quantity/unit are created with that quantity and unit, and the rest are title-only
- **AND** each imported title is recorded in shopping usage

#### Scenario: Empty result
- **WHEN** parsing returned no items
- **THEN** the review screen shows a "couldn't read this receipt — add items manually" message and offers the normal add flow
