const ALPHABETIC_SURNAME = /^[A-Za-z][A-Za-z'’-]+$/;

export function defaultFamilyName(displayName: string | null | undefined): string {
  const name = (displayName ?? '').trim();
  if (!name) return 'My Family';

  const tokens = name.split(/\s+/).filter(Boolean);
  if (tokens.length >= 2) {
    const last = tokens[tokens.length - 1];
    if (last.length >= 2 && ALPHABETIC_SURNAME.test(last)) {
      return `The ${last} Family`;
    }
  }

  return `${name}'s Family`;
}
