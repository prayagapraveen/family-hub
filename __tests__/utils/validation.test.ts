import {
  validateEmail,
  validatePassword,
  validateConfirmPassword,
  validateEventTitle,
  validateEventTime,
  validateFamilyMemberName,
} from '../../src/utils/validation';

describe('validateEmail', () => {
  it('returns error for empty email', () => {
    expect(validateEmail('')).toBe('Email is required');
    expect(validateEmail('  ')).toBe('Email is required');
  });

  it('returns error for invalid format', () => {
    expect(validateEmail('notanemail')).toBe('Invalid email format');
    expect(validateEmail('missing@domain')).toBe('Invalid email format');
    expect(validateEmail('@no-local.com')).toBe('Invalid email format');
  });

  it('returns null for valid email', () => {
    expect(validateEmail('user@example.com')).toBeNull();
    expect(validateEmail('test.user@domain.co')).toBeNull();
  });
});

describe('validatePassword', () => {
  it('returns error for empty password', () => {
    expect(validatePassword('')).toBe('Password is required');
  });

  it('returns error for short password', () => {
    expect(validatePassword('Ab1')).toBe('Password must be at least 8 characters');
  });

  it('returns error for missing uppercase', () => {
    expect(validatePassword('abcdefg1')).toBe('Password must contain at least one uppercase letter');
  });

  it('returns error for missing digit', () => {
    expect(validatePassword('Abcdefgh')).toBe('Password must contain at least one digit');
  });

  it('returns null for valid password', () => {
    expect(validatePassword('Abcdefg1')).toBeNull();
    expect(validatePassword('MyP@ssw0rd')).toBeNull();
  });
});

describe('validateConfirmPassword', () => {
  it('returns error when empty', () => {
    expect(validateConfirmPassword('pass', '')).toBe('Please confirm your password');
  });

  it('returns error when mismatch', () => {
    expect(validateConfirmPassword('Pass1', 'Pass2')).toBe('Passwords do not match');
  });

  it('returns null when matching', () => {
    expect(validateConfirmPassword('Test1234', 'Test1234')).toBeNull();
  });
});

describe('validateEventTitle', () => {
  it('returns error for empty title', () => {
    expect(validateEventTitle('')).toBe('Event title is required');
    expect(validateEventTitle('   ')).toBe('Event title is required');
  });

  it('returns error for title over 100 chars', () => {
    const longTitle = 'a'.repeat(101);
    expect(validateEventTitle(longTitle)).toBe('Title must be 100 characters or less');
  });

  it('returns null for valid title', () => {
    expect(validateEventTitle('Team Meeting')).toBeNull();
    expect(validateEventTitle('a'.repeat(100))).toBeNull();
  });
});

describe('validateEventTime', () => {
  it('returns error when end is before start', () => {
    expect(validateEventTime('2026-03-01T10:00:00', '2026-03-01T09:00:00')).toBe(
      'End time must be after start time',
    );
  });

  it('returns null when end is after start', () => {
    expect(validateEventTime('2026-03-01T09:00:00', '2026-03-01T10:00:00')).toBeNull();
  });
});

describe('validateFamilyMemberName', () => {
  it('returns error for empty name', () => {
    expect(validateFamilyMemberName('')).toBe('Name is required');
  });

  it('returns error for name over 50 chars', () => {
    expect(validateFamilyMemberName('a'.repeat(51))).toBe('Name must be 50 characters or less');
  });

  it('returns null for valid name', () => {
    expect(validateFamilyMemberName('John')).toBeNull();
  });
});
