import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { NavbarComponent } from '../../layout/navbar/navbar.component';
import { FooterComponent } from '../../layout/footer/footer.component';
import { TripService } from '../../core/services/trip.service';
import { Route, Trip } from '../../core/models/api.model';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, NavbarComponent, FooterComponent, CurrencyPipe, DatePipe],
  template: `
    <app-navbar />
    <main id="content">
      <!-- Sky-Glass Atmospheric Hero Section -->
      <section class="hero">
        <div class="sky-clouds" aria-hidden="true"></div>
        <div class="container hero-stage">
          <div class="hero-copy">
            <span class="hero-pill">All-India Bus Booking &middot; Live Operator &amp; RTC Feeds</span>
            <h1>Your Journey, Our Responsibility.</h1>
            <p class="hero-sub">
              Discover routes across India, compare live operator fares and State RTC timetables, and book with instant QR tickets.
            </p>
            <div class="hero-trust">
              <span>&#10003; 110+ Indian Cities &amp; State RTCs</span>
              <span>&#10003; Transaction-Safe Seat Locking</span>
              <span>&#10003; QR Digital Boarding Pass</span>
            </div>
          </div>

          <div class="hero-card glass-panel">
            <search>
              <form [formGroup]="searchForm" (ngSubmit)="onSearch()" novalidate>
                <div class="search-dock-grid">
                  <div class="field dock-field">
                    <label for="from-city">From City</label>
                    <input id="from-city" type="text" list="bb-cities" formControlName="source" placeholder="e.g. Mumbai or Delhi" autocomplete="off">
                  </div>
                  <div class="field dock-field">
                    <label for="to-city">To City</label>
                    <input id="to-city" type="text" list="bb-cities" formControlName="destination" placeholder="e.g. Pune or Jaipur" autocomplete="off">
                  </div>
                  <div class="field dock-field">
                    <label for="journey-date">Journey Date</label>
                    <input id="journey-date" type="date" formControlName="date" [min]="todayStr">
                  </div>
                  <div class="field dock-field">
                    <label for="pax-count">Passengers</label>
                    <select id="pax-count" formControlName="passengers">
                      @for (n of [1,2,3,4,5,6]; track n) {
                        <option [value]="n">{{ n }} {{ n === 1 ? 'Passenger' : 'Passengers' }}</option>
                      }
                    </select>
                  </div>
                  <button type="submit" class="btn btn-primary search-submit">Search Buses</button>
                </div>
                <datalist id="bb-cities">
                  @for (city of cities(); track city) {
                    <option [value]="city"></option>
                  }
                </datalist>
              </form>
            </search>
          </div>

          <!-- macOS-style Floating Quick-Route Dock -->
          <div class="macos-dock glass-panel" role="region" aria-label="Popular All-India Quick Corridors" tabindex="0">
            <span class="dock-label">Quick Corridors</span>
            @for (d of dockRoutes; track d.label) {
              <button type="button" class="dock-item" (click)="quickSearch(d.from, d.to)">
                <span class="dock-icon" aria-hidden="true">{{ d.tag }}</span>
                <span class="dock-text">{{ d.label }}</span>
              </button>
            }
          </div>
        </div>
      </section>

      <!-- Popular Destinations -->
      <section class="section container">
        <div class="section-head">
          <div>
            <h2>Popular Destinations</h2>
            <p>Explore high-frequency intercity hubs across Maharashtra, Karnataka, Gujarat, Goa, and North India.</p>
          </div>
          <a routerLink="/search" class="btn btn-secondary btn-sm">View All Trips</a>
        </div>
        <div class="dest-grid">
          @for (d of destinations; track d.city) {
            <button type="button" class="dest-card card" (click)="quickSearch(d.from, d.city)">
              <span class="dest-tag">{{ d.tag }}</span>
              <strong>{{ d.city }}</strong>
              <small>{{ d.from }} &rarr; {{ d.city }}</small>
            </button>
          }
        </div>
      </section>

      <!-- Featured Bus Routes -->
      <section class="section container">
        <div class="section-head">
          <div>
            <h2>Featured Bus Routes <span class="badge badge-demo">Demo Dataset</span></h2>
            <p>Live corridors loaded directly from our PostgreSQL fleet database.</p>
          </div>
        </div>

        @if (loading()) {
          <p class="loading-note">Loading featured routes from server...</p>
        } @else {
          <div class="routes-grid">
            @for (route of featuredRoutes(); track route.id) {
              <article class="route-card card">
                <div class="route-top">
                  <span class="badge badge-info">{{ route.routeCode }}</span>
                  <span class="route-dist">{{ route.distanceKm }} km</span>
                </div>
                <h3>{{ route.sourceCity }} &rarr; {{ route.destinationCity }}</h3>
                <p class="route-meta">Est. Duration: {{ Math.floor(route.estimatedDurationMinutes / 60) }}h {{ route.estimatedDurationMinutes % 60 }}m &middot; {{ route.stops.length }} Stops</p>
                <button type="button" class="btn btn-secondary btn-sm" (click)="quickSearch(route.sourceCity, route.destinationCity)">
                  Check Buses
                </button>
              </article>
            }
          </div>
        }
      </section>

      <!-- Upcoming Featured Trips -->
      @if (featuredTrips().length > 0) {
        <section class="section container">
          <div class="section-head">
            <div>
              <h2>Upcoming Scheduled Departures</h2>
              <p>Book seats directly on upcoming departures.</p>
            </div>
          </div>
          <div class="routes-grid">
            @for (trip of featuredTrips(); track trip.id) {
              <article class="route-card card">
                <div class="route-top">
                  <span class="badge badge-success">{{ trip.sourceType === 'STATIC_SCHEDULE' ? 'GTFS Timetable' : trip.availableSeats + ' seats left' }}</span>
                  <span class="tabular fare-tag">
                    {{ (trip.fareStatus === 'NOT_PUBLISHED' || !trip.fare || trip.fare === 0) ? 'Fare Not Published' : (trip.fare | currency:'INR':'symbol':'1.0-0') }}
                  </span>
                </div>
                <h3>{{ trip.route.sourceCity }} &rarr; {{ trip.route.destinationCity }}</h3>
                <p class="route-meta">{{ trip.bus.operatorName }} &middot; {{ trip.bus.busType }}</p>
                <p class="route-meta tabular">Departs: {{ trip.departureTime | date:'dd MMM, hh:mm a' }}</p>
                @if (trip.sourceType === 'STATIC_SCHEDULE') {
                  <button type="button" class="btn btn-secondary btn-sm" (click)="quickSearch(trip.route.sourceCity, trip.route.destinationCity)">
                    Inspect Corridor
                  </button>
                } @else {
                  <a [routerLink]="['/trips', trip.id, 'seats']" class="btn btn-primary btn-sm">Select Seats</a>
                }
              </article>
            }
          </div>
        </section>
      }

      <!-- Why Choose BusBuddy & Benefits -->
      <section class="benefits-band">
        <div class="container">
          <h2 style="text-align: center; margin-block-end: 0.5rem;">Why Choose BusBuddy</h2>
          <p style="text-align: center; color: var(--bb-slate-500); margin-block-end: 2rem;">
            Engineered for commercial reliability, seat safety, and transparent fleet operations.
          </p>
          <div class="benefits-grid">
            <div class="benefit-card card">
              <h3>Atomic Seat Protection</h3>
              <p>Database row-level locking and unique active seat constraints guarantee zero double-booking.</p>
            </div>
            <div class="benefit-card card">
              <h3>Instant QR E-Tickets</h3>
              <p>Every confirmed reservation generates a unique PNR and scannable QR boarding pass.</p>
            </div>
            <div class="benefit-card card">
              <h3>Interactive Route Maps</h3>
              <p>Preview corridor stops and distances on OpenStreetMap before choosing your boarding point.</p>
            </div>
            <div class="benefit-card card">
              <h3>Full Fleet Governance</h3>
              <p>Dedicated Admin and Staff consoles with live KPIs, overlap checks, and CSV reporting.</p>
            </div>
          </div>
        </div>
      </section>

      <!-- Customer Testimonials (Clearly Marked Demo Content) -->
      <section class="section container">
        <div class="section-head">
          <div>
            <h2>Passenger Feedback <span class="badge badge-demo">Demo Content</span></h2>
            <p>Illustrative testimonials demonstrating customer review presentation.</p>
          </div>
        </div>
        <div class="testi-grid">
          <blockquote class="card testi-card">
            <p>"Booking my Mumbai to Pune sleeper seat took under two minutes, and the QR ticket worked smoothly at the boarding point."</p>
            <footer>&mdash; Ananya K., Pune (Demo Review)</footer>
          </blockquote>
          <blockquote class="card testi-card">
            <p>"Having clear lower/upper deck pricing and exact boarding stops on the map made planning our Goa trip effortless."</p>
            <footer>&mdash; Siddharth M., Mumbai (Demo Review)</footer>
          </blockquote>
          <blockquote class="card testi-card">
            <p>"Instant cancellation and transparent GST fare breakdown gave our family complete peace of mind."</p>
            <footer>&mdash; Neha R., Bengaluru (Demo Review)</footer>
          </blockquote>
        </div>
      </section>
    </main>
    <app-footer />
  `,
  styles: [`
    .hero {
      position: relative;
      overflow: hidden;
      background:
        radial-gradient(ellipse 80% 55% at 20% 25%, rgba(255, 255, 255, 0.85), transparent 60%),
        radial-gradient(ellipse 70% 50% at 82% 20%, rgba(255, 255, 255, 0.82), transparent 58%),
        radial-gradient(ellipse 110% 40% at 50% 106%, rgba(167, 243, 208, 0.55), transparent 65%),
        linear-gradient(180deg, #9dd2ff 0%, #cce8ff 52%, #e9f4ff 84%, #effaf4 100%);
      color: var(--bb-navy-900);
      padding-block: 3.25rem 3.75rem;
      border-block-end: 1px solid rgba(191, 219, 254, 0.7);
    }
    .sky-clouds {
      position: absolute;
      inset: 0;
      pointer-events: none;
      background:
        radial-gradient(circle at 15% 70%, rgba(255, 255, 255, 0.65) 0%, transparent 28%),
        radial-gradient(circle at 86% 68%, rgba(255, 255, 255, 0.65) 0%, transparent 30%);
    }
    .hero-stage {
      position: relative;
      z-index: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 1.75rem;
      text-align: center;
    }
    .hero-copy {
      max-inline-size: 760px;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .hero-pill {
      display: inline-flex;
      align-items: center;
      padding: 0.4rem 1rem;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.82);
      backdrop-filter: blur(12px);
      border: 1px solid rgba(255, 255, 255, 0.95);
      color: var(--bb-navy-800);
      font-size: 0.82rem;
      font-weight: 700;
      box-shadow: 0 4px 14px rgba(15, 41, 74, 0.06);
      margin-block-end: 1rem;
    }
    .hero h1 {
      color: var(--bb-navy-950);
      font-size: clamp(2.15rem, 4.6vw, 3.35rem);
      line-height: 1.08;
      margin-block-end: 0.9rem;
      text-shadow: 0 2px 18px rgba(255, 255, 255, 0.7);
    }
    .hero-sub {
      color: var(--bb-slate-700);
      font-size: 1.08rem;
      max-inline-size: 62ch;
      margin-block: 0 1.15rem;
      font-weight: 500;
    }
    .hero-trust {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.85rem 1.35rem;
      font-size: 0.86rem;
      color: var(--bb-navy-900);
      font-weight: 600;
    }
    .hero-card {
      inline-size: min(100%, 1060px);
      padding: 1.35rem 1.5rem;
      border-radius: 24px;
      text-align: start;
      color: var(--bb-slate-900);
    }
    .search-dock-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr)) auto;
      gap: 0.9rem;
      align-items: end;
    }
    .dock-field {
      margin-block-end: 0;
    }
    .dock-field input,
    .dock-field select {
      border-radius: 12px;
      border-color: rgba(148, 163, 184, 0.65);
      background: rgba(255, 255, 255, 0.94);
    }
    .search-submit {
      min-block-size: 46px;
      padding-inline: 1.6rem;
      font-size: 0.96rem;
    }
    .macos-dock {
      display: flex;
      align-items: center;
      gap: 0.55rem;
      padding: 0.55rem 0.75rem;
      border-radius: 999px;
      max-inline-size: 100%;
      overflow-x: auto;
      scroll-snap-type: x mandatory;
    }
    .dock-label {
      font-size: 0.74rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--bb-slate-500);
      padding-inline: 0.5rem 0.25rem;
      white-space: nowrap;
    }
    .dock-item {
      flex: 0 0 auto;
      scroll-snap-align: start;
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      min-block-size: 38px;
      padding: 0.35rem 0.85rem 0.35rem 0.45rem;
      border-radius: 999px;
      border: 1px solid rgba(203, 213, 225, 0.75);
      background: rgba(255, 255, 255, 0.92);
      color: var(--bb-navy-900);
      font-size: 0.82rem;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      transition: background-color 0.16s ease, box-shadow 0.16s ease, scale 150ms ease-out;
    }
    .dock-item:active { scale: 0.96; }
    .dock-item:hover {
      background: #ffffff;
      box-shadow: 0 6px 16px rgba(15, 41, 74, 0.12);
    }
    @media (prefers-reduced-motion: no-preference) {
      .dock-item {
        transition: transform 260ms ease-out, background-color 0.16s ease, box-shadow 0.16s ease, scale 150ms ease-out;
        transition-timing-function: linear(0, 0.45 15%, 1.08 35%, 0.97 55%, 1.01 75%, 1), ease, ease, ease-out;
      }
      .dock-item:hover {
        transform: translateY(-3px) scale(1.03);
      }
      .hero-card {
        animation: heroFloatIn 360ms ease-out both;
      }
    }
    @keyframes heroFloatIn {
      from { opacity: 0; translate: 0 10px; }
    }
    .dock-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0.16rem 0.45rem;
      border-radius: 999px;
      background: var(--bb-blue-100);
      color: var(--bb-blue-600);
      font-size: 0.7rem;
      font-weight: 800;
      letter-spacing: 0.03em;
    }
    .section { padding-block: 3rem; }
    .section-head {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: flex-end;
      gap: 1rem;
      margin-block-end: 1.5rem;
    }
    .section-head h2 { font-size: 1.55rem; margin-block-end: 0.25rem; }
    .section-head p { margin: 0; color: var(--bb-slate-500); }
    .dest-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
      gap: 1rem;
    }
    .dest-card {
      padding: 1.15rem;
      text-align: start;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      transition: transform 0.16s ease, border-color 0.16s ease;
    }
    .dest-card:hover {
      transform: translateY(-2px);
      border-color: var(--bb-blue-500);
    }
    .dest-tag { font-size: 0.72rem; font-weight: 700; color: var(--bb-blue-600); text-transform: uppercase; }
    .dest-card strong { font-size: 1.1rem; color: var(--bb-navy-900); }
    .dest-card small { color: var(--bb-slate-500); }
    .routes-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
      gap: 1.25rem;
    }
    .route-card {
      padding: 1.35rem;
      display: flex;
      flex-direction: column;
      gap: 0.65rem;
    }
    .route-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .route-dist { font-size: 0.85rem; font-weight: 600; color: var(--bb-slate-500); }
    .fare-tag { font-size: 1.15rem; font-weight: 800; color: var(--bb-navy-900); }
    .route-card h3 { font-size: 1.1rem; }
    .route-meta { margin: 0; font-size: 0.875rem; color: var(--bb-slate-500); }
    .benefits-band {
      background: #eef4fc;
      padding-block: 3.5rem;
      border-block: 1px solid var(--bb-slate-200);
    }
    .benefits-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 1.25rem;
    }
    .benefit-card { padding: 1.35rem; }
    .benefit-card h3 { font-size: 1.05rem; margin-block-end: 0.45rem; }
    .benefit-card p { margin: 0; font-size: 0.9rem; color: var(--bb-slate-700); }
    .testi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 1.25rem;
    }
    .testi-card {
      margin: 0;
      padding: 1.35rem;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 0.75rem;
    }
    .testi-card p { margin: 0; color: var(--bb-slate-700); font-style: italic; }
    .testi-card footer { font-size: 0.85rem; font-weight: 600; color: var(--bb-navy-900); }
    @media (max-width: 960px) {
      .search-dock-grid { grid-template-columns: 1fr 1fr; }
      .search-submit { grid-column: 1 / -1; }
    }
    @media (max-width: 560px) {
      .search-dock-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class HomeComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly tripService = inject(TripService);
  protected readonly Math = Math;

  readonly todayStr = new Date().toISOString().split('T')[0];
  readonly cities = signal<string[]>([]);
  readonly featuredRoutes = signal<Route[]>([]);
  readonly featuredTrips = signal<Trip[]>([]);
  readonly loading = signal(true);

  readonly dockRoutes = [
    { from: 'Mumbai', to: 'Pune', tag: 'MH', label: 'Mumbai -> Pune' },
    { from: 'Delhi', to: 'Jaipur', tag: 'DL', label: 'Delhi -> Jaipur' },
    { from: 'Bengaluru', to: 'Chennai', tag: 'KA', label: 'Bengaluru -> Chennai' },
    { from: 'Hyderabad', to: 'Vijayawada', tag: 'TS', label: 'Hyderabad -> Vijayawada' },
    { from: 'Ahmedabad', to: 'Surat', tag: 'GJ', label: 'Ahmedabad -> Surat' },
    { from: 'Guwahati', to: 'Shillong', tag: 'NE', label: 'Guwahati -> Shillong' }
  ];

  readonly destinations = [
    { from: 'Mumbai', city: 'Pune', tag: 'Maharashtra' },
    { from: 'Delhi', city: 'Jaipur', tag: 'Rajasthan' },
    { from: 'Bengaluru', city: 'Chennai', tag: 'South Corridor' },
    { from: 'Hyderabad', city: 'Vijayawada', tag: 'Telangana - AP' },
    { from: 'Ahmedabad', city: 'Surat', tag: 'Gujarat' },
    { from: 'Mumbai', city: 'Panaji', tag: 'Konkan - Goa' }
  ];

  readonly searchForm = this.fb.group({
    source: [''],
    destination: [''],
    date: [''],
    passengers: [1, [Validators.min(1), Validators.max(6)]]
  });

  ngOnInit(): void {
    this.tripService.getCities().subscribe({
      next: (res) => this.cities.set(res.data || []),
      error: () => {}
    });
    this.tripService.getFeaturedRoutes().subscribe({
      next: (res) => {
        this.featuredRoutes.set(res.data || []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
    this.tripService.getFeaturedTrips().subscribe({
      next: (res) => this.featuredTrips.set(res.data || []),
      error: () => {}
    });
  }

  onSearch(): void {
    const v = this.searchForm.value;
    this.router.navigate(['/search'], {
      queryParams: {
        source: v.source || undefined,
        destination: v.destination || undefined,
        date: v.date || undefined,
        passengers: v.passengers || 1
      }
    });
  }

  quickSearch(source: string, destination: string): void {
    this.router.navigate(['/search'], {
      queryParams: { source, destination, passengers: 1 }
    });
  }
}
