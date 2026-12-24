import { Component, inject, input, OnInit, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { filter, switchMap } from 'rxjs';
import { PlannerService } from '../../core/planner.service';
import { emptyToNull, fieldError, PHONE_PATTERN, showServerError } from '../../core/form-helpers';
import { PlannerInput } from '../../core/models';
import { HasUnsavedChanges } from '../../core/unsaved-changes.guard';
import { errorMessage } from '../../api.error';
import { ConfirmDialog, ConfirmDialogData } from '../../shared/confirm-dialog/confirm-dialog';

@Component({
  imports: [ReactiveFormsModule, RouterLink, MatButtonModule],
  selector: 'app-planner-form',
  styleUrl: './planner-form.css',
  templateUrl: './planner-form.html',
})
export class PlannerForm implements OnInit, HasUnsavedChanges {
  readonly clientId = input<string>();
  readonly id = input<string>();

  private readonly fb = inject(NonNullableFormBuilder);
  private readonly plannerService = inject(PlannerService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);

  protected readonly fieldError = fieldError;

  protected readonly form = this.fb.group({
    firstName: ['', [Validators.required, Validators.maxLength(60)]],
    lastName: ['', [Validators.required, Validators.maxLength(60)]],
    email: ['', Validators.email],
    phone: ['', Validators.pattern(PHONE_PATTERN)],
    title: ['', Validators.maxLength(100)],
  });

  protected readonly ownerClientId = signal<string | null>(null);

  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  ngOnInit(): void {
    const id = this.id();
    if (!id) {
      this.ownerClientId.set(this.clientId() ?? null);
      return;
    }
    this.loading.set(true);
    this.plannerService.get(id).subscribe({
      next: (planner) => {
        this.ownerClientId.set(planner.clientId);
        this.form.setValue({
          firstName: planner.firstName,
          lastName: planner.lastName,
          email: planner.email ?? '',
          phone: planner.phone ?? '',
          title: planner.title ?? '',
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

  protected save(): void {
    const clientId = this.ownerClientId();
    if (this.form.invalid || !clientId) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const body: PlannerInput = {
      clientId,
      firstName: v.firstName.trim(),
      lastName: v.lastName.trim(),
      email: emptyToNull(v.email),
      phone: emptyToNull(v.phone),
      title: emptyToNull(v.title),
    };

    const id = this.id();
    const request = id ? this.plannerService.update(id, body) : this.plannerService.create(body);

    this.saving.set(true);
    this.formError.set(null);
    request.subscribe({
      next: (planner) => {
        this.form.markAsPristine();
        this.snackBar.open(`Saved ${planner.firstName} ${planner.lastName}`, 'Dismiss', { duration: 4000 });
        this.router.navigate(['/clients', clientId]);
      },
      error: (err) => {
        this.saving.set(false);
        this.formError.set(showServerError(this.form, err));
      },
    });
  }

  protected confirmDelete(): void {
    const id = this.id();
    const clientId = this.ownerClientId();
    if (!id || !clientId) return;
    const data: ConfirmDialogData = {
      title: 'Delete this planner?',
      message: 'Their bookings are kept and will show "No planner".',
      confirmLabel: 'Delete',
    };
    this.dialog
      .open(ConfirmDialog, { data })
      .afterClosed()
      .pipe(
        filter((confirmed) => confirmed === true),
        switchMap(() => this.plannerService.remove(id)),
      )
      .subscribe({
        next: () => {
          this.form.markAsPristine();
          this.snackBar.open('Planner deleted', 'Dismiss', { duration: 4000 });
          this.router.navigate(['/clients', clientId]);
        },
        error: (err) => this.snackBar.open(errorMessage(err), 'Dismiss', { duration: 8000 }),
      });
  }
}
