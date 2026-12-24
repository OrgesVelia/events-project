import { Component } from '@angular/core';
import { ReportService } from '../core/report.service';
import { inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { toLoadState } from '../load-state';
import { StatusBadge } from '../shared/status-badge/status-badge';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  imports: [StatusBadge, CurrencyPipe, RouterLink],
  selector: 'app-dashboard',
  styleUrl: './dashboard.css',
  templateUrl: './dashboard.html',
})
export class Dashboard {
  private readonly reportService = inject(ReportService)

  protected readonly report = toSignal(toLoadState(this.reportService.getPipeline()),
  {initialValue: {loading: true, error: null, data: null}})

}
