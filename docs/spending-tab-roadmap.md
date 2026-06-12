# Spending Tab — Roadmap & Deferred Features

A record of everything discussed for the **💸 Spending** section, marking what
shipped in Phase 1 and what was deliberately deferred. Phase 1 is intentionally
limited to what is computable with **pure logic over stored bills** — free, no
backend, no AI. Categorization and nutrition need more machinery and are later
phases.

Related: OpenSpec change `openspec/changes/spending-insights/` (Phase 1, built).

---

## ✅ Built in Phase 1 (`spending-insights`)

- Scan a **paid bill** → review (store, date, total, priced items) → save a
  structured bill (`families/{familyId}/bills`). Image never stored.
- Bills list + bill detail + delete.
- **Spend by month**.
- **Top 5 costs** (cumulative spend per item).
- **Top 5 repeated items** (occurrence count).
- **Per-item price tracking** (latest price + ▲▼ vs the previous purchase).
- **"Unusually high bill"** flag (total vs the store's rolling average).

---

## ⏳ Deferred — discussed but NOT implemented

### A. Built in code but not surfaced in the UI
- **Weekly spend view.** `spendByWeek()` exists in `src/utils/spendingInsights.ts`
  and is unit-tested, but the Insights screen currently shows **monthly only**.
  Surfacing weekly is a small UI add (a second card / toggle).

### B. Phase 2 — "Family lifestyle dashboard" (needs item categorization)
Requires classifying each item into a food category (veg / fruit / dairy /
protein / carbs / …). Two approaches discussed, decision still open:
- **Free keyword dictionary** — instant, free, limited coverage, language-
  dependent (Swiss receipts mix DE/FR).
- **Cheap text-only LLM classification** (e.g. Haiku) — far better coverage,
  *tiny* cost since it classifies item names (text), not images — but
  reintroduces a small backend + API key.

Features that depend on it:
- **"Which veggies are you buying most?"** (most-bought items within a category)
- **"What is less frequent?"** (rarely-bought items / categories)
- **Spend by food group** (how much goes to produce vs meat vs snacks, etc.)

### C. Phase 3 — Nutrition / macro breakdown (hard & approximate)
- **Family protein / carb / fat breakdown** from bills.
- Flagged as **directional only**, not a real macro tracker: a receipt says
  "1 kg chicken" but not how it's portioned or eaten across the family, and
  matching messy receipt names to a **nutrition database** (e.g. Open Food
  Facts) is fuzzy. Needs a nutrition DB + portion assumptions.

### D. Cross-cutting decisions deferred
- **Paid-tier gating.** This analytics suite is the natural candidate for a
  paid tier, but there is no billing yet, so Phase 1 ships ungated. (Earlier we
  also discussed a per-user scan limit + a 15 CHF/month spend cap — those were
  cost controls for the *paid-model* OCR approach and were dropped once OCR
  went free/on-device. They'd return only with a server-enforced paid tier.)
- **Manual bill entry** (no scan) — Phase 1 is scan-only; manual entry is a
  small later add.
- **Categorization approach** (dictionary vs cheap LLM) — undecided (see B).
- **Anomaly tuning** — the high-bill flag uses `mean × factor` (factor 1.5,
  min 3 prior bills) for explainability; chosen over std-dev. Tune on real data.
- **Insights layout** — single scrollable screen of cards chosen for Phase 1;
  sub-tabs (Spend / Items / Prices) deferred.

### E. Explicitly out of scope (any phase, unless revisited)
- **Multi-currency** normalization (bills assume a single currency, default CHF).
- **Editing historical bills** beyond delete.
- **Fuzzy item merging** — items group only by exact normalized name, so
  "Milk" and "Vollmilch" do **not** merge. Could improve with categorization.
- **Multi-receipt batch import** and **storing receipt images**.

---

## Suggested next step
Phase 2 (food categories) unlocks the most-requested "lifestyle dashboard"
items (B) and reuses the priced items Phase 1 already stores — no rework.
Decide the categorization approach (dictionary vs cheap LLM) first.
