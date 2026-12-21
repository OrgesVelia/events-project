export const INDUSTRIES = [
  'Technology',
  'Pharmaceuticals',
  'Financial Services',
  'Professional Associations',
  'Automotive',
  'Insurance',
  'Education',
  'Retail',
];

export const CLIENT_TYPES = [
  'Repeat Client', 
  'Prospect', 
  'Agency'
];

export const STATUS_TYPES = [
  'Inquiry', 
  'Tentative Hold', 
  'Contract Sent', 
  'Deposit Received', 
  'Completed', 
  'Cancelled'
];

// Trim a string. Empty after trimming, or not a string: missing (null).
export function trimText(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (trimmed === '') return null;
  return trimmed;
}

// Match a list ignoring case. Returns the list's spelling, or null.
export function matchFromList(value, list) {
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

export function normalizeAnnualEventBudget(value){
  
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value !== 'string') return null
  let cleanedValue = trimText(value)
  if (cleanedValue === null) return null
  cleanedValue = cleanedValue.replaceAll('$', '').replaceAll(',', '')
  if (cleanedValue === '') return null
  const numberValue = Number(cleanedValue)
  if (!Number.isFinite(numberValue)) return null
  return numberValue
}

export function normalizePhoneNumber(value){
  if (typeof value !== 'string') return null
  let cleanedValue = value.replace(/\D/g,'')
  if (cleanedValue.length > 11) return null;
  if (cleanedValue.length === 11 ) {
    if (cleanedValue[0]==='1'){
      cleanedValue = cleanedValue.slice(1,11)
    }else{
      return null
    }
    const phoneNumber = cleanedValue.slice(0,3) + '-' + cleanedValue.slice(3,6) + '-' + cleanedValue.slice(6)
    return phoneNumber
  }
  if(cleanedValue.length === 10){
    const phoneNumber = cleanedValue.slice(0,3) + '-' + cleanedValue.slice(3,6) + '-' + cleanedValue.slice(6)
    return phoneNumber
  }
  return null

}

export function normalizeEmail(value){
  const trimmedEmail = trimText(value)
  if (trimmedEmail === null) return null
  return trimmedEmail.toLowerCase()
}

export function normalizeStatus(value){
  const trimmedStatus = trimText(value)
  if (trimmedStatus === null) return null
  const cleanedStatus = trimmedStatus.replaceAll("-",' ').replaceAll("_",' ').replaceAll(/ {2,}/g, " ")
  return matchFromList(cleanedStatus,STATUS_TYPES)
}


export function normalizeEventDate(value){
  const date = trimText(value)
  if (date === null) return null
  if (/^\d{4}-\d{2}-\d{2}/.test(date)) return date.slice(0, 10); 
  const match = date.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (match) return `${match[3]}-${match[1]}-${match[2]}`;
  return null;
}
