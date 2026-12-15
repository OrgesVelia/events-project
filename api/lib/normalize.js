const INDUSTRIES = [
  'Technology',
  'Pharmaceuticals',
  'Financial Services',
  'Professional Associations',
  'Automotive',
  'Insurance',
  'Education',
  'Retail',
];
const CLIENT_TYPES = ['Repeat Client', 'Prospect', 'Agency'];

// Trim a string. Empty after trimming, or not a string: missing (null).
export function trimText(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (trimmed === '') return null;
  return trimmed;
}

// Match a list ignoring case. Returns the list's spelling, or null.
function matchFromList(value, list) {
  const t = trimText(value);
  if (t === null) return null;
  return list.find((item) => item.toLowerCase() === t.toLowerCase()) ?? null;
}

// Missing or unrecognized: null.
export function normalizeIndustry(value) {
  return matchFromList(value, INDUSTRIES);
}

// Missing or unrecognized: 'Prospect'.
export function normalizeClientType(value) {
  return matchFromList(value, CLIENT_TYPES) ?? 'Prospect';
}



