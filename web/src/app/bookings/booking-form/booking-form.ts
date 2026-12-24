import { Component, inject, input, OnInit, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, filter, map, of, switchMap } from 'rxjs';
import { BookingService } from '../../core/booking.service';
import { ClientService } from '../../core/client.service';
import { plannerName } from '../../core/client-helpers';
import { completedNeedsValue, fieldError, showServerError } from '../../core/form-helpers';
import { BookingInput, BookingStatus, STATUS_TYPES } from '../../core/models';
import { HasUnsavedChanges } from '../../core/unsaved-changes.guard';
import { errorMessage } from '../../api.error';
import { ConfirmDialog, ConfirmDialogData } from '../../shared/confirm-dialog/confirm-dialog';

@Component({
  imports: [ReactiveFormsModule, RouterLink, MatButtonModule],
  selector: 'app-booking-form',
  styleUrl: './booking-form.css',
  templateUrl: './booking-form.html',
})
export class BookingForm implements OnInit, HasUnsavedChanges {
  readonly id = input<string>();
  readonly clientId = input<string>();

  private readonly fb = inject(NonNullableFormBuilder);
  private readonly bookingService = inject(BookingService);
  private readonly clientService = inject(ClientService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);

  protected readonly statuses = STATUS_TYPES;
  protected readonly fieldError = fieldError;
  protected readonly plannerName = plannerName;

  protected readonly form = this.fb.group(
    {
      clientId: ['', Validators.required],
      plannerId: this.fb.control<string | null>(null),
      name: ['', [Validators.required, Validators.maxLength(120)]],
      status: this.fb.control<BookingStatus>('Inquiry'),
      contractValue: this.fb.control<number | null>(null, [
        Validators.required,
        Validators.min(0),
        Validators.pattern(/^\d+(\.\d{1,2})?$/),
      ]),
      eventDate: ['', Validators.required],
    },
    { validators: completedNeedsValue },
  );

  protected readonly clients = toSignal(
    this.clientService.list({ limit: 200 }).pipe(
      map((page) => page.items),
      catchError(() => of([])),
    ),
    { initialValue: [] },
  );

  private readonly selectedClientId = toSignal(this.form.controls.clientId.valueChanges, {
    initialValue: this.form.controls.clientId.value,
  });

  protected readonly planners = toSignal(
    toObservable(this.selectedClientId).pipe(
      switchMap((clientId) =>
        clientId ? this.clientService.getPlanners(clientId).pipe(catchError(() => of([]))) : of([]),
      ),
    ),
    { initialValue: [] },
  );

  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  ngOnInit(): void {
    const id = this.id();
    if (!id) {
      const clientId = this.clientId();
      if (clientId) this.form.controls.clientId.setValue(clientId);
      return;
    }
    this.loading.set(true);
    this.bookingService.get(id).subscribe({
      next: (booking) => {
        this.form.setValue({
          clientId: booking.clientId,
          plannerId: booking.plannerId,
          name: booking.name,
          status: booking.status,
          contractValue: booking.contractValue,
          eventDate: booking.eventDate,
        });
        this.loading.set(false);
      },
      error: (err) => {
        this.loadError.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }

  hasUnsavedChanges(): boolean {
    return this.form.dirty;
  }

  protected onClientPicked(): void {
    this.form.controls.plannerId.setValue(null);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const body: BookingInput = {
      clientId: v.clientId,
      plannerId: v.plannerId,
      name: v.name.trim(),
      status: v.status,
      contractValue: v.contractValue ?? 0,
      eventDate: v.eventDate,
    };

    const id = this.id();
    const request = id ? this.bookingService.update(id, body) : this.bookingService.create(body);

    this.saving.set(true);
    this.formError.set(null);
    request.subscribe({
      next: (booking) => {
        this.form.markAsPristine();
        this.snackBar.open(`Saved ${booking.name}`, 'Dismiss', { duration: 4000 });
        this.router.navigate(['/clients', booking.clientId]);
      },
      error: (err) => {
        this.saving.set(false);
        this.formError.set(showServerError(this.form, err));
      },
    });
  }

  protected confirmDelete(): void {
    const id = this.id();
    if (!id) return;
    const clientId = this.form.controls.clientId.value;
    const data: ConfirmDialogData = {
      title: 'Delete this booking?',
      message: 'This cannot be undone.',
      confirmLabel: 'Delete',
    };
    this.dialog
      .open(ConfirmDialog, { data })
      .afterClosed()
      .pipe(
        filter((confirmed) => confirmed === true),
        switchMap(() => this.bookingService.remove(id)),
      )
      .subscribe({
        next: () => {
          this.form.markAsPristine();
          this.snackBar.open('Booking deleted', 'Dismiss', { duration: 4000 });
          this.router.navigate(['/clients', clientId]);
        },
        error: (err) => this.snackBar.open(errorMessage(err), 'Dismiss', { duration: 8000 }),
      });
  }
}
