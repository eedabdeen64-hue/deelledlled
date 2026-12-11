import { Contact } from '../types/dialer';

// Maps both Latin and Arabic characters to classic phone keypad digits 2-9
const CHAR_TO_T9: Record<string, string> = {
  a: '2', b: '2', c: '2',
  d: '3', e: '3', f: '3',
  g: '4', h: '4', i: '4',
  j: '5', k: '5', l: '5',
  m: '6', n: '6', o: '6',
  p: '7', q: '7', r: '7', s: '7',
  t: '8', u: '8', v: '8',
  w: '9', x: '9', y: '9', z: '9',
  // Arabic T9 mapping
  'ا': '2', 'أ': '2', 'إ': '2', 'آ': '2', 'ب': '2', 'ت': '2', 'ث': '2', 'ة': '2',
  'ج': '3', 'ح': '3', 'خ': '3',
  'د': '4', 'ذ': '4', 'ر': '4', 'ز': '4',
  'س': '5', 'ش': '5', 'ص': '5', 'ض': '5',
  'ط': '6', 'ظ': '6', 'ع': '6', 'غ': '6',
  'ف': '7', 'ق': '7', 'ك': '7', 'ل': '7',
  'م': '8', 'ن': '8', 'ه': '8',
  'و': '9', 'ؤ': '9', 'ي': '9', 'ى': '9', 'ئ': '9',
};

export function normalizeDigits(input: string): string {
  return input.replace(/[^\d+*#]/g, '');
}

export function textToT9Digits(text: string): string {
  return text
    .toLowerCase()
    .split('')
    .map((ch) => CHAR_TO_T9[ch] || '')
    .join('');
}

export interface T9MatchResult {
  contact: Contact;
  matchedNumber: string;
  matchType: 'number' | 'name';
}

export function searchContactsT9(contacts: Contact[], rawQuery: string): T9MatchResult[] {
  const digits = rawQuery.replace(/\D/g, '');
  if (!digits) return [];

  const results: T9MatchResult[] = [];

  for (const contact of contacts) {
    if (contact.isMyCard || contact.isBlocked) continue;

    // 1. Check phone numbers
    const matchedPhone = contact.phones.find((p) => p.number.replace(/\D/g, '').includes(digits));
    if (matchedPhone) {
      results.push({
        contact,
        matchedNumber: matchedPhone.number,
        matchType: 'number',
      });
      continue;
    }

    // 2. Check T9 name
    const fullName = `${contact.firstName} ${contact.lastName}`;
    const nameT9 = textToT9Digits(fullName);
    if (nameT9.includes(digits)) {
      results.push({
        contact,
        matchedNumber: contact.phones[0]?.number || '',
        matchType: 'name',
      });
    }
  }

  return results;
}

export function formatPhoneDisplay(raw: string): string {
  if (!raw) return '';
  if (raw.startsWith('+')) return raw;
  const clean = raw.replace(/\D/g, '');
  if (clean.length <= 3) return raw;
  if (clean.length <= 6) return `${clean.slice(0, 3)} ${clean.slice(3)}`;
  if (clean.length <= 10) return `${clean.slice(0, 3)} ${clean.slice(3, 6)} ${clean.slice(6)}`;
  return raw;
}
