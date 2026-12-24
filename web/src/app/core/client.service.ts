import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable } from 'rxjs';
import { Booking, Client, ClientDetail, ClientFilters, ClientInput, ItemList, Page, Planner } from './models';

@Injectable({ providedIn: 'root' })
export class ClientService {
  private readonly http = inject(HttpClient);

  list(filters: ClientFilters = {}): Observable<Page<Client>> {
    let params = new HttpParams();
    if (filters.q) params = params.set('q', filters.q);
    if (filters.industry) params = params.set('industry', filters.industry);
    if (filters.type) params = params.set('type', filters.type);
    if (filters.limit !== undefined) params = params.set('limit', filters.limit);
    if (filters.offset !== undefined) params = params.set('offset', filters.offset);
    return this.http.get<Page<Client>>('/clients', { params });
  }

  get(id: string): Observable<Client> {
    return this.http.get<Client>(this.url(id));
  }

  getPlanners(id: string): Observable<Planner[]> {
    return this.http.get<ItemList<Planner>>(`${this.url(id)}/planners`).pipe(map((list) => list.items));
  }

  getBookings(id: string): Observable<Booking[]> {
    return this.http.get<ItemList<Booking>>(`${this.url(id)}/bookings`).pipe(map((list) => list.items));
  }

  getDetail(id: string): Observable<ClientDetail> {
    return forkJoin({
      client: this.get(id),
      planners: this.getPlanners(id),
      bookings: this.getBookings(id),
    });
  }

  create(input: ClientInput): Observable<Client> {
    return this.http.post<Client>('/clients', input);
  }

  update(id: string, input: ClientInput): Observable<Client> {
    return this.http.put<Client>(this.url(id), input);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(this.url(id));
  }

  private url(id: string): string {
    return `/clients/${encodeURIComponent(id)}`;
  }
}
