import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { DashboardShellComponent } from '../../layout/dashboard-shell/dashboard-shell.component';
import { RouteMapComponent } from '../../shared/components/route-map.component';
import { ADMIN_NAV_ITEMS } from './admin-nav';
import { AdminService } from '../../core/services/admin.service';
import { ToastService } from '../../core/services/toast.service';
import { Route, IndiaGtfsFeed } from '../../core/models/api.model';

@Component({
  selector: 'app-route-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, DashboardShellComponent, RouteMapComponent],
  template: `
    <app-dashboard-shell title="Route & Corridor Management" [navItems]="navItems">
      <div class="toolbar card">
        <div class="search-row">
          <input type="search" [(ngModel)]="query" placeholder="Search city or route code..." (keyup.enter)="load()">
          <button type="button" class="btn btn-secondary btn-sm" (click)="load()">Search</button>
        </div>
        <div class="search-row">
          <button type="button" class="btn btn-secondary btn-sm" (click)="toggleGtfs()">
            {{ showGtfs() ? 'Hide GTFS Importer' : 'Import India_GTFS Feed' }}
          </button>
          <button type="button" class="btn btn-primary btn-sm" (click)="openNew()">+ Add Route</button>
        </div>
      </div>

      @if (showGtfs()) {
        <section class="card form-card">
          <h2>Import Official India_GTFS State / City Bus Feed</h2>
          <p style="font-size:0.875rem; color:var(--bb-slate-500); margin-block:0.25rem 0.9rem;">
            Fetches open schedules &amp; stop coordinates from <code>reclaimchennai/India_GTFS</code> into PostgreSQL as Static Schedules.
          </p>
          <div class="form-grid">
            <div class="field">
              <label for="gtfs-feed">Select Transit Feed</label>
              <select id="gtfs-feed" [(ngModel)]="selectedFeedId">
                @for (feed of gtfsFeeds(); track feed.id) {
                  <option [value]="feed.id">{{ feed.name }} ({{ feed.routesCount }} routes)</option>
                }
              </select>
            </div>
            <div class="field">
              <label for="gtfs-routes">Max Routes to Import</label>
              <input id="gtfs-routes" type="number" [(ngModel)]="gtfsMaxRoutes" min="1" max="50">
            </div>
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-primary btn-sm" [disabled]="importingGtfs() || !selectedFeedId" (click)="importSelectedGtfs()">
              {{ importingGtfs() ? 'Importing GTFS...' : 'Import Feed into PostgreSQL' }}
            </button>
          </div>
        </section>
      }

      @if (showForm()) {
        <section class="card form-card">
          <h2>{{ editingId() ? 'Edit Route' : 'Create Route' }}</h2>
          <form [formGroup]="form" (ngSubmit)="save()">
            <div class="form-grid">
              <div class="field"><label for="r-code">Route Code</label><input id="r-code" formControlName="routeCode" required></div>
              <div class="field"><label for="r-src">Source City</label><input id="r-src" formControlName="sourceCity" required></div>
              <div class="field"><label for="r-dst">Destination City</label><input id="r-dst" formControlName="destinationCity" required></div>
              <div class="field"><label for="r-slat">Source Lat</label><input id="r-slat" type="number" step="0.0001" formControlName="sourceLat" required></div>
              <div class="field"><label for="r-slng">Source Lng</label><input id="r-slng" type="number" step="0.0001" formControlName="sourceLng" required></div>
              <div class="field"><label for="r-dlat">Dest Lat</label><input id="r-dlat" type="number" step="0.0001" formControlName="destLat" required></div>
              <div class="field"><label for="r-dlng">Dest Lng</label><input id="r-dlng" type="number" step="0.0001" formControlName="destLng" required></div>
              <div class="field"><label for="r-dist">Distance (km)</label><input id="r-dist" type="number" formControlName="distanceKm" required></div>
              <div class="field"><label for="r-dur">Duration (min)</label><input id="r-dur" type="number" formControlName="estimatedDurationMinutes" required></div>
              <div class="field">
                <label for="r-stat">Status</label>
                <select id="r-stat" formControlName="status"><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option></select>
              </div>
            </div>
            <div class="form-actions">
              <button type="button" class="btn btn-secondary btn-sm" (click)="showForm.set(false)">Cancel</button>
              <button type="submit" class="btn btn-primary btn-sm">{{ editingId() ? 'Update Route' : 'Save Route' }}</button>
            </div>
          </form>
        </section>
      }

      @if (previewRoute()) {
        <div class="card form-card">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-block-end:0.75rem;">
            <strong>Corridor Map Preview</strong>
            <button type="button" class="btn btn-secondary btn-sm" (click)="previewRoute.set(null)">Hide Map</button>
          </div>
          <app-route-map [route]="previewRoute()" [heightPx]="280" />
        </div>
      }

      <div class="table-wrapper" tabindex="0" role="region" aria-label="Routes table">
        <table class="bb-table responsive-stack">
          <caption>Configured Routes ({{ routes().length }})</caption>
          <thead>
            <tr>
              <th scope="col">Code</th>
              <th scope="col">Corridor</th>
              <th scope="col">Distance</th>
              <th scope="col">Est. Duration</th>
              <th scope="col">Stops</th>
              <th scope="col">Status</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (r of routes(); track r.id) {
              <tr>
                <th scope="row" class="tabular">{{ r.routeCode }}</th>
                <td data-label="Corridor">{{ r.sourceCity }} &rarr; {{ r.destinationCity }}</td>
                <td data-label="Distance" class="tabular">{{ r.distanceKm }} km</td>
                <td data-label="Duration" class="tabular">{{ Math.floor(r.estimatedDurationMinutes / 60) }}h {{ r.estimatedDurationMinutes % 60 }}m</td>
                <td data-label="Stops">{{ r.stops.length }}</td>
                <td data-label="Status">
                  <span class="badge" [class]="r.status === 'ACTIVE' ? 'badge-success' : 'badge-danger'">{{ r.status }}</span>
                </td>
                <td data-label="Actions" class="act-cell">
                  <button type="button" class="btn btn-secondary btn-sm" (click)="previewRoute.set(r)">Map</button>
                  <button type="button" class="btn btn-secondary btn-sm" (click)="editRoute(r)">Edit</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </app-dashboard-shell>
  `,
  styles: [`
    .toolbar { padding: 1rem; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.75rem; margin-block-end: 1.25rem; align-items: center; }
    .search-row { display: flex; gap: 0.5rem; }
    .search-row input { min-block-size: 38px; padding: 0.35rem 0.7rem; border: 1px solid var(--bb-slate-300); border-radius: 8px; font: inherit; }
    .form-card { padding: 1.25rem; margin-block-end: 1.25rem; }
    .form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 0.75rem; }
    .form-actions { display: flex; justify-content: flex-end; gap: 0.65rem; }
    .act-cell { display: flex; gap: 0.4rem; }
  `]
})
export class RouteManagementComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly adminService = inject(AdminService);
  private readonly toast = inject(ToastService);
  protected readonly Math = Math;

  readonly navItems = ADMIN_NAV_ITEMS;
  readonly routes = signal<Route[]>([]);
  readonly showForm = signal(false);
  readonly editingId = signal<string | null>(null);
  readonly previewRoute = signal<Route | null>(null);
  readonly showGtfs = signal(false);
  readonly importingGtfs = signal(false);
  readonly gtfsFeeds = signal<IndiaGtfsFeed[]>([]);

  query = '';
  selectedFeedId = '';
  gtfsMaxRoutes = 10;

  readonly form = this.fb.group({
    routeCode: ['', Validators.required],
    sourceCity: ['', Validators.required],
    destinationCity: ['', Validators.required],
    sourceLat: [19.076, Validators.required],
    sourceLng: [72.8777, Validators.required],
    destLat: [18.5204, Validators.required],
    destLng: [73.8567, Validators.required],
    distanceKm: [150, [Validators.required, Validators.min(1)]],
    estimatedDurationMinutes: [210, [Validators.required, Validators.min(10)]],
    status: ['ACTIVE', Validators.required]
  });

  ngOnInit(): void {
    this.load();
  }

  toggleGtfs(): void {
    const next = !this.showGtfs();
    this.showGtfs.set(next);
    if (next && this.gtfsFeeds().length === 0) {
      this.adminService.listIndiaGtfsFeeds().subscribe({
        next: (res) => {
          const feeds = res.data || [];
          this.gtfsFeeds.set(feeds);
          if (feeds.length > 0 && !this.selectedFeedId) {
            this.selectedFeedId = feeds[0].id;
          }
        },
        error: () => this.toast.error('Unable to load India_GTFS catalog.')
      });
    }
  }

  importSelectedGtfs(): void {
    if (!this.selectedFeedId) return;
    this.importingGtfs.set(true);
    this.adminService.importGtfsFeed(this.selectedFeedId, Number(this.gtfsMaxRoutes || 10), 2).subscribe({
      next: (res) => {
        this.importingGtfs.set(false);
        const r = res.data;
        this.toast.success(`Imported ${r.routesCreatedOrUpdated} routes & ${r.tripsImported} trips from ${r.feedName}`);
        this.load();
      },
      error: (err) => {
        this.importingGtfs.set(false);
        this.toast.error(err?.error?.message || 'GTFS import failed.');
      }
    });
  }

  load(): void {
    this.adminService.listRoutes(this.query).subscribe({
      next: (res) => this.routes.set(res.data?.content || []),
      error: () => this.toast.error('Failed to load routes.')
    });
  }

  openNew(): void {
    this.editingId.set(null);
    this.form.reset({
      routeCode: '', sourceCity: '', destinationCity: '',
      sourceLat: 19.076, sourceLng: 72.8777, destLat: 18.5204, destLng: 73.8567,
      distanceKm: 150, estimatedDurationMinutes: 210, status: 'ACTIVE'
    });
    this.showForm.set(true);
  }

  editRoute(r: Route): void {
    this.editingId.set(r.id);
    this.form.patchValue({
      routeCode: r.routeCode,
      sourceCity: r.sourceCity,
      destinationCity: r.destinationCity,
      sourceLat: r.sourceLat,
      sourceLng: r.sourceLng,
      destLat: r.destLat,
      destLng: r.destLng,
      distanceKm: r.distanceKm,
      estimatedDurationMinutes: r.estimatedDurationMinutes,
      status: r.status
    });
    this.showForm.set(true);
  }

  save(): void {
    if (this.form.invalid) return;
    const v = this.form.value;
    const payload: Partial<Route> = {
      routeCode: v.routeCode!,
      sourceCity: v.sourceCity!,
      destinationCity: v.destinationCity!,
      sourceLat: Number(v.sourceLat),
      sourceLng: Number(v.sourceLng),
      destLat: Number(v.destLat),
      destLng: Number(v.destLng),
      distanceKm: Number(v.distanceKm),
      estimatedDurationMinutes: Number(v.estimatedDurationMinutes),
      status: v.status as 'ACTIVE' | 'INACTIVE',
      stops: [
        { stopOrder: 1, stopName: `${v.sourceCity} Terminal`, cityName: v.sourceCity!, latitude: Number(v.sourceLat), longitude: Number(v.sourceLng), arrivalOffsetMinutes: 0, boardingPoint: true, droppingPoint: false },
        { stopOrder: 2, stopName: `${v.destinationCity} Bus Hub`, cityName: v.destinationCity!, latitude: Number(v.destLat), longitude: Number(v.destLng), arrivalOffsetMinutes: Number(v.estimatedDurationMinutes), boardingPoint: false, droppingPoint: true }
      ]
    };

    const req = this.editingId()
      ? this.adminService.updateRoute(this.editingId()!, payload)
      : this.adminService.createRoute(payload);

    req.subscribe({
      next: () => {
        this.toast.success(this.editingId() ? 'Route updated.' : 'Route created.');
        this.showForm.set(false);
        this.load();
      },
      error: (err) => this.toast.error(err?.error?.message || 'Failed to save route.')
    });
  }
}
