## ADDED Requirements

### Requirement: Private by default with opt-in family sharing
Weight, blood pressure, and blood sugar entries SHALL be private to the owning user by default — stored under the user's own scope, readable/writable only by them. A user SHALL be able to opt in to share specific metric types with the family; only metric types the user has enabled SHALL be visible to other members, and the user SHALL be able to disable sharing at any time, after which that metric is no longer visible to others. Unshared metric data MUST never be readable by other members.

#### Scenario: Owner sees their own metrics
- **WHEN** a signed-in user opens their Health dashboard
- **THEN** they see all of their own weight, BP, and sugar entries

#### Scenario: Default is private
- **WHEN** a user has not enabled sharing for a metric
- **THEN** no other family member can see that metric's data

#### Scenario: Opt in to share
- **WHEN** a user enables sharing for their weight
- **THEN** other family members can see that user's shared weight (e.g. latest + trend) in the family overview

#### Scenario: Turn sharing off
- **WHEN** a user disables sharing for a previously shared metric
- **THEN** that metric stops being visible to other members

#### Scenario: Unshared stays private even when other metrics are shared
- **WHEN** a user shares weight but not blood sugar
- **THEN** other members can see weight but never the blood sugar data

#### Scenario: Shared data is read-only to other members
- **WHEN** another family member views a user's shared health
- **THEN** they can read it but cannot edit or delete it; only the owner can change their own health data

### Requirement: Manual metric logging
The system SHALL let a user log Weight (kg), Blood Pressure (systolic/diastolic), and Blood Sugar (mg/dL) manually. Each entry SHALL store a timestamp and a source of "manual"; multiple entries per day SHALL be allowed; entries SHALL be editable and deletable.

#### Scenario: Log a weight entry
- **WHEN** a user selects Weight, enters a value, and saves
- **THEN** an entry is stored with the current timestamp and source manual

#### Scenario: Blood pressure has two values
- **WHEN** a user logs blood pressure
- **THEN** both systolic and diastolic are recorded on the entry

#### Scenario: Edit and delete
- **WHEN** a user edits or deletes one of their entries
- **THEN** the change is saved and reflected immediately

#### Scenario: Multiple entries same day
- **WHEN** a user logs two weights on the same day
- **THEN** both are kept as separate timestamped entries

### Requirement: Health profile
Each user SHALL have a private health profile holding height (latest value, with optional history) and optional age and gender.

#### Scenario: Set height
- **WHEN** a user sets their height
- **THEN** it is stored as the latest value on their private profile

### Requirement: Weight trend visualisation
The system SHALL show the user's weight over time with a weekly and a monthly view, displaying the trend and the minimum and maximum values in the selected window. Charts SHALL render quickly (well under a second for typical data).

#### Scenario: Weekly weight trend
- **WHEN** a user views the weekly weight chart with several readings
- **THEN** the readings are plotted over time with min and max shown

#### Scenario: Empty state
- **WHEN** a user has no weight readings
- **THEN** an empty state is shown instead of a chart

### Requirement: BP and sugar recent readings
The system SHALL show recent blood-pressure and blood-sugar readings as a list with the latest value highlighted.

#### Scenario: Latest BP shown
- **WHEN** a user has logged blood pressure
- **THEN** the dashboard shows the most recent reading and a recent list

### Requirement: Family health overview (shared only)
The system SHALL provide a family overview that, for each member, shows only the metric types that member has chosen to share, alongside the steps comparison. Members who share nothing show steps only; no unshared metric ever appears.

#### Scenario: Shows shared metrics per member
- **WHEN** a member opens the family health overview and another member shares weight
- **THEN** that member's latest shared weight is shown, and members sharing nothing show only steps

### Requirement: Medical disclaimer and source transparency
The system SHALL display a clear disclaimer that the feature is for general tracking only and not medical advice, and SHALL show the source (manual or device) of each entry.

#### Scenario: Disclaimer visible
- **WHEN** a user opens the Health section
- **THEN** a "general tracking only, not medical advice" disclaimer is shown

#### Scenario: Source shown
- **WHEN** an entry is displayed
- **THEN** its source (manual/device) is indicated
