import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Booking, BookingFilters, BookingInput, Page } from './models';

@Injectable({ providedIn: 'root' })
export class BookingService {
  private readonly http = inject(HttpClient);

  list(filters: BookingFilters = {}): Observable<Page<Booking>> {
    let params = new HttpParams();
    if (filters.status) params = params.set('status', filters.status);
    if (filters.clientId) params = params.set('clientId', filters.clientId);
    if (filters.limit) params = params.set('limit', filters.limit);
    if (filters.offset !== undefined) params = params.set('offset', filters.offset);
    return this.http.get<Page<Booking>>('/bookings', { params });
  }

  get(id: string): Observable<Booking> {
    return this.http.get<Booking>(this.url(id));
  }

  create(input: BookingInput): Observable<Booking> {
    return this.http.post<Booking>('/bookings', input);
  }

  update(id: string, input: BookingInput): Observable<Booking> {
    return this.http.put<Booking>(this.url(id), input);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(this.url(id));
  }

  private url(id: string): string {
    return `/bookings/${encodeURIComponent(id)}`;
  }
}
