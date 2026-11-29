import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { DashboardShellComponent } from '../../layout/dashboard-shell/dashboard-shell.component';
import { ADMIN_NAV_ITEMS } from './admin-nav';
import { AdminService } from '../../core/services/admin.service';
import { ToastService } from '../../core/services/toast.service';
import { Bus, Route, Trip } from '../../core/models/api.model';

@Component({
  selector: 'app-trip-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, DashboardShellComponent, CurrencyPipe, DatePipe],
  template: `
    <app-dashboard-shell title="Trip Scheduling & Overlap Control" [navItems]="navItems">
      <div class="toolbar card">
        <div class="search-row">
          <input type="search" [(ngModel)]="query" placeholder="Search trip code, city, bus..." (keyup.enter)="load()">
          <select [(ngModel)]="statusFilter" (change)="load()">
            <option value="">All Statuses</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
          <button type="button" class="btn btn-secondary btn-sm" (click)="load()">Filter</button>
        </div>
        <button type="button" class="btn btn-primary btn-sm" (click)="openNew()">+ Schedule Trip</button>
      </div>

      @if (showForm()) {
        <section class="card form-card">
          <h2>{{ editingId() ? 'Update Trip' : 'Schedule New Trip' }}</h2>
          <p class="hint" style="margin-block-end: 0.75rem;">Backend enforces bus overlap validation so a bus cannot operate two overlapping trips.</p>
          <form [formGroup]="form" (ngSubmit)="save()">
            <div class="form-grid">
              <div class="field"><label for="t-code">Trip Code</label><input id="t-code" formControlName="tripCode" required></div>
              <div class="field">
                <label for="t-bus">Bus</label>
                <select id="t-bus" formControlName="busId" required>
                  @for (b of buses(); track b.id) {
                    <option [value]="b.id">{{ b.busCode }} — {{ b.busName }} ({{ b.seatingCapacity }} seats)</option>
                  }
                </select>
              </div>
              <div class="field">
                <label for="t-route">Route</label>
                <select id="t-route" formControlName="routeId" required>
                  @for (r of routes(); track r.id) {
                    <option [value]="r.id">{{ r.routeCode }} — {{ r.sourceCity }} &rarr; {{ r.destinationCity }}</option>
                  }
                </select>
              </div>
              <div class="field"><label for="t-dep">Departure</label><input id="t-dep" type="datetime-local" formControlName="departureLocal" required></div>
              <div class="field"><label for="t-arr">Arrival</label><input id="t-arr" type="datetime-local" formControlName="arrivalLocal" required></div>
              <div class="field"><label for="t-fare">Base Fare (&#8377;)</label><input id="t-fare" type="number" formControlName="fare" min="50" required></div>
              <div class="field"><label for="t-bp">Boarding Points (comma-separated)</label><input id="t-bp" formControlName="boardingPoints" required></div>
              <div class="field"><label for="t-dp">Dropping Points (comma-separated)</label><input id="t-dp" formControlName="droppingPoints" required></div>
              <div class="field">
                <label for="t-status">Status</label>
                <select id="t-status" formControlName="tripStatus">
                  <option value="SCHEDULED">Scheduled</option>
                  <option value="BOARDING">Boarding</option>
                  <option value="DEPARTED">Departed</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>
            </div>
            <div class="form-actions">
              <button type="button" class="btn btn-secondary btn-sm" (click)="showForm.set(false)">Cancel</button>
              <button type="submit" class="btn btn-primary btn-sm">{{ editingId() ? 'Update Trip' : 'Schedule Trip' }}</button>
            </div>
          </form>
        </section>
      }

      <div class="table-wrapper" tabindex="0" role="region" aria-label="Trips table">
        <table class="bb-table responsive-stack">
          <caption>Scheduled Trips ({{ trips().length }})</caption>
          <thead>
            <tr>
              <th scope="col">Code</th>
              <th scope="col">Route</th>
              <th scope="col">Bus</th>
              <th scope="col">Departure</th>
              <th scope="col">Fare</th>
              <th scope="col">Seats</th>
              <th scope="col">Status</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (t of trips(); track t.id) {
              <tr>
                <th scope="row" class="tabular">{{ t.tripCode }}</th>
                <td data-label="Route">{{ t.route.sourceCity }} &rarr; {{ t.route.destinationCity }}</td>
                <td data-label="Bus">{{ t.bus.busName }} <small>({{ t.bus.busCode }})</small></td>
                <td data-label="Departure" class="tabular">{{ t.departureTime | date:'dd MMM, hh:mm a' }}</td>
                <td data-label="Fare" class="tabular">{{ t.fare | currency:'INR':'symbol':'1.0-0' }}</td>
                <td data-label="Seats" class="tabular">{{ t.availableSeats }} / {{ t.totalSeats }}</td>
                <td data-label="Status"><span class="badge badge-info">{{ t.tripStatus }}</span></td>
                <td data-label="Actions"><button type="button" class="btn btn-secondary btn-sm" (click)="editTrip(t)">Edit</button></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </app-dashboard-shell>
  `,
  styles: [`
    .toolbar { padding: 1rem; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.75rem; margin-block-end: 1.25rem; align-items: center; }
    .search-row { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .search-row input, .search-row select { min-block-size: 38px; padding: 0.35rem 0.7rem; border: 1px solid var(--bb-slate-300); border-radius: 8px; font: inherit; }
    .form-card { padding: 1.25rem; margin-block-end: 1.25rem; }
    .form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 0.75rem; }
    .form-actions { display: flex; justify-content: flex-end; gap: 0.65rem; }
  `]
})
export class TripManagementComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly adminService = inject(AdminService);
  private readonly toast = inject(ToastService);

  readonly navItems = ADMIN_NAV_ITEMS;
  readonly trips = signal<Trip[]>([]);
  readonly buses = signal<Bus[]>([]);
  readonly routes = signal<Route[]>([]);
  readonly showForm = signal(false);
  readonly editingId = signal<string | null>(null);

  query = '';
  statusFilter = '';

  readonly form = this.fb.group({
    tripCode: ['', Validators.required],
    busId: ['', Validators.required],
    routeId: ['', Validators.required],
    departureLocal: ['', Validators.required],
    arrivalLocal: ['', Validators.required],
    fare: [650, [Validators.required, Validators.min(50)]],
    boardingPoints: ['Central Terminal', Validators.required],
    droppingPoints: ['Main Bus Hub', Validators.required],
    tripStatus: ['SCHEDULED', Validators.required]
  });

  ngOnInit(): void {
    this.load();
    this.adminService.listBuses('', 'ACTIVE').subscribe({ next: (res) => this.buses.set(res.data?.content || []) });
    this.adminService.listRoutes().subscribe({ next: (res) => this.routes.set(res.data?.content || []) });
  }

  load(): void {
    this.adminService.listTrips(this.query, this.statusFilter).subscribe({
      next: (res) => this.trips.set(res.data?.content || []),
      error: () => this.toast.error('Failed to load trips.')
    });
  }

  openNew(): void {
    this.editingId.set(null);
    const tomorrow = new Date(Date.now() + 86400000);
    const arr = new Date(tomorrow.getTime() + 4 * 3600000);
    this.form.reset({
      tripCode: '',
      busId: this.buses()[0]?.id || '',
      routeId: this.routes()[0]?.id || '',
      departureLocal: tomorrow.toISOString().slice(0, 16),
      arrivalLocal: arr.toISOString().slice(0, 16),
      fare: 650,
      boardingPoints: 'Central Terminal,Highway Gate',
      droppingPoints: 'Main Bus Hub,City Center',
      tripStatus: 'SCHEDULED'
    });
    this.showForm.set(true);
  }

  editTrip(t: Trip): void {
    this.editingId.set(t.id);
    this.form.patchValue({
      tripCode: t.tripCode,
      busId: t.bus.id,
      routeId: t.route.id,
      departureLocal: t.departureTime.slice(0, 16),
      arrivalLocal: t.arrivalTime.slice(0, 16),
      fare: t.fare,
      boardingPoints: t.boardingPoints.join(', '),
      droppingPoints: t.droppingPoints.join(', '),
      tripStatus: t.tripStatus
    });
    this.showForm.set(true);
  }

  save(): void {
    if (this.form.invalid) return;
    const v = this.form.value;
    const payload = {
      tripCode: v.tripCode!,
      busId: v.busId!,
      routeId: v.routeId!,
      departureTime: new Date(v.departureLocal!).toISOString(),
      arrivalTime: new Date(v.arrivalLocal!).toISOString(),
      boardingPoints: v.boardingPoints!,
      droppingPoints: v.droppingPoints!,
      fare: Number(v.fare),
      tripStatus: v.tripStatus!
    };

    const req = this.editingId()
      ? this.adminService.updateTrip(this.editingId()!, payload)
      : this.adminService.createTrip(payload);

    req.subscribe({
      next: () => {
        this.toast.success(this.editingId() ? 'Trip updated.' : 'Trip scheduled.');
        this.showForm.set(false);
        this.load();
      },
      error: (err) => this.toast.error(err?.error?.message || 'Failed to save trip.')
    });
  }
}
