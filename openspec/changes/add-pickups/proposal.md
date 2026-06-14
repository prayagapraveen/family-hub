## Why

"Who's getting the kids — and from where?" is a daily coordination question that a plain calendar entry answers poorly. Family Hub's events already carry *what / when / who / a text location*, so a Pickup is **not** a brand-new kind of thing — its genuinely new value is four specifics a calendar event lacks:

1. **Structured, actionable location** with **one-tap navigation** (open in Maps), incl. pasting a shared maps link.
2. **Explicit single responsibility** — exactly one person owns each pickup (a calendar event's attendee is "who it's for", not "who's driving").
3. **Done / missed status** — a pickup is a task you complete, not just an appointment.
4. **Optional subject** — *who or what* is being picked up (the child, the package), distinct from *who does it*.

**Do families need it? Yes** — the pain (mis-coordinated school/airport/activity runs) is real and recurring. **Will they find it easy?** Only if it stays ruthlessly simple ("Clarity > Completeness") and doesn't fragment "where my family needs to be" across two places — so this proposal **surfaces pickups inside the Calendar area and the chronological List view**, rather than adding a 7th bottom-tab.

## What Changes

- **Pickup task**: name, date, time (optional), **one assignee** (a family member), label/category, **structured location**, notes, and **status** (pending / done / missed) — plus an optional **subject** ("for whom/what"). Each pickup is a **single instance**, so you assign whoever's convenient that time (Dad today, Mum next time) — no recurring series to manage.
- **Structured location**: `{ name, address?, lat?, lng?, mapLink? }`, entered by (a) typing a name/address, or (b) **pasting a Google/Apple Maps link** — from which we extract coordinates when present in the URL (offline, no geocoding).
- **One-tap navigate**: tapping a pickup's location opens the device's maps app/site (built from coords, address, or the pasted link).
- **Where it lives**: a **Pickups list** screen (grouped by day, with status) reached from the Calendar header, and pickup items shown in the Calendar **List view** alongside events — *no new tab* (the bar already has six). The calendar integration adds **pickups only** — shopping is not surfaced in the calendar.
- **Quick templates** (School / Airport / Grocery pickup) and **recently-used locations** suggested on create.
- **Reminders**: a per-task "remind X before" preference is **stored only** for now; **firing** (real lead-time push) depends on the not-yet-built server scheduler and is **deferred** — captured in `docs/pickups-roadmap.md`.

## Capabilities

### New Capabilities
- `pickup-tasks`: create/assign/track time-based pickup (and drop) tasks with one explicit owner, optional subject, label, recurrence, notes, and pending/done/missed status, scoped to the family and surfaced in the calendar list.
- `pickup-location`: a structured location on a pickup — manual entry or pasted maps link with offline coordinate extraction — that is displayed and opens one-tap navigation.

### Modified Capabilities
<!-- None as deltas: prior changes aren't synced into openspec/specs/; reuse of events/recurrence/members is described in design.md. -->

## Impact

- **New code**: `src/types/pickup.ts`; `src/services/firebase/pickupService.ts`; `src/store/slices/pickupSlice.ts`; `src/utils/mapLink.ts` (parse coords from / build navigation URLs); `src/utils/pickupTemplates.ts`; screens `src/screens/Pickups/*` (list, add/edit, detail) reached from the Calendar stack; i18n keys in all five locales.
- **New Firestore collection**: `families/{familyId}/pickups` (covered by the existing family-member catch-all rule).
- **Modified code**: `CalendarStackParamList` + `CalendarStackNavigator` (Pickups screens), `CalendarScreen` header (a Pickups entry), and `ListView` (merge pickups into the chronological feed).
- **Reused, not rebuilt**: members (incl. login-less), labels, authorship, `confirmDestructive`, `ResponsiveContainer`, i18n, date-fns + `getDateFnsLocale`.
- **Deferred (see `docs/pickups-roadmap.md`)**: recurring pickups, reminder firing (server push), map-picker, address geocoding, travel-time / "leave now" alerts, saved-places subsystem.
- **Platform**: web-first; navigation opens via `Linking.openURL` / `window.open`. No new paid services; coordinate extraction is offline (geocoding a typed address is **out of scope**). No breaking changes.
