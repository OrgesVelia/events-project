import { HttpErrorResponse } from '@angular/common/http';
import { AbstractControl, FormGroup, ValidatorFn } from '@angular/forms';
import { errorMessage, isApiErrorBody } from '../api.error';

export const PHONE_PATTERN = /^\d{3}-\d{3}-\d{4}$/;

export function emptyToNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

export function fieldError(control: AbstractControl | null, label: string, patternHint?: string): string | null {
  if (!control || !control.errors || !control.touched) return null;
  const errors = control.errors;
  if (errors['server']) return errors['server'];
  if (errors['required']) return `${label} is required.`;
  if (errors['maxlength']) return `${label} must be at most ${errors['maxlength'].requiredLength} characters.`;
  if (errors['min']) return `${label} must be at least ${errors['min'].min}.`;
  if (errors['email']) return `${label} must be a valid email address.`;
  if (errors['pattern']) return patternHint ?? `${label} is not in the right format.`;
  return `${label} is not valid.`;
}

export function showServerError(form: FormGroup, err: unknown): string | null {
  if (err instanceof HttpErrorResponse && isApiErrorBody(err.error) && err.error.field) {
    const control = form.get(err.error.field);
    if (control) {
      control.setErrors({ server: err.error.message });
      control.markAsTouched();
      return null;
    }
  }
  return errorMessage(err);
}

export const completedNeedsValue: ValidatorFn = (group) => {
  const status = group.get('status')?.value;
  const value = group.get('contractValue')?.value;
  if (status === 'Completed' && !(typeof value === 'number' && value > 0)) {
    return { completedNeedsValue: true };
  }
  return null;
};
