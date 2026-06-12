## 1. Parser extension (price + total)

- [ ] 1.1 Extend `src/types/receipt.ts`: `ExtractedItem` gains `price: number | null`; `ExtractedReceipt` gains `total: number | null`
- [ ] 1.2 Update `src/utils/receiptParse.ts` to return the stripped line price as `item.price` and detect the bill `total` (total/summe/betrag line with a trailing amount) — additive, so the shopping-list import is unaffected
- [ ] 1.3 Extend `__tests__/utils/receiptParse.test.ts`: item `price` captured, `total` detected, and existing shopping-list expectations still pass

## 2. Bill data + state

- [ ] 2.1 Create `src/types/bill.ts` — `Bill` and `BillItem` (`{ name, normalizedName, quantity, unit, price }`)
- [ ] 2.2 Create `src/services/firebase/billService.ts` — `subscribeBills`, `addBill`, `deleteBill` at `families/{familyId}/bills` (embedded items), using `withAuthorship`; store `normalizedName` via the shared `normalizeTitle`
- [ ] 2.3 Create `src/store/slices/billSlice.ts` — state, `setBills`/`resetBills`, add/delete thunks, `selectBills`; register reducer and start the `onSnapshot` subscription in `AppInitializer` (tear down on sign-out)
- [ ] 2.4 Add a bills-by-date composite index to `firestore.indexes.json` if required; confirm no rules change (covered by the family `{collection}/{docId}` rule)

## 3. Insights (pure, tested)

- [ ] 3.1 Create `src/utils/spendingInsights.ts` — pure `spendByMonth`, `spendByWeek`, `topCosts(bills,n)`, `topRepeated(bills,n)`, `priceHistory(bills,normalizedName)`, `flagHighBills(bills,{factor,minPrior})`
- [ ] 3.2 Unit-test `spendingInsights` under `__tests__/`: monthly/weekly grouping, top-5 costs & repeated, price-history up/down/same, and the unusually-high flag incl. the insufficient-history case

## 4. Navigation + UI

- [ ] 4.1 Add `SpendingTab` + `SpendingStackParamList` to `src/navigation/types.ts`; create `SpendingStackNavigator` (Bills list → Bill detail; Insights); register the tab in `MainTabNavigator` (💸 icon)
- [ ] 4.2 Build `BillsScreen` — "Scan a paid bill" action (reuse `receiptOcrService`) + a bills list (store/date/total, most-recent-first) with an unusually-high badge
- [ ] 4.3 Build the bill review-and-save surface — editable store (match/create shop label), date, total, and priced item rows (untick to drop) → `addBill`
- [ ] 4.4 Build `BillDetailScreen` (items + total + delete) and an `InsightsScreen` (cards: monthly/weekly spend, Top-5 costs, Top-5 repeated, per-item price history, high-bill flags); empty states throughout

## 5. Verification

- [ ] 5.1 `npm run type-check` passes; full test suite green
- [ ] 5.2 Manual: scan a paid bill → review (fix total/prices) → save → appears in Bills list; add a few bills and confirm the Insights cards (spend, top-5s, price history, high-bill flag) populate, and a second member sees them
