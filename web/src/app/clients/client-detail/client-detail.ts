import { Component, computed, inject, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { CurrencyPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { filter, startWith, switchMap } from 'rxjs';
import { ClientService } from '../../core/client.service';
import { plannerName, websiteHref } from '../../core/client-helpers';
import { Client, ClientDetail as ClientDetailData } from '../../core/models';
import { LoadState, toLoadState } from '../../load-state';
import { errorMessage } from '../../api.error';
import { BookingTable } from '../../bookings/booking-table/booking-table';
import { ConfirmDialog, ConfirmDialogData } from '../../shared/confirm-dialog/confirm-dialog';

const LOADING: LoadState<ClientDetailData> = { loading: true, error: null, data: null };

@Component({
  imports: [RouterLink, CurrencyPipe, MatButtonModule, BookingTable],
  selector: 'app-client-detail',
  styleUrl: './client-detail.css',
  templateUrl: './client-detail.html',
})
export class ClientDetail {
  readonly id = input.required<string>();

  private readonly clientService = inject(ClientService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);

  protected readonly state = toSignal(
    toObservable(this.id).pipe(
      switchMap((id) => toLoadState(this.clientService.getDetail(id)).pipe(startWith(LOADING))),
    ),
    { initialValue: LOADING },
  );

  protected readonly plannerNames = computed(() => {
    const planners = this.state().data?.planners ?? [];
    return new Map(planners.map((p) => [p.id, plannerName(p)]));
  });

  protected readonly plannerName = plannerName;
  protected readonly websiteHref = websiteHref;

  protected confirmDelete(client: Client): void {
    const data: ConfirmDialogData = {
      title: `Delete ${client.name}?`,
      message: 'This cannot be undone. A client that still has planners or bookings cannot be deleted.',
      confirmLabel: 'Delete',
    };
    this.dialog
      .open(ConfirmDialog, { data })
      .afterClosed()
      .pipe(
        filter((confirmed) => confirmed === true),
        switchMap(() => this.clientService.remove(client.id)),
      )
      .subscribe({
        next: () => {
          this.snackBar.open(`Deleted ${client.name}`, 'Dismiss', { duration: 5000 });
          this.router.navigate(['/clients']);
        },
        error: (err) => this.snackBar.open(errorMessage(err), 'Dismiss', { duration: 8000 }),
      });
  }
}
