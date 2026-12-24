import { AfterViewInit, Component, effect, inject, input, viewChild } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { Client } from '../../core/models';

@Component({
  imports: [MatTableModule, MatSortModule, MatPaginatorModule, RouterLink, CurrencyPipe],
  selector: 'app-client-table',
  styleUrl: './client-table.css',
  templateUrl: './client-table.html',
})
export class ClientTable implements AfterViewInit {
  readonly clients = input.required<Client[]>();
  readonly emptyMessage = input('No clients');

  private readonly router = inject(Router);

  protected readonly dataSource = new MatTableDataSource<Client>();
  protected readonly columns = ['name', 'industry', 'type', 'phone', 'annualEventBudget'];

  private readonly sort = viewChild.required(MatSort);
  private readonly paginator = viewChild.required(MatPaginator);

  constructor() {
    effect(() => {
      this.dataSource.data = this.clients();
    });
  }

  ngAfterViewInit(): void {
    this.dataSource.sort = this.sort();
    this.dataSource.paginator = this.paginator();
  }

  protected open(client: Client): void {
    this.router.navigate(['/clients', client.id]);
  }
}
