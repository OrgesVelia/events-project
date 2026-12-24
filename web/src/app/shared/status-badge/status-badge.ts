import { Component, computed, input } from '@angular/core';
import { BookingStatus } from '../../core/models';
import { statusClass } from '../../core/booking-status-helpers';

@Component({
  imports: [],
  selector: 'app-status-badge',
  styleUrl: './status-badge.css',
  templateUrl: './status-badge.html',
})
export class StatusBadge {
  readonly status = input.required<BookingStatus>();

  protected readonly cssClass = computed(()=>statusClass(this.status()))
}
