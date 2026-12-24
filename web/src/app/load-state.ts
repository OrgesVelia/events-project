import { catchError, map, Observable, of } from "rxjs";
import { errorMessage } from "./api.error";

export interface LoadState<T> {
    loading: boolean;
    error: string | null;
    data: T | null
}

export function toLoadState<T>(source: Observable<T>): Observable<LoadState<T>> {
    return source.pipe(
        map((data) => ({ loading: false, error: null, data })),
        catchError((err: unknown) => of({ loading: false, error: errorMessage(err), data: null }))
    );
}