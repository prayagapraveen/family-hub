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

export type FamilyStackParamList = {
  FamilyList: undefined;
  AddFamilyMember: undefined;
  EditFamilyMember: { memberId: string };
};

export type SettingsStackParamList = {
  SettingsMain: undefined;
  NotificationPrefs: undefined;
  ThemeSettings: undefined;
  Labels: undefined;
  TitlePresets: undefined;
};

export type MainTabParamList = {
  CalendarTab: NavigatorScreenParams<CalendarStackParamList>;
  FamilyTab: NavigatorScreenParams<FamilyStackParamList>;
  SettingsTab: NavigatorScreenParams<SettingsStackParamList>;
};

export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList>;
  Main: NavigatorScreenParams<MainTabParamList>;
};

export type AuthScreenProps<T extends keyof AuthStackParamList> = NativeStackScreenProps<AuthStackParamList, T>;
export type CalendarScreenProps<T extends keyof CalendarStackParamList> = NativeStackScreenProps<CalendarStackParamList, T>;
export type FamilyScreenProps<T extends keyof FamilyStackParamList> = NativeStackScreenProps<FamilyStackParamList, T>;
export type SettingsScreenProps<T extends keyof SettingsStackParamList> = NativeStackScreenProps<SettingsStackParamList, T>;

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
