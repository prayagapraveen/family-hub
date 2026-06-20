import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { NavigatorScreenParams } from '@react-navigation/native';

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
};

export type CalendarStackParamList = {
  CalendarMain: undefined;
  EventDetail: { eventId: string };
  CreateEvent: { date?: string };
  EditEvent: { eventId: string };
};

export type PickupsStackParamList = {
  PickupsMain: undefined;
  AddEditPickup: { pickupId?: string; template?: string } | undefined;
  PickupDetail: { pickupId: string };
};

export type WishlistStackParamList = {
  WishlistMain: undefined;
  AddEditWish: { wishId?: string } | undefined;
};

export type HealthStackParamList = {
  HealthMain: undefined;
  LogHealthEntry: { entryId?: string; metricType?: 'weight' | 'bp' | 'sugar' } | undefined;
  HealthProfile: undefined;
  FamilyHealth: undefined;
};

export type FamilyStackParamList = {
  FamilyList: undefined;
  AddFamilyMember: undefined;
  EditFamilyMember: { memberId: string };
  InvitationShare: undefined;
};

export type OnboardingStackParamList = {
  OnboardingHome: undefined;
  JoinFamily: { code?: string };
};

export type SettingsStackParamList = {
  SettingsMain: undefined;
  NotificationPrefs: undefined;
  ThemeSettings: undefined;
  Labels: undefined;
  TitlePresets: undefined;
  Language: undefined;
};

export type ShoppingStackParamList = {
  ShoppingMain: undefined;
};

export type ChoresStackParamList = {
  ChoresMain: undefined;
  AddEditChore: { choreId?: string } | undefined;
  Leaderboard: undefined;
  Rewards: undefined;
  Fairness: undefined;
  MemberProgress: { memberId: string };
};

export type SpendingStackParamList = {
  SpendingMain: undefined;
  BillDetail: { billId: string };
  Insights: undefined;
  PriceComparison: undefined;
};

export type MainTabParamList = {
  CalendarTab: NavigatorScreenParams<CalendarStackParamList>;
  ShoppingTab: NavigatorScreenParams<ShoppingStackParamList>;
  SpendingTab: NavigatorScreenParams<SpendingStackParamList>;
  PickupsTab: NavigatorScreenParams<PickupsStackParamList>;
  HealthTab: NavigatorScreenParams<HealthStackParamList>;
  WishlistTab: NavigatorScreenParams<WishlistStackParamList>;
  ChoresTab: NavigatorScreenParams<ChoresStackParamList>;
  FamilyTab: NavigatorScreenParams<FamilyStackParamList>;
  SettingsTab: NavigatorScreenParams<SettingsStackParamList>;
};

export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList>;
  Onboarding: NavigatorScreenParams<OnboardingStackParamList>;
  Main: NavigatorScreenParams<MainTabParamList>;
  Loading: undefined;
};

export type AuthScreenProps<T extends keyof AuthStackParamList> = NativeStackScreenProps<AuthStackParamList, T>;
export type CalendarScreenProps<T extends keyof CalendarStackParamList> = NativeStackScreenProps<CalendarStackParamList, T>;
export type FamilyScreenProps<T extends keyof FamilyStackParamList> = NativeStackScreenProps<FamilyStackParamList, T>;
export type SettingsScreenProps<T extends keyof SettingsStackParamList> = NativeStackScreenProps<SettingsStackParamList, T>;
export type ShoppingScreenProps<T extends keyof ShoppingStackParamList> = NativeStackScreenProps<ShoppingStackParamList, T>;
export type ChoresScreenProps<T extends keyof ChoresStackParamList> = NativeStackScreenProps<ChoresStackParamList, T>;
export type SpendingScreenProps<T extends keyof SpendingStackParamList> = NativeStackScreenProps<SpendingStackParamList, T>;
export type OnboardingScreenProps<T extends keyof OnboardingStackParamList> = NativeStackScreenProps<OnboardingStackParamList, T>;

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
