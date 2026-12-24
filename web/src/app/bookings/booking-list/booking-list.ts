import { Component, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { map } from 'rxjs';
import { BookingService } from '../../core/booking.service';
import { isBookingStatus } from '../../core/booking-status-helpers';
import { BookingStatus } from '../../core/models';
import { toLoadState } from '../../load-state';
import { BookingTable } from '../booking-table/booking-table';
import { StatusFilter } from '../status-filter/status-filter';

@Component({
  imports: [MatButtonModule, RouterLink, BookingTable, StatusFilter],
  selector: 'app-booking-list',
  styleUrl: './booking-list.css',
  templateUrl: './booking-list.html',
})
export class BookingList {
  readonly status = input('');

  private readonly router = inject(Router);
  private readonly bookingService = inject(BookingService);

  protected readonly selectedStatus = computed(() => {
    const status = this.status();
    return status && isBookingStatus(status) ? status : null;
  });

  protected readonly state = toSignal(
    toLoadState(this.bookingService.list({ limit: 200 }).pipe(map((page) => page.items))),
    { initialValue: { loading: true, error: null, data: null } },
  );

  protected readonly filteredBookings = computed(() => {
    const data = this.state().data ?? [];
    const status = this.selectedStatus();
    if (status === null) return data;
    return data.filter((b) => b.status === status);
  });

  protected readonly emptyMessage = computed(() => {
    const status = this.selectedStatus();
    return status === null ? 'No bookings yet' : 'No bookings in ' + status;
  });

  protected changeStatus(status: BookingStatus | null): void {
    this.router.navigate(['/bookings'], {
      queryParams: { status },
    });
  }
}
