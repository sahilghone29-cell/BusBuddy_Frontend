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
      <!-- Hero Section -->
      <section class="hero">
        <div class="container hero-grid">
          <div class="hero-copy">
            <span class="hero-pill">Intercity Bus Booking &amp; Fleet Operations</span>
            <h1>Your Journey, Our Responsibility.</h1>
            <p class="hero-sub">
              Discover routes, compare buses, and book your next journey with confidence. Real-time seat availability, verified schedules, and instant PNR tickets.
            </p>
            <div class="hero-trust">
              <span>&#10003; Transaction-Safe Seat Locking</span>
              <span>&#10003; QR Digital Boarding Pass</span>
              <span>&#10003; Transparent GST Billing</span>
            </div>
          </div>

          <div class="hero-card card">
            <h2>Find Your Bus</h2>
            <search>
              <form [formGroup]="searchForm" (ngSubmit)="onSearch()" novalidate>
                <div class="search-grid">
                  <div class="field">
                    <label for="from-city">From City</label>
                    <input id="from-city" type="text" list="bb-cities" formControlName="source" placeholder="e.g. Mumbai" autocomplete="off">
                  </div>
                  <div class="field">
                    <label for="to-city">To City</label>
                    <input id="to-city" type="text" list="bb-cities" formControlName="destination" placeholder="e.g. Pune" autocomplete="off">
                  </div>
                  <div class="field">
                    <label for="journey-date">Journey Date</label>
                    <input id="journey-date" type="date" formControlName="date" [min]="todayStr">
                  </div>
                  <div class="field">
                    <label for="pax-count">Passengers</label>
                    <select id="pax-count" formControlName="passengers">
                      @for (n of [1,2,3,4,5,6]; track n) {
                        <option [value]="n">{{ n }} {{ n === 1 ? 'Passenger' : 'Passengers' }}</option>
                      }
                    </select>
                  </div>
                </div>
                <datalist id="bb-cities">
                  @for (city of cities(); track city) {
                    <option [value]="city"></option>
                  }
                </datalist>
                <button type="submit" class="btn btn-primary search-submit">Search Buses</button>
              </form>
            </search>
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
                  <span class="badge badge-success">{{ trip.availableSeats }} seats left</span>
                  <span class="tabular fare-tag">{{ trip.fare | currency:'INR':'symbol':'1.0-0' }}</span>
                </div>
                <h3>{{ trip.route.sourceCity }} &rarr; {{ trip.route.destinationCity }}</h3>
                <p class="route-meta">{{ trip.bus.operatorName }} &middot; {{ trip.bus.busType }}</p>
                <p class="route-meta tabular">Departs: {{ trip.departureTime | date:'dd MMM, hh:mm a' }}</p>
                <a [routerLink]="['/trips', trip.id, 'seats']" class="btn btn-primary btn-sm">Select Seats</a>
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
      background: linear-gradient(135deg, #091a32 0%, #0f294a 58%, #16488a 100%);
      color: #ffffff;
      padding-block: 4rem 4.5rem;
    }
    .hero-grid {
      display: grid;
      grid-template-columns: 1.1fr 0.95fr;
      gap: 2.5rem;
      align-items: center;
    }
    .hero-pill {
      display: inline-block;
      padding: 0.35rem 0.85rem;
      border-radius: 999px;
      background: rgba(56, 189, 248, 0.16);
      color: #bae6fd;
      font-size: 0.8rem;
      font-weight: 600;
      margin-block-end: 1rem;
    }
    .hero h1 {
      color: #ffffff;
      font-size: clamp(2rem, 4vw, 3.1rem);
      line-height: 1.12;
      margin-block-end: 1rem;
    }
    .hero-sub {
      color: #cbd5e1;
      font-size: 1.0625rem;
      max-inline-size: 54ch;
      margin-block-end: 1.5rem;
    }
    .hero-trust {
      display: flex;
      flex-wrap: wrap;
      gap: 1rem;
      font-size: 0.875rem;
      color: #e0f2fe;
      font-weight: 500;
    }
    .hero-card {
      padding: 1.75rem;
      color: var(--bb-slate-900);
      box-shadow: var(--bb-shadow-lg);
    }
    .hero-card h2 {
      font-size: 1.25rem;
      margin-block-end: 1.15rem;
    }
    .search-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 0.85rem;
    }
    .search-submit {
      inline-size: 100%;
      min-block-size: 48px;
      font-size: 1rem;
      margin-block-start: 0.25rem;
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
    @media (max-width: 900px) {
      .hero-grid { grid-template-columns: 1fr; }
      .search-grid { grid-template-columns: 1fr; }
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

  readonly destinations = [
    { from: 'Mumbai', city: 'Pune', tag: 'Expressway' },
    { from: 'Mumbai', city: 'Goa', tag: 'Coastal' },
    { from: 'Pune', city: 'Bengaluru', tag: 'Overnight' },
    { from: 'Pune', city: 'Hyderabad', tag: 'Tech Hub' },
    { from: 'Mumbai', city: 'Ahmedabad', tag: 'Western' },
    { from: 'Pune', city: 'Nagpur', tag: 'Vidarbha' }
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
