import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Planner, PlannerInput } from './models';

@Injectable({ providedIn: 'root' })
export class PlannerService {
  private readonly http = inject(HttpClient);

  get(id: string): Observable<Planner> {
    return this.http.get<Planner>(this.url(id));
  }

  create(input: PlannerInput): Observable<Planner> {
    return this.http.post<Planner>('/planners', input);
  }

  update(id: string, input: PlannerInput): Observable<Planner> {
    return this.http.put<Planner>(this.url(id), input);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(this.url(id));
  }

  private url(id: string): string {
    return `/planners/${encodeURIComponent(id)}`;
  }
}
