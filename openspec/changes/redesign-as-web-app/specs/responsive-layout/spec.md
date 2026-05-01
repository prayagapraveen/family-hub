## ADDED Requirements

### Requirement: Breakpoint-aware layout primitives
The system SHALL expose a breakpoint hook that classifies the current viewport so screens can render adaptively without ad-hoc width math.

#### Scenario: Hook returns the correct breakpoint
- **WHEN** a component calls `useBreakpoint()` and the viewport width is `< 768px`
- **THEN** the hook returns `'mobile'`
- **WHEN** the viewport width is `>= 768px` and `< 1024px`
- **THEN** the hook returns `'tablet'`
- **WHEN** the viewport width is `>= 1024px`
- **THEN** the hook returns `'desktop'`

#### Scenario: Hook updates on viewport resize
- **WHEN** the viewport is resized from `1200px` down to `500px`
- **THEN** consumers of `useBreakpoint()` re-render with the new value (`'desktop'` → `'mobile'`)

### Requirement: Adaptive primary navigation
The primary navigation SHALL render as a bottom tab bar on mobile breakpoints and a persistent left side rail on tablet/desktop breakpoints.

#### Scenario: Mobile viewport
- **WHEN** the viewport is at the `'mobile'` breakpoint
- **THEN** the primary navigation appears as a bottom tab bar with icons + labels and the screen content fills the area above

#### Scenario: Desktop viewport
- **WHEN** the viewport is at the `'tablet'` or `'desktop'` breakpoint
- **THEN** the primary navigation appears as a left side rail (~240px wide) with icons + labels, and the screen content fills the area to its right

#### Scenario: Active route is highlighted in both modes
- **WHEN** the user is on the Day Planner route
- **THEN** the corresponding tab (mobile) or rail item (desktop) is visually marked active

### Requirement: Calendar two-pane layout on desktop
On desktop breakpoints, the calendar SHALL display the calendar grid alongside a detail pane for the selected date or event, instead of pushing a separate detail screen.

#### Scenario: Selecting an event on desktop
- **WHEN** the viewport is `'desktop'` and the user taps an event on the calendar
- **THEN** the event detail renders in a right-hand pane within the same screen, leaving the calendar visible

#### Scenario: Selecting an event on mobile
- **WHEN** the viewport is `'mobile'` and the user taps an event on the calendar
- **THEN** the event detail navigates to a separate screen (current behavior preserved)

### Requirement: Constrained content width on desktop
Non-calendar screens SHALL constrain content to a readable max-width on desktop to prevent stretched layouts.

#### Scenario: Settings on desktop
- **WHEN** the viewport is `'desktop'` and the Settings screen is open
- **THEN** the form fields are centered within a container of approximately `720px` max-width
