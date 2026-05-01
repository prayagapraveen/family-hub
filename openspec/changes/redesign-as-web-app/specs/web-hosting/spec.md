## ADDED Requirements

### Requirement: Production web app is deployed to Firebase Hosting
The production web bundle SHALL be deployed to Firebase Hosting on the same Firebase project as the backend services.

#### Scenario: Manual deploy from a developer machine
- **WHEN** the developer runs `npm run deploy:web` (which runs `expo export -p web` then `firebase deploy --only hosting`)
- **THEN** the bundle in `dist/` is uploaded and the live site at the project's Hosting URL serves the new version within a minute

#### Scenario: Hosting config rewrites all routes to index.html
- **WHEN** a user visits a deep link such as `/calendar/2026-05-01` directly
- **THEN** Firebase Hosting serves `index.html` (SPA fallback) and the client router resolves the route correctly

### Requirement: Pull request previews are generated automatically
Each opened or updated pull request SHALL trigger a build and a Firebase Hosting preview channel deploy, posting the preview URL back to the PR.

#### Scenario: PR opened against main
- **WHEN** a developer opens a PR targeting `main`
- **THEN** a GitHub Action runs `expo export -p web` and `firebase hosting:channel:deploy pr-<number>`, then posts a comment with the preview URL

#### Scenario: PR closed or merged
- **WHEN** a PR is closed or merged
- **THEN** the corresponding preview channel is deleted to avoid clutter and storage cost

### Requirement: Production deploy gated on green CI
Production deploys SHALL only run after lint, type-check, and test jobs all pass on the merging commit.

#### Scenario: CI fails on main
- **WHEN** a commit is merged to `main` and any of `npm run lint`, `npm run type-check`, or `npm test` fail
- **THEN** the deploy step is skipped and a failure notification is sent

#### Scenario: CI passes on main
- **WHEN** a commit is merged to `main` and all checks pass
- **THEN** the deploy step runs `firebase deploy --only hosting` and updates the live site
