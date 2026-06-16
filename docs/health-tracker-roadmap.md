# Health tracker — deferred / not-yet-built

The Health MVP (see `openspec/changes/add-health-tracker/`) deliberately left
these out. Captured so they aren't lost.

## Device step sync (Google Fit / Health Connect)
- Not possible on the current **web** build: Health Connect is Android-native;
  the Google Fit REST API is being shut down. Steps are **manual** for now.
- The data model already carries `source` (`manual | device`) and one-per-day
  step docs, so a future **native build** can add device sync without a model
  change.

## Charts
- Weight uses a dependency-free **bar/column trend** (+ min/max/Δ). A polished
  **SVG line chart** (e.g. `react-native-svg`) is a later enhancement.

## Sharing / privacy
- Per-metric opt-in sharing publishes a snapshot to `sharedHealth/{familyId}/{uid}`
  (family-read, owner-write via a dedicated rule). Snapshot holds **latest value
  (+ small weight series)** — sharing full history/trends is a later option.
- **Guardian-managed metrics for login-less kids** are out of MVP (private
  metrics need a `uid` to scope to). Kids' **steps** already work.

## Units
- Metric units only (kg, mg/dL, cm). Add lb / mmol·L / ft-in toggles later.

## Offline
- Firestore queues writes within a session; **persistent cross-reload offline
  cache** is a separate deferred item (shared with other features).
