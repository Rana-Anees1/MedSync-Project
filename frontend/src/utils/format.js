export const pct = (v) => `${Math.round(v * 100)}%`;

export const initials = (name = '') =>
  name
    .replace(/^(Dr\.|Nurse)\s+/i, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

export const plural = (n, word, pluralWord) => `${n} ${n === 1 ? word : pluralWord || `${word}s`}`;

/* ---------- CNIC / B-Form (13 digits, shown as 12345-1234567-1) ---------- */
export const cnicDigits = (v = '') => String(v).replace(/\D/g, '');
export const isCnic = (v = '') => /^\d{13}$/.test(cnicDigits(v));
export const formatCnic = (v = '') => {
  const d = cnicDigits(v).slice(0, 13);
  if (d.length <= 5) return d;
  if (d.length <= 12) return `${d.slice(0, 5)}-${d.slice(5)}`;
  return `${d.slice(0, 5)}-${d.slice(5, 12)}-${d.slice(12)}`;
};
/** Hide the middle seven digits: 37405-*******-1 */
export const maskCnic = (v = '') => {
  const d = cnicDigits(v);
  return d.length === 13 ? `${d.slice(0, 5)}-*******-${d.slice(12)}` : '';
};
