## ADDED Requirements

### Requirement: Product tier classification

The system SHALL assign every bill item a product tier of `budget`, `standard`,
or `premium`. The tier SHALL be inferred offline from the item name using a
curated multilingual keyword set (EN + DE/Swiss). A user-set override, when
present on the item, SHALL take precedence over the inferred tier.

#### Scenario: Premium keyword detected
- **WHEN** an item name contains a premium marker (e.g. "Bio", "Organic",
  "Naturaplan", "Demeter")
- **THEN** its inferred tier is `premium` with high confidence

#### Scenario: Budget keyword detected
- **WHEN** an item name contains a budget marker (e.g. "M-Budget", "Prix
  Garantie", "Budget")
- **THEN** its inferred tier is `budget` with high confidence

#### Scenario: No tier keyword present
- **WHEN** an item name contains no budget or premium marker
- **THEN** its inferred tier defaults to `standard` with low confidence

#### Scenario: User override wins
- **WHEN** a bill item has a user-set tier override
- **THEN** the effective tier used everywhere is the override, regardless of the
  inferred tier

### Requirement: Fair comparison eligibility

The system SHALL only compare two observations when they share the SAME
normalised item, the SAME category, the SAME effective tier, and the SAME
quarter-and-year. Two normalised items that differ (e.g. "Tomato" vs "Cherry
Tomato") SHALL NOT be compared.

#### Scenario: All four keys match
- **WHEN** two observations share normalised item, category, tier, and quarter+year
- **THEN** they appear together in the same comparison group

#### Scenario: Tier differs
- **WHEN** two observations share item, category, and quarter but differ in tier
- **THEN** they are placed in separate tier groups and never blended into one
  comparison

#### Scenario: Different variant
- **WHEN** two observations resolve to different normalised items
- **THEN** they are never compared, even if their category and tier match

#### Scenario: Different quarter
- **WHEN** two observations match on item, category, and tier but fall in
  different quarters or years
- **THEN** they are not compared together

### Requirement: Unit normalisation and price-per-unit

The system SHALL normalise quantities to a canonical base unit per dimension
(mass → kg, volume → L, count → pcs, pack → pack) before comparing, converting
g→kg and ml→L. Price-per-unit SHALL be computed as `price / canonicalQuantity`.
Observations whose units belong to different dimensions SHALL NOT be compared.

#### Scenario: Gram and kilogram compared
- **WHEN** one observation is 500 g at CHF 4.00 and another is 1 kg at CHF 7.00
- **THEN** both are normalised to per-kg (CHF 8.00/kg and CHF 7.00/kg) and
  compared

#### Scenario: Millilitre and litre compared
- **WHEN** quantities are given in ml and L for the same item/tier/quarter
- **THEN** they are normalised to per-litre before comparison

#### Scenario: Incompatible dimensions
- **WHEN** one observation is priced per kg and another per pcs
- **THEN** they are not compared against each other

### Requirement: Exclusion of non-comparable observations

The system SHALL exclude from comparison any observation that lacks a price, a
positive quantity, or a recognised category (category `unknown`).

#### Scenario: Missing price or quantity
- **WHEN** an observation has a null price or null/zero quantity
- **THEN** it is excluded from comparison and not counted toward lowest/highest

#### Scenario: Uncategorised item
- **WHEN** an item's category resolves to `unknown`
- **THEN** it is excluded from comparison

### Requirement: Comparison output

The system SHALL, for a selected normalised item, category, tier, and
quarter+year, produce one row per store observation showing store name, purchase
date, quantity, unit, price, and price-per-unit, and SHALL identify the lowest
and highest recorded price-per-unit. A comparison group with fewer than two
eligible observations SHALL be reported as having insufficient data.

#### Scenario: Multiple stores
- **WHEN** eligible observations exist across two or more stores
- **THEN** the output lists every observation and marks the lowest and the
  highest recorded price-per-unit

#### Scenario: Lowest highlighted
- **WHEN** the comparison table is rendered
- **THEN** the row with the lowest recorded price-per-unit is visually highlighted

#### Scenario: Insufficient data
- **WHEN** fewer than two eligible observations exist for the selection
- **THEN** the UI shows an "insufficient data to compare" empty state rather than
  a misleading single-row comparison

### Requirement: Filters and defaults

The UI SHALL let the user filter by item, tier, category, quarter, and year, and
SHALL default the tier filter to `standard`.

#### Scenario: Default tier
- **WHEN** the Compare screen first opens
- **THEN** the tier filter is preset to `standard`

#### Scenario: Changing a filter
- **WHEN** the user changes the item, tier, category, quarter, or year filter
- **THEN** the comparison table and summary update to the new selection

### Requirement: Neutral, non-prescriptive wording

The system SHALL describe results only as "Lowest recorded price" and "Highest
recorded price". It SHALL NOT present a "best store", a purchase recommendation,
or any "you should buy from…" guidance.

#### Scenario: Result wording
- **WHEN** the summary is shown
- **THEN** it uses only "lowest recorded price" / "highest recorded price"
  phrasing and contains no store recommendation or imperative
