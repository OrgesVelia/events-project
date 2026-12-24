import { Component, inject, input, OnInit, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ClientService } from '../../core/client.service';
import { emptyToNull, fieldError, PHONE_PATTERN, showServerError } from '../../core/form-helpers';
import { CLIENT_TYPES, ClientInput, ClientType, Industry, INDUSTRIES } from '../../core/models';
import { HasUnsavedChanges } from '../../core/unsaved-changes.guard';
import { errorMessage } from '../../api.error';

@Component({
  imports: [ReactiveFormsModule, RouterLink, MatButtonModule],
  selector: 'app-client-form',
  styleUrl: './client-form.css',
  templateUrl: './client-form.html',
})
export class ClientForm implements OnInit, HasUnsavedChanges {
  readonly id = input<string>();

  private readonly fb = inject(NonNullableFormBuilder);
  private readonly clientService = inject(ClientService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly industries = INDUSTRIES;
  protected readonly clientTypes = CLIENT_TYPES;
  protected readonly fieldError = fieldError;

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    industry: this.fb.control<Industry | null>(null),
    type: this.fb.control<ClientType>('Prospect'),
    website: ['', Validators.maxLength(200)],
    phone: ['', Validators.pattern(PHONE_PATTERN)],
    annualEventBudget: this.fb.control<number | null>(null, [Validators.min(0), Validators.pattern(/^\d+$/)]),
  });

  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  ngOnInit(): void {
    const id = this.id();
    if (!id) return;
    this.loading.set(true);
    this.clientService.get(id).subscribe({
      next: (client) => {
        this.form.setValue({
          name: client.name,
          industry: client.industry,
          type: client.type,
          website: client.website ?? '',
          phone: client.phone ?? '',
          annualEventBudget: client.annualEventBudget,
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
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const body: ClientInput = {
      name: v.name.trim(),
      industry: v.industry,
      type: v.type,
      website: emptyToNull(v.website),
      phone: emptyToNull(v.phone),
      annualEventBudget: v.annualEventBudget,
    };

    const id = this.id();
    const request = id ? this.clientService.update(id, body) : this.clientService.create(body);

    this.saving.set(true);
    this.formError.set(null);
    request.subscribe({
      next: (client) => {
        this.form.markAsPristine();
        this.snackBar.open(`Saved ${client.name}`, 'Dismiss', { duration: 4000 });
        this.router.navigate(['/clients', client.id]);
      },
      error: (err) => {
        this.saving.set(false);
        this.formError.set(showServerError(this.form, err));
      },
    });
  }
}
