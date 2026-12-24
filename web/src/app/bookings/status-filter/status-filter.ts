import { Component, input, output } from '@angular/core';
import { BookingStatus, STATUS_TYPES } from '../../core/models';
import { isBookingStatus } from '../../core/booking-status-helpers';

@Component({
  imports: [],
  selector: 'app-status-filter',
  styleUrl: './status-filter.css',
  templateUrl: './status-filter.html',
})
export class StatusFilter {
  readonly status = input<BookingStatus | null>(null);
  readonly statusChange = output<BookingStatus | null>();

  protected readonly statuses = STATUS_TYPES;

  protected onChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.statusChange.emit(isBookingStatus(value) ? value : null);
  }
}
