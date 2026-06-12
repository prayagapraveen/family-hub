import { isValidCodeShape } from './inviteCode';

export const JOIN_PATH = '/join';

function getBaseHost(): string {
  const fromEnv = process.env.EXPO_PUBLIC_APP_HOST;
  if (fromEnv) return fromEnv.replace(/\/$/, '');
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/$/, '');
  }
  return '';
}

export function buildJoinUrl(code: string): string {
  return `${getBaseHost()}${JOIN_PATH}?code=${encodeURIComponent(code)}`;
}

export interface ParsedJoinUrl {
  code: string | null;
  malformed: boolean;
}

export function parseJoinUrl(url: string): ParsedJoinUrl {
  try {
    const parsed = new URL(url, getBaseHost() || 'https://placeholder.local');
    const raw = parsed.searchParams.get('code');
    if (raw == null) return { code: null, malformed: false };
    if (isValidCodeShape(raw)) return { code: raw, malformed: false };
    return { code: null, malformed: true };
  } catch {
    return { code: null, malformed: true };
  }
}
