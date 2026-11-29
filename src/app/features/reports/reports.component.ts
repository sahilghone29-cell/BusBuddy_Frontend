import { Component, ElementRef, OnDestroy, OnInit, ViewChild, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Chart, registerables } from 'chart.js';
import { DashboardShellComponent } from '../../layout/dashboard-shell/dashboard-shell.component';
import { ADMIN_NAV_ITEMS } from '../admin/admin-nav';
import { AdminService } from '../../core/services/admin.service';
import { ToastService } from '../../core/services/toast.service';
import { ReportFilterSummary } from '../../core/models/api.model';

Chart.register(...registerables);

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CommonModule, FormsModule, DashboardShellComponent, CurrencyPipe],
  template: `
    <app-dashboard-shell title="Business Reports & CSV Export" [navItems]="navItems">
      <div class="toolbar card">
        <div class="filters">
          <label>Period:
            <select [(ngModel)]="period" (change)="load()">
              <option value="DAILY">Daily (Last 15 Days)</option>
              <option value="MONTHLY">Monthly (Last 6 Months)</option>
              <option value="ANNUAL">Annual (Last 12 Months)</option>
            </select>
          </label>
          <label>From: <input type="date" [(ngModel)]="fromDate"></label>
          <label>To: <input type="date" [(ngModel)]="toDate"></label>
          <button type="button" class="btn btn-secondary btn-sm" (click)="load()">Apply</button>
        </div>
        <button type="button" class="btn btn-primary btn-sm" (click)="downloadCsv()">Export CSV</button>
      </div>

      @if (report()) {
        <section class="kpi-grid">
          <div class="card kpi"><small>Total Bookings</small><strong class="tabular">{{ report()!.totalBookings }}</strong></div>
          <div class="card kpi"><small>Confirmed / Completed</small><strong class="tabular">{{ report()!.confirmedBookings + report()!.completedBookings }}</strong></div>
          <div class="card kpi"><small>Cancelled</small><strong class="tabular">{{ report()!.cancelledBookings }}</strong></div>
          <div class="card kpi"><small>Net Revenue</small><strong class="tabular">{{ report()!.netRevenue | currency:'INR':'symbol':'1.0-0' }}</strong></div>
          <div class="card kpi"><small>Refunded (Cancelled)</small><strong class="tabular">{{ report()!.refundedAmount | currency:'INR':'symbol':'1.0-0' }}</strong></div>
          <div class="card kpi"><small>Avg Bus Utilization</small><strong class="tabular">{{ report()!.averageOccupancyPercent }}%</strong></div>
        </section>

        <section class="card pad" style="margin-block-end: 1.25rem;">
          <h2>{{ period }} Revenue &amp; Booking Volume</h2>
          <div class="chart-box"><canvas #repCanvas></canvas></div>
        </section>

        <section class="tables-grid">
          <div class="table-wrapper" tabindex="0" role="region" aria-label="Popular routes report">
            <table class="bb-table responsive-stack">
              <caption>Top Performing Routes</caption>
              <thead>
                <tr><th scope="col">Route</th><th scope="col">Bookings</th><th scope="col">Passengers</th><th scope="col">Revenue</th></tr>
              </thead>
              <tbody>
                @for (r of report()!.topRoutes; track r.routeCode) {
                  <tr>
                    <th scope="row">{{ r.sourceCity }} &rarr; {{ r.destinationCity }}</th>
                    <td data-label="Bookings" class="tabular">{{ r.totalBookings }}</td>
                    <td data-label="Passengers" class="tabular">{{ r.totalPassengers }}</td>
                    <td data-label="Revenue" class="tabular">{{ r.totalRevenue | currency:'INR':'symbol':'1.0-0' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <div class="table-wrapper" tabindex="0" role="region" aria-label="Bus utilization report">
            <table class="bb-table responsive-stack">
              <caption>Bus Fleet Utilization</caption>
              <thead>
                <tr><th scope="col">Bus</th><th scope="col">Capacity</th><th scope="col">Upcoming Trips</th><th scope="col">Avg Occupancy</th></tr>
              </thead>
              <tbody>
                @for (u of report()!.busUtilization; track u.busId) {
                  <tr>
                    <th scope="row">{{ u.busName }} ({{ u.busCode }})</th>
                    <td data-label="Capacity" class="tabular">{{ u.seatingCapacity }}</td>
                    <td data-label="Upcoming" class="tabular">{{ u.upcomingTripsCount }}</td>
                    <td data-label="Occupancy" class="tabular">{{ u.avgUtilizationPercent }}%</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }
    </app-dashboard-shell>
  `,
  styles: [`
    .toolbar { padding: 1rem; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.75rem; margin-block-end: 1.25rem; }
    .filters { display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: center; font-size: 0.875rem; font-weight: 600; }
    .filters select, .filters input { min-block-size: 38px; padding: 0.3rem 0.6rem; border: 1px solid var(--bb-slate-300); border-radius: 8px; font: inherit; margin-inline-start: 0.35rem; }
    .kpi-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(175px, 1fr)); gap: 1rem; margin-block-end: 1.25rem; }
    .kpi { padding: 1rem; display: flex; flex-direction: column; gap: 0.25rem; }
    .kpi small { font-size: 0.75rem; font-weight: 600; color: var(--bb-slate-500); text-transform: uppercase; }
    .kpi strong { font-size: 1.45rem; color: var(--bb-navy-900); }
    .pad { padding: 1.25rem; }
    .chart-box { position: relative; block-size: 280px; margin-block-start: 0.75rem; }
    .tables-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(400px, 1fr)); gap: 1.25rem; }
    @media (max-width: 600px) { .tables-grid { grid-template-columns: 1fr; } }
  `]
})
export class ReportsComponent implements OnInit, OnDestroy {
  private readonly adminService = inject(AdminService);
  private readonly toast = inject(ToastService);

