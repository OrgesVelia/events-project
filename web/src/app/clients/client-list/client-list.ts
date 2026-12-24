import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { map } from 'rxjs';
import { ClientService } from '../../core/client.service';
import { matchesClientFilters } from '../../core/client-helpers';
import { Industry, INDUSTRIES } from '../../core/models';
import { toLoadState } from '../../load-state';
import { ClientTable } from '../client-table/client-table';

@Component({
  imports: [RouterLink, MatButtonModule, ClientTable],
  selector: 'app-client-list',
  styleUrl: './client-list.css',
  templateUrl: './client-list.html',
})
export class ClientList {
  private readonly clientService = inject(ClientService);

  protected readonly industries = INDUSTRIES;

  protected readonly state = toSignal(
    toLoadState(this.clientService.list({ limit: 200 }).pipe(map((page) => page.items))),
    { initialValue: { loading: true, error: null, data: null } },
  );

  protected readonly search = signal('');
  protected readonly industry = signal<Industry | null>(null);

  protected readonly filteredClients = computed(() => {
    const clients = this.state().data ?? [];
    return clients.filter((c) => matchesClientFilters(c, this.search(), this.industry()));
  });

  protected readonly emptyMessage = computed(() =>
    this.search().trim() !== '' || this.industry() !== null ? 'No clients match your search' : 'No clients yet',
  );

  protected onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }

  protected onIndustry(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.industry.set(value === '' ? null : (value as Industry));
  }
}
