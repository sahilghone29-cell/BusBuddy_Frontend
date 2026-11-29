import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Chart, registerables } from 'chart.js';
import { DashboardShellComponent } from '../../layout/dashboard-shell/dashboard-shell.component';
import { ADMIN_NAV_ITEMS } from './admin-nav';
import { AdminService } from '../../core/services/admin.service';
import { DashboardSummary } from '../../core/models/api.model';

Chart.register(...registerables);

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, DashboardShellComponent, CurrencyPipe, DatePipe],
  template: `
    <app-dashboard-shell title="Admin Business Overview" [navItems]="navItems">
      @if (loading()) {
        <div class="card pad">Loading live analytics from PostgreSQL...</div>
      } @else if (summary()) {
        <!-- 8 KPI Cards -->
        <section class="kpi-grid" aria-label="Key Performance Indicators">
          <div class="card kpi"><small>Total Buses</small><strong class="tabular">{{ summary()!.totalBuses }}</strong><span>{{ summary()!.activeBuses }} Active</span></div>
          <div class="card kpi"><small>Total Routes</small><strong class="tabular">{{ summary()!.totalRoutes }}</strong><span>Intercity Corridors</span></div>
          <div class="card kpi"><small>Upcoming Trips</small><strong class="tabular">{{ summary()!.upcomingTrips }}</strong><span>Scheduled</span></div>
          <div class="card kpi"><small>Total Customers</small><strong class="tabular">{{ summary()!.totalCustomers }}</strong><span>Registered</span></div>
          <div class="card kpi"><small>Total Bookings</small><strong class="tabular">{{ summary()!.totalBookings }}</strong><span>All Time</span></div>
          <div class="card kpi"><small>Confirmed Bookings</small><strong class="tabular text-ok">{{ summary()!.confirmedBookings }}</strong><span>Confirmed + Completed</span></div>
          <div class="card kpi"><small>Cancelled Bookings</small><strong class="tabular text-bad">{{ summary()!.cancelledBookings }}</strong><span>Released Seats</span></div>
          <div class="card kpi highlight"><small>Total Revenue</small><strong class="tabular">{{ summary()!.totalRevenue | currency:'INR':'symbol':'1.0-0' }}</strong><span>PostgreSQL Aggregated</span></div>
        </section>

        <!-- Charts Row -->
        <section class="charts-grid">
          <div class="card pad">
            <div class="card-head">
              <h2>Booking Trends (Last 15 Days)</h2>
              <span class="badge badge-info">Live DB</span>
            </div>
            <div class="chart-box">
              <canvas #trendsCanvas aria-label="Booking trends chart"></canvas>
            </div>
          </div>

          <div class="card pad">
            <div class="card-head">
              <h2>Monthly Revenue (INR)</h2>
              <a routerLink="/admin/reports" class="btn btn-secondary btn-sm">Full Reports</a>
            </div>
            <div class="chart-box">
              <canvas #revenueCanvas aria-label="Monthly revenue chart"></canvas>
            </div>
          </div>
        </section>

        <!-- Popular Routes & Recent Bookings -->
        <section class="tables-grid">
          <div class="table-wrapper" tabindex="0" role="region" aria-label="Popular routes">
            <table class="bb-table responsive-stack">
              <caption>Popular Routes</caption>
              <thead>
                <tr>
                  <th scope="col">Corridor</th>
                  <th scope="col">Bookings</th>
                  <th scope="col">Passengers</th>
                  <th scope="col">Revenue</th>
                </tr>
              </thead>
              <tbody>
                @for (r of summary()!.popularRoutes; track r.routeCode) {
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

          <div class="table-wrapper" tabindex="0" role="region" aria-label="Recent bookings">
            <table class="bb-table responsive-stack">
              <caption>Recent Bookings</caption>
              <thead>
                <tr>
                  <th scope="col">PNR</th>
                  <th scope="col">Customer</th>
                  <th scope="col">Route</th>
                  <th scope="col">Amount</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                @for (b of summary()!.recentBookings; track b.id) {
                  <tr>
                    <th scope="row" class="tabular">{{ b.pnr }}</th>
                    <td data-label="Customer">{{ b.customerName }}</td>
                    <td data-label="Route">{{ b.sourceCity }} &rarr; {{ b.destinationCity }}</td>
                    <td data-label="Amount" class="tabular">{{ b.totalAmount | currency:'INR':'symbol':'1.0-0' }}</td>
                    <td data-label="Status">
                      <span class="badge" [class]="b.bookingStatus === 'CANCELLED' ? 'badge-danger' : 'badge-success'">{{ b.bookingStatus }}</span>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>

        <!-- Upcoming Trips & Bus Availability Summary -->
        <section class="tables-grid">
          <div class="table-wrapper" tabindex="0" role="region" aria-label="Upcoming trips">
            <table class="bb-table responsive-stack">
              <caption>Upcoming Trips</caption>
              <thead>
                <tr>
                  <th scope="col">Trip</th>
                  <th scope="col">Route</th>
                  <th scope="col">Departure</th>
                  <th scope="col">Available</th>
                </tr>
              </thead>
              <tbody>
                @for (t of summary()!.upcomingTripsList; track t.id) {
                  <tr>
                    <th scope="row" class="tabular">{{ t.tripCode }}</th>
                    <td data-label="Route">{{ t.route.sourceCity }} &rarr; {{ t.route.destinationCity }}</td>
                    <td data-label="Departure" class="tabular">{{ t.departureTime | date:'dd MMM, hh:mm a' }}</td>
                    <td data-label="Available" class="tabular">{{ t.availableSeats }} / {{ t.totalSeats }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <div class="table-wrapper" tabindex="0" role="region" aria-label="Bus availability summary">
            <table class="bb-table responsive-stack">
              <caption>Bus Availability Summary</caption>
              <thead>
                <tr>
                  <th scope="col">Bus</th>
                  <th scope="col">Status</th>
                  <th scope="col">Upcoming</th>
                  <th scope="col">Utilization</th>
                </tr>
              </thead>
              <tbody>
                @for (bus of summary()!.busAvailabilitySummary; track bus.busId) {
                  <tr>
                    <th scope="row">{{ bus.busName }} <small>({{ bus.busCode }})</small></th>
                    <td data-label="Status">
                      <span class="badge" [class]="bus.operationalStatus === 'ACTIVE' ? 'badge-success' : 'badge-warning'">{{ bus.operationalStatus }}</span>
                    </td>
                    <td data-label="Upcoming" class="tabular">{{ bus.upcomingTripsCount }}</td>
                    <td data-label="Utilization" class="tabular">{{ bus.avgUtilizationPercent }}%</td>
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
    .pad { padding: 1.25rem; }
    .kpi-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(195px, 1fr)); gap: 1rem; margin-block-end: 1.5rem; }
    .kpi { padding: 1.15rem; display: flex; flex-direction: column; gap: 0.25rem; }
    .kpi small { font-size: 0.78rem; font-weight: 600; color: var(--bb-slate-500); text-transform: uppercase; }
    .kpi strong { font-size: 1.65rem; color: var(--bb-navy-900); }
    .kpi span { font-size: 0.78rem; color: var(--bb-slate-500); }
    .kpi.highlight { background: linear-gradient(135deg, #0f294a, #1d6fe8); color: #ffffff; }
    .kpi.highlight small, .kpi.highlight strong, .kpi.highlight span { color: #ffffff; }
    .text-ok { color: var(--bb-success) !important; }
    .text-bad { color: var(--bb-danger) !important; }
    .charts-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 1.25rem; margin-block-end: 1.5rem; }
    .card-head { display: flex; justify-content: space-between; align-items: center; margin-block-end: 0.85rem; }
    .card-head h2 { font-size: 1.05rem; }
    .chart-box { position: relative; block-size: 270px; }
    .tables-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(420px, 1fr)); gap: 1.25rem; margin-block-end: 1.5rem; }
    @media (max-width: 600px) { .tables-grid { grid-template-columns: 1fr; } }
  `]
})
export class AdminDashboardComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly adminService = inject(AdminService);
  readonly navItems = ADMIN_NAV_ITEMS;

  @ViewChild('trendsCanvas') trendsCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('revenueCanvas') revenueCanvas?: ElementRef<HTMLCanvasElement>;

  readonly summary = signal<DashboardSummary | null>(null);
  readonly loading = signal(true);

  private trendsChart: Chart | null = null;
  private revenueChart: Chart | null = null;

  ngOnInit(): void {
    this.adminService.getDashboard().subscribe({
      next: (res) => {
        this.summary.set(res.data);
        this.loading.set(false);
        setTimeout(() => this.renderCharts(), 50);
      },
      error: () => this.loading.set(false)
    });
  }

  ngAfterViewInit(): void {
    if (this.summary()) {
      this.renderCharts();
    }
  }

  ngOnDestroy(): void {
    this.trendsChart?.destroy();
    this.revenueChart?.destroy();
  }

  private renderCharts(): void {
    const s = this.summary();
    if (!s) return;

    if (this.trendsCanvas?.nativeElement) {
      this.trendsChart?.destroy();
      this.trendsChart = new Chart(this.trendsCanvas.nativeElement, {
        type: 'line',
        data: {
          labels: s.bookingTrends.map((p) => p.label),
          datasets: [
            {
              label: 'Confirmed / Active',
              data: s.bookingTrends.map((p) => p.bookingsCount),
              borderColor: '#1d6fe8',
              backgroundColor: 'rgba(29, 111, 232, 0.14)',
              fill: true,
              tension: 0.35
            },
            {
              label: 'Cancelled',
              data: s.bookingTrends.map((p) => p.cancelledCount),
              borderColor: '#b91c1c',
              backgroundColor: 'rgba(185, 28, 28, 0.08)',
              fill: false,
              tension: 0.35
            }
          ]
        },
        options: { responsive: true, maintainAspectRatio: false }
      });
    }

    if (this.revenueCanvas?.nativeElement) {
      this.revenueChart?.destroy();
      this.revenueChart = new Chart(this.revenueCanvas.nativeElement, {
        type: 'bar',
        data: {
          labels: s.monthlyRevenue.map((p) => p.label),
          datasets: [
            {
              label: 'Revenue (INR)',
              data: s.monthlyRevenue.map((p) => Number(p.revenue)),
              backgroundColor: '#0f294a',
              borderRadius: 6
            }
          ]
        },
        options: { responsive: true, maintainAspectRatio: false }
      });
    }
  }
}
