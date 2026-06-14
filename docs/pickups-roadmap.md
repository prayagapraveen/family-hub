# Pickups — deferred / not-yet-built

The Pickups MVP (see `openspec/changes/add-pickups/`) intentionally left the
following out. Captured here so it isn't lost.

## Reminders (firing)
- A per-pickup `reminderMinutes` is **stored** but does **not** fire.
- Real lead-time reminders need the **server scheduler** the app doesn't have
  yet (Cloud Functions + FCM push). The whole app's notifications wait on this.
- When that lands: schedule a notification at `pickup datetime − reminderMinutes`.

## Recurrence
- Dropped by product decision (tracking recurring series + per-occurrence status
  was judged overkill). Pickups are single instances; assign whoever's
  convenient each time.
- If revisited: reuse `RecurrenceRule`, and decide per-occurrence vs series
  completion semantics.

## Location
- **Address → coordinates geocoding** is out (needs a paid/network API). We only
  extract coords already present in a pasted link.
- **Map-picker UI** ("select location from map", spec Method 3) — future.
- **Shortened links** (`maps.app.goo.gl`) can't yield coords offline (no redirect
  follow); they still store + open fine.

## Smart behaviour (spec Phase 2 / future)
- Saved-places subsystem (we only suggest *recently used* locations, derived).
- Travel-time alerts / "leave now" notifications.
- Suggest alternating assignee (who did the last similar pickup).

## Calendar
- Pickups show in the Calendar **List view** and a dedicated Pickups screen.
- Rendering pickups inside the **month/week grid** is not done (List view covers
  "appears in calendar").
