import { z } from 'zod';
import { ValidationError } from './errors.js';
import { INDUSTRIES,CLIENT_TYPES, STATUS_TYPES} from './normalize.js';

// a z.object enforces valdiation on object creation and drops any keys not present in schema.
export const clientEntrySchema = z.object({
  name: z.string().trim().min(1).max(120),
  industry: z.enum(INDUSTRIES).nullable().default(null),
  type: z.enum(CLIENT_TYPES).default('Prospect'),
  website: z.string().trim().max(200).transform((v) => v === '' ? null : v).nullable().default(null),
  phone: z.string().regex(/^\d{3}-\d{3}-\d{4}$/, 'phone must be NNN-NNN-NNNN').nullable().default(null),
  annualEventBudget: z.number().int().min(0).nullable().default(null),
});

export function parseClientEntry(body) {
  const result = clientEntrySchema.safeParse(body);
  if (result.success) return result.data;
  const [issue] = result.error.issues;
  throw new ValidationError(issue.message, issue.path.join('.') || 'body');
}


export const plannerEntrySchema = z.object({
  clientId: z.string().trim().min(1),
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().min(1).max(60),
  email: z.string().trim().toLowerCase().pipe(z.email()).nullable().default(null),
  phone: z.string().regex(/^\d{3}-\d{3}-\d{4}$/, 'phone must be NNN-NNN-NNNN').nullable().default(null),
  title: z.string().trim().max(100).nullable().default(null),
});

export function parsePlannerEntry(body) {
  const result = plannerEntrySchema.safeParse(body);
  if (result.success) return result.data;
  const [issue] = result.error.issues;
  throw new ValidationError(issue.message, issue.path.join('.') || 'body');
}

export const bookingEntrySchema = z.object({
  clientId: z.string().trim().min(1),
  plannerId: z.string().trim().min(1).nullable().default(null),
  name: z.string().trim().min(1).max(120),
  status: z.enum(STATUS_TYPES),
  contractValue: z.number().min(0).multipleOf(0.01).transform((v) => Math.round(v * 100) / 100),
  eventDate: z.iso.date(),
});


export function parseBookingEntry(body) {
  const result = bookingEntrySchema.safeParse(body);
  if (result.success) return result.data;
  const [issue] = result.error.issues;
  throw new ValidationError(issue.message, issue.path.join('.') || 'body');
}