## ADDED Requirements

### Requirement: Fast wish entry
The system SHALL let a family member add a wish with a person, a category, and the wish text as the only required inputs, with priority, date/timeframe, meal subcategory, notes, and a link all optional. Adding a wish SHALL record the creator via authorship and be family-scoped.

#### Scenario: Quick add with the essentials
- **WHEN** a member selects a person, picks a category, types the wish, and saves
- **THEN** the wish is created with status New and the creator recorded

#### Scenario: Wish text required
- **WHEN** a member tries to save without wish text
- **THEN** the save is blocked with a clear validation message

#### Scenario: Person can be a member or Everyone
- **WHEN** the person is set to "Everyone/Family"
- **THEN** the wish is attributed to the whole family rather than one member

### Requirement: Categories with meal subcategory
The system SHALL provide predefined, emoji-tagged categories — Vacation, Gift, Meals, Weekend, General — selectable from a list, and SHALL offer a meal subcategory (Breakfast/Lunch/Dinner/Snacks) only when the category is Meals.

#### Scenario: Meal subcategory appears for meals
- **WHEN** a member selects the Meals category
- **THEN** a subcategory choice (Breakfast/Lunch/Dinner/Snacks) is offered

#### Scenario: No subcategory for non-meals
- **WHEN** a member selects any non-Meals category
- **THEN** no meal subcategory is shown

### Requirement: Shared visibility with filtering and sorting
All family members SHALL see all wishes. The system SHALL allow filtering by person, category, and status, and sorting by priority, date added, or date needed.

#### Scenario: Filter by person
- **WHEN** a member filters by a person
- **THEN** only that person's wishes are shown

#### Scenario: Filter by category
- **WHEN** a member filters by the Vacation category
- **THEN** only vacation wishes are shown

#### Scenario: Sort by priority
- **WHEN** a member sorts by priority
- **THEN** high-priority wishes appear first

### Requirement: Status lifecycle
Each wish SHALL have a status of New, Planned, Completed, or Dropped. Any family member SHALL be able to change a wish's status inline; the change SHALL be visible to the family in real time.

#### Scenario: Mark planned
- **WHEN** a member sets a wish to Planned
- **THEN** its status updates to Planned for everyone

#### Scenario: Drop a wish
- **WHEN** a member marks a wish Dropped
- **THEN** it is retained but shown as dropped (and may be hidden by the default filter)

### Requirement: Edit and delete own wishes
The system SHALL let the wish's creator edit its content (text, category, person, priority, date, notes, link) and delete it (with confirmation). Status changes are not restricted to the creator.

#### Scenario: Creator edits content
- **WHEN** the creator edits their wish
- **THEN** the changes save and authorship update fields are set

#### Scenario: Delete with confirmation
- **WHEN** the creator deletes a wish and confirms
- **THEN** the wish is removed for the family

### Requirement: Voting on wishes
The system SHALL let an account-holding family member cast or remove a single vote (❤️) per wish and SHALL show the vote count, to help choose between options.

#### Scenario: Vote and see the count
- **WHEN** a member votes on a wish
- **THEN** the wish's vote count increases by one and reflects that the member has voted

#### Scenario: Toggle a vote off
- **WHEN** a member who already voted votes again
- **THEN** their vote is removed and the count decreases by one

#### Scenario: One vote per member
- **WHEN** a member votes multiple times without un-voting
- **THEN** the wish counts at most one vote from that member
