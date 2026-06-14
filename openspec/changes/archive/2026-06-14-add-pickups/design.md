## Context

Family Hub (Expo Web, react-native-web, Firebase, Redux, TS strict) already models **events** with title, text location, start/end, `RecurrenceRule`, notes, `familyMemberId`, `labelId`, and `status` (active/cancelled). Members can be account-holders or login-less. There are **no Cloud Functions** (so no server reminder scheduler), and nothing currently opens maps/navigation. The bottom tab bar already has six tabs.

A "pickup" overlaps heavily with an event but differs in four ways the event model can't cleanly express: structured/navigable location, a single explicit *owner* (vs an event's *attendee*), a *done/missed* task status, and an optional *subject*. This design adds pickups as a small, dedicated record that reuses the calendar's surfaces rather than a parallel app.

## Goals / Non-Goals

**Goals**
- Create/assign/track pickups with what/when/where/who at a glance ("Clarity > Completeness").
- Structured location via manual entry or **pasted maps link**, with **one-tap navigation**.
- Daily/weekly recurrence (reuse `RecurrenceRule`); pending/done/missed status; optional subject.
- Surface pickups in the Calendar **List view** and a dedicated **Pickups** screen — no 7th tab.
- Quick templates + recently-used locations to make creation a few taps.

**Non-Goals**
- Gamification/points; multi-stop routing; a deep location hierarchy (spec's non-goals).
- Geocoding a typed address into coordinates (needs a paid/network API) — we only extract coords already present in a pasted link.
- True scheduled push reminders (needs the unbuilt Cloud Functions scheduler) — stored preference only for MVP.
- Map-picker UI (spec's Method 3, future); travel-time / "leave now" alerts (spec future).
- Rendering pickups inside the month/week grid (List view is enough for MVP).

## Decisions

### D1 — Separate `pickups` collection (not events), single-instance
`families/{familyId}/pickups/{id}`: `name`, `date` (yyyy-MM-dd), `time?` (HH:mm), `assigneeMemberId` (one owner), `subjectMemberId?` / `subjectText?` (who/what), `labelId?`, `direction` ('pickup' | 'drop'), `location?` (structured), `reminderMinutes?`, `notes?`, `status` ('pending' | 'done' | 'missed'), authorship.
- *Why:* events have no owner/done-status/structured-location; bolting these on would bloat the event model and its screens. A focused record keeps both clean. Reuses label ids.
- **No recurrence** (product decision): tracking recurring series + per-occurrence status is overkill here. Each pickup is one instance, so you assign whoever's convenient that time (Dad today, Mum next time). Recurrence is deferred (roadmap).
- *Alternative rejected:* extend `FamilyEvent` — muddies a well-used type and its create/edit/detail flows.

### D2 — Structured location with offline link parsing
`Location = { name?, address?, lat?, lng?, mapLink? }`. `src/utils/mapLink.ts`:
- `parseMapLink(url)` → pulls coordinates out of common Google/Apple links (`@lat,lng`, `?q=lat,lng`, `!3dlat!4dlng`, `ll=lat,lng`) when present; stores the raw link regardless. No network, no name/address geocoding.
- `navUrl(location)` → builds a navigation URL, preferring `mapLink`, else coords (`https://www.google.com/maps/search/?api=1&query=lat,lng`), else the address/name as a query.
- *Why:* the high-value parts (store a shared link, open navigation) are fully offline; geocoding a free-typed address is the only piece that needs an API, and it's explicitly out.

### D3 — One-tap navigation via Linking
Tapping a location calls `Linking.openURL(navUrl(loc))` (on web this opens a new tab). Guard with `Linking.canOpenURL` where available.
- *Why:* makes pickups *actionable*, the spec's core principle, with zero new deps.

### D4 — Placement: in the Calendar area, not a new tab (confirmed)
Pickups screens live in the **Calendar stack**; the Calendar screen header gets a "Pickups" entry, and the **List view** merges pickups into its chronological feed (clearly badged, with location + assignee).
- *Why:* a 7th bottom-tab is poor mobile UX, and "where my family needs to be" shouldn't be split from the calendar.
- **Scope guard:** the calendar integration adds **pickups only** — shopping is **not** surfaced in the calendar. (The existing 🛒 "Shop" mode in the calendar quick-add modal is out of scope for this change and left untouched unless separately requested.)

### D5 — Status + subject for clarity
Status `pending → done` (and `missed` for past, unactioned pickups, surfaced but never punitive). Optional **subject** (`subjectMemberId` or free `subjectText`) renders the sentence "*Dad picks up Emma from Greenwood School*", which is the clarity win over a bare event.
- *Why:* directly serves the "What/When/Where/Who" at-a-glance goal and the real coordination need.

### D6 — Reminders: stored now, fired later
Persist `reminderMinutes` and show it; when the app is open we may raise a local toast near due time. Real lead-time push needs the server scheduler (FCM + Cloud Functions) that the app doesn't have yet.
- *Why:* honest scoping — don't imply reliable reminders we can't deliver; the field is ready for when the scheduler lands.

### D7 — Templates + recently-used locations (light)
`pickupTemplates.ts` seeds School/Airport/Grocery/Activity/Package quick-starts (name + label + direction). "Recently used locations" are derived client-side from existing pickups (most-recent distinct locations) — no new storage.
- *Why:* makes the common case a few taps without a saved-places subsystem (Phase 2 in the spec).

## Risks / Trade-offs

- **Overlap/confusion with calendar events** → pickups appear *in* the List view and read distinctly (📍 + assignee + status); creation is pickup-shaped (what/when/where/who) so it doesn't feel like a duplicate event form.
- **Reminders expectation** → UI copy makes clear reminders are best-effort until server scheduling exists; don't promise lead-time pushes.
- **Pasted-link variety** → coordinate extraction is best-effort across link formats; when it can't parse coords it still stores the link and navigation falls back to it. Shortened links (`maps.app.goo.gl`) won't yield coords offline (no redirect follow) but still open fine.
- **Tab-bar pressure** → resolved by Calendar-integration (D4).

## Migration Plan

Additive: new collection + new screens reachable from Calendar; covered by the existing family catch-all rule. Deploy = ship the web build (no rules change strictly needed). Rollback = hide the Pickups entry / revert; data is isolated. No existing feature changes beyond a Calendar header entry and a List-view merge.

## Resolved (per product owner)
- **Placement** — **dedicated top-level tab** (side rail / bottom bar), parallel to Shopping/Spending. (Superseded the earlier calendar-integrated plan at the owner's request: it's its own `PickupsStackNavigator` + `PickupsTab`; no calendar header button and no List-view merge.) ✓
- **Drop vs pickup** — keep the simple `direction` toggle. ✓
- **Recurrence** — **dropped** for MVP (overkill); single-instance pickups, assignee chosen per pickup. Recurrence deferred (roadmap). ✓
- **Reminders** — **stored only** for MVP; firing deferred until the server scheduler exists, logged in `docs/pickups-roadmap.md`. ✓

## Open Questions
- Whether to also remove the existing 🛒 "Shop" mode from the calendar quick-add modal (separate from this change) — left untouched unless you confirm.
