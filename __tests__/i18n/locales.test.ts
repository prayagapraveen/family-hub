import en from '../../src/i18n/locales/en.json';
import de from '../../src/i18n/locales/de.json';
import fr from '../../src/i18n/locales/fr.json';
import itLocale from '../../src/i18n/locales/it.json';
import es from '../../src/i18n/locales/es.json';

function flatten(obj: Record<string, unknown>, prefix = ''): string[] {
  const out: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object') out.push(...flatten(v as Record<string, unknown>, key));
    else out.push(key);
  }
  return out;
}

describe('i18n locale key parity', () => {
  const enKeys = flatten(en as Record<string, unknown>);
  const others: Record<string, Record<string, unknown>> = { de, fr, it: itLocale, es };

  for (const [name, res] of Object.entries(others)) {
    it(`${name} has every key present in en`, () => {
      const keys = new Set(flatten(res));
      const missing = enKeys.filter((k) => !keys.has(k));
      expect(missing).toEqual([]);
    });

    it(`${name} has no extra keys beyond en`, () => {
      const enSet = new Set(enKeys);
      const extra = flatten(res).filter((k) => !enSet.has(k));
      expect(extra).toEqual([]);
    });
  }
});
