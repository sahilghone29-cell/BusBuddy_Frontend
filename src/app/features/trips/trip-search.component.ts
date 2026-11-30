import { Component, ElementRef, OnInit, ViewChild, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NavbarComponent } from '../../layout/navbar/navbar.component';
import { FooterComponent } from '../../layout/footer/footer.component';
import { RouteMapComponent } from '../../shared/components/route-map.component';
import { TripService } from '../../core/services/trip.service';
import { Route, Trip } from '../../core/models/api.model';
import { I18nService } from '../../core/services/i18n.service';

@Component({
  selector: 'app-trip-search',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, RouterLink, NavbarComponent, FooterComponent, RouteMapComponent, CurrencyPipe, DatePipe],
  template: `
    <app-navbar />
    <main id="content" class="container search-page">
      <!-- Top Search Strip -->
      <section class="card search-strip">
        <search>
          <form [formGroup]="searchForm" (ngSubmit)="loadTrips()" class="strip-grid">
            <div class="field" style="margin:0;">
              <label for="s-from">{{ i18n.t('search.from') }}</label>
              <input id="s-from" type="text" list="search-cities" formControlName="source" placeholder="All Origins">
            </div>
            <button type="button" class="swap-btn" [attr.aria-label]="i18n.t('search.swap')" (click)="swapCities()" title="Swap Cities">&#8644;</button>
            <div class="field" style="margin:0;">
              <label for="s-to">{{ i18n.t('search.to') }}</label>
              <input id="s-to" type="text" list="search-cities" formControlName="destination" placeholder="All Destinations">
            </div>
            <div class="field" style="margin:0;">
              <label for="s-date">{{ i18n.t('search.date') }}</label>
              <input id="s-date" type="date" formControlName="date">
            </div>
            <div class="field" style="margin:0;">
              <label for="s-ret">{{ i18n.t('search.returnDate') }}</label>
              <input id="s-ret" type="date" formControlName="returnDate">
            </div>
            <div class="field" style="margin:0;">
              <label for="s-pax">{{ i18n.t('search.pax') }}</label>
              <select id="s-pax" formControlName="passengers">
                @for (n of [1,2,3,4,5,6]; track n) {
                  <option [value]="n">{{ n }}</option>
                }
              </select>
            </div>
            <div class="strip-actions">
              <button type="submit" class="btn btn-primary">{{ i18n.t('search.btn') }}</button>
              <button type="button" class="btn btn-secondary" (click)="resetAll()">Reset</button>
            </div>
          </form>
        </search>
        @if (searchForm.value.returnDate && searchForm.value.source && searchForm.value.destination) {
          <div class="return-banner">
            <span>Planning a round trip? Switch quickly to search your return leg for {{ searchForm.value.returnDate }}.</span>
            <button type="button" class="btn btn-secondary btn-sm" (click)="searchReturnLeg()">
              Search Return ({{ searchForm.value.destination }} &rarr; {{ searchForm.value.source }})
            </button>
          </div>
        }
        <datalist id="search-cities">
          @for (city of cities(); track city) {
            <option [value]="city"></option>
          }
        </datalist>
      </section>

      <div class="search-layout">
        <!-- Filters Sidebar -->
        <aside class="card filters-panel" aria-label="Trip Filters">
          <h2>Filter Buses</h2>

          <div class="field">
            <label for="f-src-type">Data Source</label>
            <select id="f-src-type" [(ngModel)]="dataSource" (change)="loadTrips()">
              <option value="">All Sources (Live + GTFS + Scheduled)</option>
              <option value="LIVE_EXTERNAL">Live Operator Feeds</option>
              <option value="STATIC_SCHEDULE">Govt RTC / Static GTFS</option>
              <option value="BOOKABLE_OPERATOR">Verified Operator Fleet</option>
            </select>
          </div>

          <div class="field">
            <label for="f-ac">AC / Non-AC</label>
            <select id="f-ac" [(ngModel)]="acType" (change)="loadTrips()">
              <option value="">All Coaches</option>
              <option value="AC">AC Only</option>
              <option value="NON_AC">Non-AC Only</option>
            </select>
          </div>

          <div class="field">
            <label for="f-layout">Seat / Berth Type</label>
            <select id="f-layout" [(ngModel)]="seatLayout" (change)="loadTrips()">
              <option value="">All Layouts</option>
              <option value="SLEEPER">Sleeper</option>
              <option value="SEATER">Seater</option>
              <option value="SEATER_SLEEPER">Seater + Sleeper</option>
            </select>
          </div>

          <div class="field">
            <label for="f-slot">Departure Time</label>
            <select id="f-slot" [(ngModel)]="departureSlot" (change)="loadTrips()">
              <option value="">Any Time</option>
              <option value="MORNING">Morning (05:00 – 12:00)</option>
              <option value="AFTERNOON">Afternoon (12:00 – 17:00)</option>
              <option value="EVENING">Evening (17:00 – 21:00)</option>
              <option value="NIGHT">Night (21:00 – 05:00)</option>
            </select>
          </div>

          <div class="field">
            <label for="f-op">Bus Operator</label>
            <input id="f-op" type="text" [(ngModel)]="operator" placeholder="e.g. Sahyadri" (keyup.enter)="loadTrips()">
          </div>

          <div class="field">
            <label for="f-max">Max Fare (&#8377;)</label>
            <input id="f-max" type="number" [(ngModel)]="maxFare" placeholder="e.g. 2000" min="100" (change)="loadTrips()">
          </div>

          <button type="button" class="btn btn-secondary btn-sm" style="inline-size: 100%;" (click)="loadTrips()">Apply Filters</button>
        </aside>

        <!-- Results Column -->
        <section class="results-col">
          <div class="results-bar card">
            <div>
              <strong>{{ trips().length }}</strong> buses found
              <span class="badge badge-info" style="margin-inline-start: 0.5rem;">All-India Live &amp; GTFS Query</span>
            </div>
            <div class="sort-wrap">
              <label for="sort-by">Sort by:</label>
              <select id="sort-by" [(ngModel)]="sortBy" (change)="loadTrips()">
                <option value="departure">Earliest Departure</option>
                <option value="arrival">Earliest Arrival</option>
                <option value="price">Lowest Price</option>
                <option value="duration">Shortest Duration</option>
              </select>
            </div>
          </div>

          @if (loading()) {
            <div class="trips-list">
              @for (sk of [1,2,3]; track sk) {
                <div class="card trip-card" style="display:grid; grid-template-columns:1.1fr 1.3fr 0.7fr; gap:1rem;">
                  <div><div class="skeleton-box" style="height:18px;width:55%;margin-bottom:8px;"></div><div class="skeleton-box" style="height:22px;width:78%;"></div></div>
                  <div><div class="skeleton-box" style="height:20px;width:90%;margin-bottom:8px;"></div><div class="skeleton-box" style="height:14px;width:65%;"></div></div>
                  <div><div class="skeleton-box" style="height:28px;width:70%;margin-left:auto;"></div></div>
                </div>
              }
            </div>
          } @else if (trips().length === 0) {
            <div class="card empty-state">
              <h3>No buses match your search filters</h3>
              <p>Try clearing the travel date or selecting "All Origins / Destinations" to inspect available All-India GTFS &amp; operator schedules.</p>
              <button type="button" class="btn btn-primary btn-sm" (click)="resetAll()">Show All Upcoming Trips</button>
            </div>
          } @else {
            <div class="trips-list">
              @for (trip of trips(); track trip.id) {
                <article class="card trip-card">
                  <div class="trip-main">
                    <div class="trip-op">
                      <div class="op-badges">
                        <span class="badge badge-info">{{ trip.bus.acType }}</span>
                        <span class="badge badge-neutral">{{ trip.bus.seatLayoutType.replace('_', ' + ') }}</span>
                        @if (trip.sourceType === 'LIVE_EXTERNAL') {
                          <span class="badge badge-live">LIVE FEED</span>
                        } @else if (trip.sourceType === 'STATIC_SCHEDULE') {
                          <span class="badge badge-static">STATIC GTFS</span>
                        } @else {
                          <span class="badge badge-live">BOOKABLE</span>
                        }
                      </div>
                      <h3>{{ trip.bus.operatorName }}</h3>
                      <p class="bus-sub">{{ trip.bus.busName }} &middot; {{ trip.bus.busType }}</p>
                      <div class="amenities-row">
                        @for (am of trip.bus.amenities.slice(0, 4); track am) {
                          <span class="amenity-chip">{{ am }}</span>
                        }
                      </div>
                      @if (trip.sourceAttribution) {
                        <small class="src-attr">{{ trip.sourceAttribution }}</small>
                      }
                    </div>

                    <div class="trip-timing">
                      <div class="time-block">
                        <strong class="tabular">{{ trip.departureTime | date:'hh:mm a' }}</strong>
                        <span>{{ trip.route.sourceCity }}</span>
                        <small>{{ trip.departureTime | date:'dd MMM' }}</small>
                        <small class="pt">Board: {{ trip.boardingPoints[0] }}</small>
                      </div>
                      <div class="dur-line">
                        <span>{{ Math.floor(trip.durationMinutes / 60) }}h {{ trip.durationMinutes % 60 }}m</span>
                        <div class="line"></div>
                        <small>{{ trip.route.distanceKm }} km</small>
                      </div>
                      <div class="time-block">
                        <strong class="tabular">{{ trip.arrivalTime | date:'hh:mm a' }}</strong>
                        <span>{{ trip.route.destinationCity }}</span>
                        <small>{{ trip.arrivalTime | date:'dd MMM' }}</small>
                        <small class="pt">Drop: {{ trip.droppingPoints[0] }}</small>
                      </div>
                    </div>

                    <div class="trip-cta">
                      @if (trip.fareStatus === 'NOT_PUBLISHED' || !trip.fare || trip.fare === 0) {
                        <div class="price-unpub">Fare Not Published</div>
                      } @else {
                        <div class="price-val tabular">{{ trip.fare | currency:'INR':'symbol':'1.0-0' }}</div>
                      }
                      <small class="fare-tag" [attr.title]="trip.priceNote || ''">
                        @if (trip.fareStatus === 'VERIFIED_LISTED') {
                          Verified Listed Fare
                        } @else if (trip.fareStatus === 'ESTIMATED') {
                          Estimated Fare &middot; Check Operator
                        } @else if (trip.fareStatus === 'NOT_PUBLISHED') {
                          Official Timetable Only
                        } @else {
                          Published Operator Tariff
                        }
                      </small>

                      @if (trip.sourceType === 'LIVE_EXTERNAL') {
                        <div class="seats-left">Live Operator Inventory</div>
                        @if (trip.externalBookingUrl) {
                          <a [href]="trip.externalBookingUrl" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">
                            Book on Operator &#8599;
                          </a>
                        }
                      } @else if (trip.sourceType === 'STATIC_SCHEDULE') {
                        <div class="seats-left">Scheduled Capacity: {{ trip.totalSeats }}</div>
                        @if (trip.externalBookingUrl) {
                          <a [href]="trip.externalBookingUrl" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">
                            Operator Portal &#8599;
                          </a>
                        }
                      } @else {
                        <div class="seats-left" [class.low]="trip.availableSeats <= 6">
                          {{ trip.availableSeats }} / {{ trip.totalSeats }} seats left
                        </div>
                        <a [routerLink]="['/trips', trip.id, 'seats']" [queryParams]="{ pax: searchForm.value.passengers || 1 }" class="btn btn-primary btn-sm">
                          View Seats
                        </a>
                      }
                      <button type="button" class="btn btn-secondary btn-sm" (click)="openMap(trip.route)">
                        Route Map
                      </button>
                    </div>
                  </div>
                </article>
              }
            </div>
          }
        </section>
      </div>

      <!-- Native Dialog for Route Map -->
      <dialog #mapDialog class="bb-dialog" aria-labelledby="map-dlg-title">
        <div class="dlg-head">
          <h1 id="map-dlg-title">Corridor Route Map</h1>
          <button type="button" class="btn btn-secondary btn-sm" (click)="closeMap()">Close</button>
        </div>
        <div class="dlg-content">
          @if (selectedRoute()) {
            <app-route-map [route]="selectedRoute()" [heightPx]="360" />
          }
        </div>
      </dialog>
    </main>
    <app-footer />
  `,
  styles: [`
    .search-page { padding-block: 1.75rem; display: flex; flex-direction: column; gap: 1.25rem; }
    .search-strip {
      padding: 1.25rem;
      background: linear-gradient(135deg, rgba(224, 242, 254, 0.72), rgba(255, 255, 255, 0.92));
      border-color: rgba(186, 230, 253, 0.9);
      box-shadow: var(--bb-shadow-md);
    }
    .strip-grid { display: grid; grid-template-columns: 1fr auto 1fr 0.85fr 0.85fr 0.55fr auto; gap: 0.7rem; align-items: end; }
    .swap-btn { min-inline-size: 38px; min-block-size: 44px; border-radius: 999px; border: 1px solid var(--bb-slate-300); background: #fff; color: var(--bb-navy-900); font-weight: 700; cursor: pointer; }
    .return-banner { margin-block-start: 0.85rem; padding-block-start: 0.75rem; border-block-start: 1px solid rgba(148,163,184,0.35); display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.5rem; font-size: 0.875rem; color: var(--bb-navy-900); }
    .strip-actions { display: flex; gap: 0.5rem; }
    .search-layout { display: grid; grid-template-columns: 270px minmax(0, 1fr); gap: 1.25rem; align-items: start; }
    .filters-panel { padding: 1.25rem; position: sticky; inset-block-start: 88px; }
    .filters-panel h2 { font-size: 1.05rem; margin-block-end: 1rem; }
    .results-col { display: flex; flex-direction: column; gap: 1rem; }
    .results-bar { padding: 0.95rem 1.25rem; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.75rem; }
    .sort-wrap { display: flex; align-items: center; gap: 0.5rem; font-size: 0.875rem; font-weight: 600; }
    .sort-wrap select { min-block-size: 38px; padding: 0.3rem 0.65rem; border-radius: 999px; border: 1px solid var(--bb-slate-300); font: inherit; background: #fff; }
    .trips-list { display: flex; flex-direction: column; gap: 1rem; }
    .trip-card { padding: 1.35rem; }
    .trip-card:hover { border-color: rgba(43, 130, 246, 0.45); box-shadow: var(--bb-shadow-md); }
    @media (prefers-reduced-motion: no-preference) {
      .trip-card:hover { transform: translateY(-2px); }
    }
    .trip-main { display: grid; grid-template-columns: 1.1fr 1.3fr 0.75fr; gap: 1.25rem; align-items: center; }
    .op-badges { display: flex; flex-wrap: wrap; gap: 0.35rem; margin-block-end: 0.45rem; }
    .trip-op h3 { font-size: 1.1rem; margin-block-end: 0.2rem; }
    .bus-sub { margin: 0 0 0.5rem; font-size: 0.85rem; color: var(--bb-slate-500); }
    .amenities-row { display: flex; flex-wrap: wrap; gap: 0.35rem; }
    .amenity-chip { font-size: 0.72rem; padding: 0.15rem 0.5rem; background: var(--bb-slate-100); border-radius: 6px; color: var(--bb-slate-700); }
    .trip-timing { display: grid; grid-template-columns: 1fr auto 1fr; gap: 0.75rem; align-items: center; }
    .time-block { display: flex; flex-direction: column; }
    .time-block strong { font-size: 1.15rem; color: var(--bb-navy-900); }
    .time-block span { font-weight: 600; font-size: 0.9rem; }
    .time-block small { color: var(--bb-slate-500); font-size: 0.78rem; }
    .time-block .pt { color: var(--bb-navy-800); margin-block-start: 0.2rem; }
    .dur-line { text-align: center; font-size: 0.78rem; color: var(--bb-slate-500); min-inline-size: 80px; }
    .dur-line .line { block-size: 2px; background: var(--bb-slate-300); margin-block: 0.25rem; }
    .trip-cta { display: flex; flex-direction: column; align-items: flex-end; gap: 0.45rem; border-inline-start: 1px solid var(--bb-slate-200); padding-inline-start: 1rem; }
    .price-val { font-size: 1.45rem; font-weight: 800; color: var(--bb-navy-900); }
    .price-unpub { font-size: 0.95rem; font-weight: 700; color: var(--bb-slate-700); }
    .fare-tag { font-size: 0.72rem; color: var(--bb-slate-500); text-align: right; }
    .src-attr { display: block; margin-block-start: 0.45rem; font-size: 0.72rem; color: var(--bb-slate-500); }
    .badge-live { background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; }
    .badge-static { background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; }
    .seats-left { font-size: 0.8rem; font-weight: 600; color: var(--bb-success); }
    .seats-left.low { color: var(--bb-warning); }
    .empty-state { padding: 2.5rem; text-align: center; }
    .dlg-head { display: flex; justify-content: space-between; align-items: center; padding: 1rem 1.25rem; border-block-end: 1px solid var(--bb-slate-200); }
    .dlg-head h1 { font-size: 1.1rem; }
    .dlg-content { padding: 1rem 1.25rem 1.25rem; }
    @media (max-width: 960px) {
      .strip-grid { grid-template-columns: 1fr 1fr; }
      .search-layout { grid-template-columns: 1fr; }
      .filters-panel { position: static; }
      .trip-main { grid-template-columns: 1fr; }
      .trip-cta { border-inline-start: 0; border-block-start: 1px solid var(--bb-slate-200); padding-inline-start: 0; padding-block-start: 0.85rem; align-items: stretch; }
    }
  `]
})
export class TripSearchComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly tripService = inject(TripService);
  readonly i18n = inject(I18nService);
  protected readonly Math = Math;

  @ViewChild('mapDialog') mapDialog!: ElementRef<HTMLDialogElement>;

  readonly cities = signal<string[]>([]);
  readonly trips = signal<Trip[]>([]);
  readonly loading = signal(true);
  readonly selectedRoute = signal<Route | null>(null);

  acType = '';
  seatLayout = '';
  departureSlot = '';
  operator = '';
  dataSource = '';
  maxFare: number | null = null;
  sortBy = 'departure';

  readonly searchForm = this.fb.group({
    source: [''],
    destination: [''],
    date: [''],
    returnDate: [''],
    passengers: [1]
  });

  ngOnInit(): void {
    this.tripService.getCities().subscribe({
      next: (res) => this.cities.set(res.data || []),
      error: () => {}
    });

    this.route.queryParamMap.subscribe((qp) => {
      this.searchForm.patchValue({
        source: qp.get('source') || '',
        destination: qp.get('destination') || '',
        date: qp.get('date') || '',
        returnDate: qp.get('returnDate') || '',
        passengers: Number(qp.get('passengers') || 1)
      });
      this.loadTrips();
    });
  }

  swapCities(): void {
    const src = this.searchForm.value.source || '';
    const dst = this.searchForm.value.destination || '';
    this.searchForm.patchValue({ source: dst, destination: src });
  }

  searchReturnLeg(): void {
    const v = this.searchForm.value;
    this.searchForm.patchValue({
      source: v.destination || '',
      destination: v.source || '',
      date: v.returnDate || '',
      returnDate: ''
    });
    this.loadTrips();
  }

  loadTrips(): void {
    this.loading.set(true);
    const v = this.searchForm.value;
    this.tripService.searchTrips({
      source: v.source || undefined,
      destination: v.destination || undefined,
      date: v.date || undefined,
      passengers: Number(v.passengers || 1),
      acType: this.acType || undefined,
      seatLayout: this.seatLayout || undefined,
      operator: this.operator || undefined,
      maxFare: this.maxFare,
      departureSlot: this.departureSlot || undefined,
      sortBy: this.sortBy,
      dataSource: this.dataSource || undefined
    }).subscribe({
      next: (res) => {
        this.trips.set(res.data || []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  resetAll(): void {
    this.acType = '';
    this.seatLayout = '';
    this.departureSlot = '';
    this.operator = '';
    this.dataSource = '';
    this.maxFare = null;
    this.sortBy = 'departure';
    this.searchForm.reset({ source: '', destination: '', date: '', passengers: 1 });
    this.router.navigate(['/search']);
    this.loadTrips();
  }

  openMap(r: Route): void {
    this.selectedRoute.set(r);
    this.mapDialog.nativeElement.showModal();
  }

  closeMap(): void {
    this.mapDialog.nativeElement.close();
  }
}
