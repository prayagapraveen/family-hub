import { buildJoinUrl, parseJoinUrl } from '../../src/utils/joinUrl';

describe('joinUrl', () => {
  const ORIG_HOST = process.env.EXPO_PUBLIC_APP_HOST;

  afterEach(() => {
    if (ORIG_HOST === undefined) delete process.env.EXPO_PUBLIC_APP_HOST;
    else process.env.EXPO_PUBLIC_APP_HOST = ORIG_HOST;
  });

  describe('buildJoinUrl', () => {
    it('uses EXPO_PUBLIC_APP_HOST when set', () => {
      process.env.EXPO_PUBLIC_APP_HOST = 'https://family-hub.app';
      expect(buildJoinUrl('123456')).toBe('https://family-hub.app/join?code=123456');
    });

    it('strips trailing slash from host', () => {
      process.env.EXPO_PUBLIC_APP_HOST = 'https://family-hub.app/';
      expect(buildJoinUrl('123456')).toBe('https://family-hub.app/join?code=123456');
    });

    it('encodes the code parameter', () => {
      process.env.EXPO_PUBLIC_APP_HOST = 'https://x.test';
      expect(buildJoinUrl('123 456')).toBe('https://x.test/join?code=123%20456');
    });
  });

  describe('parseJoinUrl', () => {
    it('extracts a valid 6-digit code', () => {
      const result = parseJoinUrl('https://family-hub.app/join?code=342817');
      expect(result).toEqual({ code: '342817', malformed: false });
    });

    it('flags malformed code', () => {
      const result = parseJoinUrl('https://family-hub.app/join?code=abc');
      expect(result).toEqual({ code: null, malformed: true });
    });

    it('flags too-short codes as malformed', () => {
      expect(parseJoinUrl('https://x/join?code=123').malformed).toBe(true);
    });

    it('returns null code without error when no param present', () => {
      expect(parseJoinUrl('https://family-hub.app/join')).toEqual({
        code: null,
        malformed: false,
      });
    });

    it('flags totally invalid url as malformed', () => {
      expect(parseJoinUrl('not a url at all !!!').malformed).toBe(false);
    });
  });
});
