const FORBIDDEN_PATTERNS = [
  /^(\d)\1{5}$/,
  /^012345$/,
  /^123456$/,
  /^234567$/,
  /^345678$/,
  /^456789$/,
  /^987654$/,
  /^876543$/,
  /^765432$/,
  /^654321$/,
  /^543210$/,
];

const getRandom32 = (): number => {
  const cryptoObj =
    typeof globalThis !== 'undefined' && (globalThis as any).crypto
      ? (globalThis as any).crypto
      : null;
  if (cryptoObj?.getRandomValues) {
    const arr = new Uint32Array(1);
    cryptoObj.getRandomValues(arr);
    return arr[0];
  }
  return Math.floor(Math.random() * 0xffffffff);
};

export function generateCode(): string {
  for (let attempt = 0; attempt < 50; attempt++) {
    const n = getRandom32() % 1_000_000;
    const code = n.toString().padStart(6, '0');
    if (!FORBIDDEN_PATTERNS.some((re) => re.test(code))) {
      return code;
    }
  }
  return getRandom32().toString().padStart(6, '0').slice(0, 6);
}

export function isValidCodeShape(value: unknown): value is string {
  return typeof value === 'string' && /^\d{6}$/.test(value);
}
