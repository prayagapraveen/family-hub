import { parseISO, isBefore } from 'date-fns';
import { MAX_TITLE_LENGTH, MAX_NAME_LENGTH, MIN_PASSWORD_LENGTH } from './constants';

export function validateEmail(email: string): string | null {
  if (!email.trim()) return 'Email is required';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Invalid email format';
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return 'Password is required';
  if (password.length < MIN_PASSWORD_LENGTH) return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  if (!/[A-Z]/.test(password)) return 'Password must contain at least one uppercase letter';
  if (!/[0-9]/.test(password)) return 'Password must contain at least one digit';
  return null;
}

export function validateConfirmPassword(password: string, confirmPassword: string): string | null {
  if (!confirmPassword) return 'Please confirm your password';
  if (password !== confirmPassword) return 'Passwords do not match';
  return null;
}

export function validateEventTitle(title: string): string | null {
  if (!title.trim()) return 'Event title is required';
  if (title.length > MAX_TITLE_LENGTH) return `Title must be ${MAX_TITLE_LENGTH} characters or less`;
  return null;
}

export function validateEventTime(startTime: string, endTime: string): string | null {
  if (isBefore(parseISO(endTime), parseISO(startTime))) return 'End time must be after start time';
  return null;
}

export function validateFamilyMemberName(name: string): string | null {
  if (!name.trim()) return 'Name is required';
  if (name.length > MAX_NAME_LENGTH) return `Name must be ${MAX_NAME_LENGTH} characters or less`;
  return null;
}
