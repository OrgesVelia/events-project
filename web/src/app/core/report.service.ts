import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable} from 'rxjs';
import { BookingPipeline } from './models';

@Injectable({providedIn: 'root'})
export class ReportService{
    private readonly http = inject(HttpClient)

    getPipeline(): Observable<BookingPipeline>{
        return this.http.get<BookingPipeline>('/reports/booking-pipeline')
    }
}