  @ViewChild('repCanvas') repCanvas?: ElementRef<HTMLCanvasElement>;

  readonly navItems = ADMIN_NAV_ITEMS;
  readonly report = signal<ReportFilterSummary | null>(null);

  period = 'MONTHLY';
  fromDate = '';
  toDate = '';
  private chart: Chart | null = null;

  ngOnInit(): void {
    this.load();
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
  }

  load(): void {
    const fromIso = this.fromDate ? new Date(this.fromDate + 'T00:00:00Z').toISOString() : undefined;
    const toIso = this.toDate ? new Date(this.toDate + 'T23:59:59Z').toISOString() : undefined;
    this.adminService.getReport(this.period, fromIso, toIso).subscribe({
      next: (res) => {
        this.report.set(res.data);
        setTimeout(() => this.drawChart(), 50);
      },
      error: () => this.toast.error('Failed to load report.')
    });
  }

  downloadCsv(): void {
    const fromIso = this.fromDate ? new Date(this.fromDate + 'T00:00:00Z').toISOString() : undefined;
    const toIso = this.toDate ? new Date(this.toDate + 'T23:59:59Z').toISOString() : undefined;
    this.adminService.exportReportCsv(fromIso, toIso).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'busbuddy_bookings_report.csv';
        a.click();
        URL.revokeObjectURL(url);
        this.toast.success('CSV report downloaded.');
      },
      error: () => this.toast.error('CSV export failed.')
    });
  }

  private drawChart(): void {
    const r = this.report();
    if (!r || !this.repCanvas?.nativeElement) return;
    this.chart?.destroy();
    this.chart = new Chart(this.repCanvas.nativeElement, {
      type: 'bar',
      data: {
        labels: r.series.map((s) => s.label),
        datasets: [
          { label: 'Revenue (INR)', data: r.series.map((s) => Number(s.revenue)), backgroundColor: '#1d6fe8', borderRadius: 6 },
          { label: 'Bookings Count', data: r.series.map((s) => s.bookingsCount), backgroundColor: '#0f294a', borderRadius: 6 }
        ]
      },
      options: { responsive: true, maintainAspectRatio: false }
    });
  }
}
