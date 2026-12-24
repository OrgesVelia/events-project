import { AfterViewInit, Component, computed, effect, input, viewChild } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { Booking } from '../../core/models';
import { StatusBadge } from '../../shared/status-badge/status-badge';

@Component({
  imports: [
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    RouterLink,
    DatePipe,
    CurrencyPipe,
    StatusBadge,
  ],
  selector: 'app-booking-table',
  styleUrl: './booking-table.css',
  templateUrl: './booking-table.html',
})
export class BookingTable implements AfterViewInit {
  readonly bookings = input.required<Booking[]>();
  readonly emptyMessage = input('No bookings');
  readonly showClient = input(true);
  readonly plannerNames = input(new Map<string, string>());

  protected readonly dataSource = new MatTableDataSource<Booking>();

  protected readonly columns = computed(() => {
    const all = ['name', 'clientName', 'eventDate', 'status', 'contractValue', 'plannerId'];
    return this.showClient() ? all : all.filter((c) => c !== 'clientName');
  });

  private readonly sort = viewChild.required(MatSort);
  private readonly paginator = viewChild.required(MatPaginator);

  constructor() {
    effect(() => {
      this.dataSource.data = this.bookings();
    });
  }

  ngAfterViewInit(): void {
    this.dataSource.sort = this.sort();
    this.dataSource.paginator = this.paginator();
  }
}
