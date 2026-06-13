import { parseISO, isBefore } from 'date-fns';
import { MAX_TITLE_LENGTH, MAX_NAME_LENGTH, MIN_PASSWORD_LENGTH } from './constants';
import i18n from '../i18n';

// Pure helpers — called outside React, so they read the active language via the
// i18n singleton (i18n.t) rather than the useTranslation hook. Messages
// re-translate on the next validation pass after a language switch.
const t = (key: string, opts?: Record<string, unknown>) => i18n.t(`validation.${key}`, opts);

export function validateEmail(email: string): string | null {
  if (!email.trim()) return t('emailRequired');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return t('emailInvalid');
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return t('passwordRequired');
  if (password.length < MIN_PASSWORD_LENGTH) return t('passwordMinLength', { count: MIN_PASSWORD_LENGTH });
  if (!/[A-Z]/.test(password)) return t('passwordUppercase');
  if (!/[0-9]/.test(password)) return t('passwordDigit');
  return null;
}

export function validateConfirmPassword(password: string, confirmPassword: string): string | null {
  if (!confirmPassword) return t('confirmRequired');
  if (password !== confirmPassword) return t('passwordsNoMatch');
  return null;
}

export function validateEventTitle(title: string): string | null {
  if (!title.trim()) return t('eventTitleRequired');
  if (title.length > MAX_TITLE_LENGTH) return t('eventTitleMax', { count: MAX_TITLE_LENGTH });
  return null;
}

export function validateEventTime(startTime: string, endTime: string): string | null {
  if (isBefore(parseISO(endTime), parseISO(startTime))) return t('endAfterStart');
  return null;
}

export function validateFamilyMemberName(name: string): string | null {
  if (!name.trim()) return t('nameRequired');
  if (name.length > MAX_NAME_LENGTH) return t('nameMax', { count: MAX_NAME_LENGTH });
  return null;
}
