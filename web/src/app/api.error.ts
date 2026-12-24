import { HttpErrorResponse } from "@angular/common/http";

export interface ApiErrorBody {
    error: string;
    message: string;
    field?: string | null;
}

export function isApiErrorBody(value: unknown): value is ApiErrorBody {
    return (
        typeof value === 'object' &&
        value !== null &&
        'message' in value &&
        typeof value.message === 'string'
    )
}

export function errorMessage(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
        if (err.status === 0) return 'The server could not be reached.'
        if (isApiErrorBody(err.error)) return err.error.message
        return err.message
    }
    return 'Something went wrong.'
}