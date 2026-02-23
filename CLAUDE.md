# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Family Hub** is a cross-platform mobile app (Android + iOS) for family schedule and appointment management, built with React Native + Expo. The initial MVP focuses on a **Day Planner** section for managing family appointments. Future sections will be added later.

Requirements document: `docs/FamilyHubProjectPrompt.txt`

## Tech Stack

- **Framework**: React Native with Expo (managed workflow, SDK 52)
- **Language**: TypeScript (strict mode)
- **State Management**: Redux Toolkit (`@reduxjs/toolkit` + `react-redux`)
- **Navigation**: React Navigation v7 (native-stack + bottom-tabs)
- **Backend**: Firebase (Auth, Firestore, FCM, Analytics, Crashlytics) via `@react-native-firebase`
- **Notifications**: `expo-notifications` + Firebase Cloud Messaging
- **Date handling**: `date-fns`
- **Calendar UI**: `react-native-calendars`
- **Local storage**: `@react-native-async-storage/async-storage`

## Build & Development Commands

```bash
npm start            # Start Expo dev server
npm run android      # Run on Android emulator/device
npm run ios          # Run on iOS simulator/device
npm test             # Run Jest tests
npm run lint         # ESLint check
npm run lint:fix     # ESLint auto-fix
npm run type-check   # TypeScript check (tsc --noEmit)
npm run format       # Prettier format src/
```

## Code Organization

- **Screens**: `src/screens/[FeatureName]/[ScreenName]Screen.tsx`
- **Components**: `src/components/[ComponentName]/index.tsx`
- **Navigation**: `src/navigation/[NavigatorName]Navigator.tsx`
- **Services**: `src/services/firebase/[serviceName].ts`
- **Store**: `src/store/slices/[featureName]Slice.ts`
- **Hooks**: `src/hooks/use[HookName].ts`
- **Types**: `src/types/[domain].ts`
- **Theme**: `src/theme/` (colors, typography, spacing)
- **Utils**: `src/utils/[utilName].ts`
- **Tests**: `__tests__/[category]/`

Path aliases: `@/` maps to `src/` (configured in `tsconfig.json` and `babel.config.js`).

## Key Domain Concepts

- **Primary user** registers with email, then adds family members (spouse, kids, parents)
- Events have: title, location, start/end time, recurrence, notes
- **Conflict detection**: when scheduling, show other family members' appointments (1hr before, during, after)
- **Notifications**: daily summary at ~8:30 PM for next day; 1-hour pre-event reminders
- **Calendar views**: day, week, month with filters per family member
- Users can customize labels, notification preferences, and themes

## Branch Strategy

1. Create feature branches: `feature/[feature-name]`
2. Use conventional commits: `feat:`, `fix:`, `refactor:`, etc.
3. Run `npm run lint` and `npm run type-check` before commits
4. Test on Android and iOS before merging

## Mobile-Specific Standards

- Use React Native's built-in components before third-party libraries
- Implement proper error boundaries for crash prevention
- Use AsyncStorage for local data persistence
- Follow platform-specific design guidelines (Material Design on Android, HIG on iOS)
- Use FlatList for large datasets, never ScrollView
- Implement proper memoization with React.memo and useMemo

## Design Principles

- Minimize steps for common actions (event creation should be fast)
- Visually indicate conflicting/overlapping appointments
- Support accessibility: screen readers, high contrast, large touch targets (min 48dp)
- Material Design guidelines for consistency
- Subtle animations for transitions and feedback
