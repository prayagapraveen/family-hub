export const APP_NAME = 'Family Hub';
export const DEFAULT_REMINDER_MINUTES = 60;
export const DEFAULT_SUMMARY_TIME = '20:30';
export const MEMBER_COLORS = [
  '#4CAF50', '#2196F3', '#FF9800', '#9C27B0',
  '#F44336', '#00BCD4', '#795548', '#607D8B',
];
export const MAX_TITLE_LENGTH = 100;
export const MAX_NAME_LENGTH = 50;
export const MIN_PASSWORD_LENGTH = 8;

export const DEFAULT_TITLE_PRESETS = [
  'School',
  'Therapy',
  'Course',
  'Doctor',
  'Dentist',
  'Sport',
  'Visit friends',
  'Invite Guests',
] as const;

export const AUTO_PROMOTE_THRESHOLD = 3;

// Sentinel attendee ids stored as familyMemberId on events when the
// appointment is for the user themselves or the whole family rather than
// a specific family member.
export const ATTENDEE_SELF = '__self__';
export const ATTENDEE_ALL = '__all__';
