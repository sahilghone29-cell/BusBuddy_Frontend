import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { NavbarComponent } from '../../layout/navbar/navbar.component';
import { FooterComponent } from '../../layout/footer/footer.component';
import { TripService } from '../../core/services/trip.service';
import { PlatformService } from '../../core/services/platform.service';
import { I18nService } from '../../core/services/i18n.service';
import { ToastService } from '../../core/services/toast.service';
import { CouponItem, ReviewItem, Route, TransitOperator, Trip } from '../../core/models/api.model';

const CAMPAIGN_TAGLINES = [
  'Your Journey. Your Rules. Your BusBuddy.',
  'Safar Aapka, Saath BusBuddy Ka!',
  'Every Road Leads to a New Story.',
  'Har Raasta, Ek Nayi Kahaani.',
  'Travel More. Worry Less.',
  'Chalo India, BusBuddy Ke Saath!'
];

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, NavbarComponent, FooterComponent, CurrencyPipe, DatePipe],
  template: `
    <app-navbar />
    <main id="content">
      <!-- Atmospheric Sky & Coral Hero Section -->
      <section class="hero">
        <div class="sky-clouds" aria-hidden="true"></div>
        <div class="container hero-stage">
          <div class="hero-copy">
            <div class="tagline-bar">
              <span class="hero-pill">{{ i18n.t('hero.pill') }}</span>
              <button
                type="button"
                class="pause-btn"
                (click)="toggleRotation()"
              >
                {{ pausedRotation() ? 'Resume Tagline' : 'Pause Tagline' }}
              </button>
            </div>
            <h1>{{ i18n.lang() === 'en' ? activeTagline() : i18n.t('hero.title') }}</h1>
            <p class="hero-sub">{{ i18n.t('hero.sub') }}</p>
            <div class="hero-trust">
              <span>&#10003; 110+ Indian Cities &amp; State RTCs</span>
              <span>&#10003; Row-Locked Seat Protection</span>
              <span>&#10003; Instant QR Boarding Pass</span>
            </div>
          </div>

          <div class="hero-card glass-panel">
            <search>
              <form [formGroup]="searchForm" (ngSubmit)="onSearch()" novalidate>
                <div class="search-dock-grid">
                  <div class="field dock-field">
                    <label for="from-city">{{ i18n.t('search.from') }}</label>
                    <input id="from-city" type="text" list="bb-cities" formControlName="source" placeholder="e.g. Mumbai or Delhi" autocomplete="off">
                  </div>

                  <button
                    type="button"
                    class="swap-btn"
                    [attr.aria-label]="i18n.t('search.swap')"
                    title="Swap Cities"
                    (click)="swapCities()"
                  >
                    &#8644;
                  </button>

                  <div class="field dock-field">
                    <label for="to-city">{{ i18n.t('search.to') }}</label>
                    <input id="to-city" type="text" list="bb-cities" formControlName="destination" placeholder="e.g. Pune or Jaipur" autocomplete="off">
                  </div>
                  <div class="field dock-field">
                    <label for="journey-date">{{ i18n.t('search.date') }}</label>
                    <input id="journey-date" type="date" formControlName="date" [min]="todayStr">
                  </div>
                  <div class="field dock-field">
                    <label for="return-date">{{ i18n.t('search.returnDate') }}</label>
                    <input id="return-date" type="date" formControlName="returnDate" [min]="searchForm.value.date || todayStr">
                  </div>
                  <div class="field dock-field">
                    <label for="pax-count">{{ i18n.t('search.pax') }}</label>
                    <select id="pax-count" formControlName="passengers">
                      @for (n of [1,2,3,4,5,6]; track n) {
                        <option [value]="n">{{ n }}</option>
                      }
                    </select>
                  </div>
                  <button type="submit" class="btn btn-primary search-submit">{{ i18n.t('search.btn') }}</button>
                </div>
                <datalist id="bb-cities">
                  @for (city of cities(); track city) {
                    <option [value]="city"></option>
                  }
                </datalist>
              </form>
            </search>
          </div>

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

      <!-- Offers & Promotions -->
      @if (coupons().length > 0) {
        <section class="section container">
          <div class="section-head">
            <div>
              <h2>{{ i18n.t('offers.title') }}</h2>
              <p>{{ i18n.t('offers.sub') }}</p>
            </div>
          </div>
          <div class="offers-grid">
            @for (c of coupons(); track c.id) {
              <article class="card offer-card">
                <span class="offer-pct">{{ c.discountPercent }}% OFF</span>
                <h3>{{ c.title }}</h3>
                <p>{{ c.description || ('Min order Rs. ' + c.minOrderAmount + ' · Save up to Rs. ' + c.maxDiscount) }}</p>
                <div class="offer-foot">
                  <code class="coupon-code">{{ c.code }}</code>
                  <button type="button" class="btn btn-secondary btn-sm" (click)="copyCode(c.code)">Copy Code</button>
                </div>
              </article>
            }
          </div>
        </section>
      }

      <!-- Popular Destinations -->
      <section class="section container">
        <div class="section-head">
          <div>
            <h2>Popular Destinations Across India</h2>
            <p>High-frequency intercity bus hubs spanning North, West, South, East, and Northeast India.</p>
          </div>
          <a routerLink="/search" class="btn btn-secondary btn-sm">Explore All Corridors</a>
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
            <h2>Featured Intercity Bus Routes</h2>
            <p>Live corridors loaded directly from BusBuddy PostgreSQL &amp; India_GTFS catalog.</p>
          </div>
        </div>

        @if (loading()) {
          <div class="routes-grid">
            @for (n of [1,2,3]; track n) {
              <div class="card route-card">
                <div class="skeleton-box" style="height:20px; width:45%;"></div>
                <div class="skeleton-box" style="height:24px; width:75%;"></div>
                <div class="skeleton-box" style="height:16px; width:60%;"></div>
              </div>
            }
          </div>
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

      <!-- Featured Travel Operators -->
      @if (operators().length > 0) {
        <section class="section container">
          <div class="section-head">
            <div>
              <h2>{{ i18n.t('operators.title') }}</h2>
              <p>{{ i18n.t('operators.sub') }}</p>
            </div>
          </div>
          <div class="op-strip">
            @for (op of operators().slice(0, 8); track op.id) {
              <div class="card op-pill-card">
                <div class="op-top">
                  <strong>{{ op.operatorCode }}</strong>
                  <span class="badge" [class]="op.verified ? 'badge-success' : 'badge-neutral'">
                    {{ op.verified ? 'Verified' : 'Directory' }}
                  </span>
                </div>
                <div class="op-name">{{ op.operatorName }}</div>
                <small>{{ op.stateName || 'India' }} &middot; {{ op.operatorCategory.replace('_', ' ') }}</small>
              </div>
            }
          </div>
        </section>
      }

      <!-- Upcoming Featured Trips -->
      @if (featuredTrips().length > 0) {
        <section class="section container">
          <div class="section-head">
            <div>
              <h2>Upcoming Scheduled Departures</h2>
              <p>Inspect real departure times and book available seats directly.</p>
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
          <h2 style="text-align: center; margin-block-end: 0.5rem;">Why Travelers Choose BusBuddy</h2>
          <p style="text-align: center; color: var(--bb-slate-500); margin-block-end: 2rem;">
            Built for transparent All-India route discovery, row-locked seat integrity, and modern fleet operations.
          </p>
          <div class="benefits-grid">
            <div class="benefit-card card">
              <h3>Atomic Seat Protection</h3>
              <p>PostgreSQL row-level locking and active seat constraints guarantee zero double-booking across concurrent travelers.</p>
            </div>
            <div class="benefit-card card">
              <h3>Instant QR E-Tickets</h3>
              <p>Every confirmed booking issues a verifiable PNR and scannable QR boarding pass plus transactional notifications.</p>
            </div>
            <div class="benefit-card card">
              <h3>Interactive Route Maps</h3>
              <p>Preview OpenStreetMap boarding points, intermediate stops, and distances before choosing your seat.</p>
            </div>
            <div class="benefit-card card">
              <h3>Multi-Language India First</h3>
              <p>Switch seamlessly across English, Hindi, Marathi, Gujarati, Tamil, Telugu, Kannada, and Bengali.</p>
            </div>
          </div>
        </div>
      </section>

      <!-- Verified Passenger Reviews -->
      <section class="section container">
        <div class="section-head">
          <div>
            <h2>{{ i18n.t('reviews.title') }}</h2>
            <p>Only confirmed/completed passengers can submit reviews linked to their booking ID.</p>
          </div>
        </div>
        @if (reviews().length === 0) {
          <div class="card empty-reviews">
            <p>{{ i18n.t('reviews.empty') }}</p>
            <a routerLink="/my-bookings" class="btn btn-secondary btn-sm">Rate a Completed Booking</a>
          </div>
        } @else {
          <div class="testi-grid">
            @for (r of reviews().slice(0, 6); track r.id) {
              <blockquote class="card testi-card">
                <div class="review-stars">{{ r.rating }} / 5 &#9733; &middot; {{ r.operatorName }}</div>
                <p>"{{ r.comment }}"</p>
                <footer>&mdash; {{ r.reviewerName }} (Verified Booking)</footer>
              </blockquote>
            }
          </div>
        }
      </section>

      <!-- Mobile & App Experience Banner -->
      <section class="section container">
        <div class="app-banner card">
          <div>
            <span class="badge badge-info" style="margin-block-end: 0.6rem;">BusBuddy Mobile &amp; Web Experience</span>
            <h2>{{ i18n.t('app.title') }}</h2>
            <p style="color: var(--bb-slate-700); max-inline-size: 56ch;">{{ i18n.t('app.sub') }}</p>
            <div class="app-actions">
              <a routerLink="/search" class="btn btn-primary btn-sm">Search Buses Now</a>
              <a routerLink="/dashboard" class="btn btn-secondary btn-sm">Open Customer Dashboard</a>
            </div>
          </div>
          <div class="app-highlights">
            <div><strong>8</strong><span>Indian Languages</span></div>
            <div><strong>110+</strong><span>Indian Cities</span></div>
            <div><strong>QR</strong><span>Instant Boarding</span></div>
          </div>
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
        radial-gradient(ellipse 110% 40% at 50% 106%, rgba(254, 226, 226, 0.45), transparent 65%),
        linear-gradient(180deg, #b8ddff 0%, #dbeeff 52%, #f1f7fe 100%);
      color: var(--bb-navy-900);
      padding-block: 3rem 3.5rem;
      border-block-end: 1px solid rgba(191, 219, 254, 0.7);
    }
    .sky-clouds { position: absolute; inset: 0; pointer-events: none; }
    .hero-stage { position: relative; z-index: 1; display: flex; flex-direction: column; align-items: center; gap: 1.5rem; text-align: center; }
    .hero-copy { max-inline-size: 800px; display: flex; flex-direction: column; align-items: center; }
    .tagline-bar { display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap; justify-content: center; margin-block-end: 0.85rem; }
    .hero-pill {
      display: inline-flex; align-items: center; padding: 0.38rem 0.95rem; border-radius: 999px;
      background: rgba(255, 255, 255, 0.88); border: 1px solid #fff; color: var(--bb-navy-900);
      font-size: 0.8rem; font-weight: 700; box-shadow: 0 4px 12px rgba(15, 41, 74, 0.06);
    }
    .pause-btn {
      font-size: 0.74rem; padding: 0.25rem 0.65rem; border-radius: 999px; border: 1px solid var(--bb-slate-300);
      background: rgba(255,255,255,0.85); color: var(--bb-slate-700); cursor: pointer; font-weight: 600;
    }
    .hero h1 { color: var(--bb-navy-950); font-size: clamp(2rem, 4.4vw, 3.2rem); line-height: 1.1; margin-block-end: 0.75rem; }
    .hero-sub { color: var(--bb-slate-700); font-size: 1.05rem; max-inline-size: 62ch; margin-block: 0 1rem; font-weight: 500; }
    .hero-trust { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.8rem 1.35rem; font-size: 0.85rem; color: var(--bb-navy-900); font-weight: 600; }
    .hero-card { inline-size: min(100%, 1140px); padding: 1.25rem 1.35rem; border-radius: 24px; text-align: start; }
    .search-dock-grid { display: grid; grid-template-columns: 1fr auto 1fr 0.85fr 0.85fr 0.55fr auto; gap: 0.65rem; align-items: end; }
    .dock-field { margin-block-end: 0; }
    .dock-field input, .dock-field select { border-radius: 12px; border-color: rgba(148, 163, 184, 0.65); background: rgba(255, 255, 255, 0.96); }
    .swap-btn {
      min-inline-size: 40px; min-block-size: 44px; border-radius: 999px; border: 1px solid var(--bb-slate-300);
      background: #fff; color: var(--bb-navy-900); font-size: 1.15rem; font-weight: 700; cursor: pointer;
    }
    .swap-btn:hover { background: var(--bb-blue-50); border-color: var(--bb-coral-600); color: var(--bb-coral-600); }
    .search-submit { min-block-size: 46px; padding-inline: 1.4rem; }
    .macos-dock { display: flex; align-items: center; gap: 0.5rem; padding: 0.5rem 0.75rem; border-radius: 999px; max-inline-size: 100%; overflow-x: auto; scroll-snap-type: x mandatory; }
    .dock-label { font-size: 0.74rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--bb-slate-500); padding-inline: 0.45rem; white-space: nowrap; }
    .dock-item {
      flex: 0 0 auto; scroll-snap-align: start; display: inline-flex; align-items: center; gap: 0.4rem;
      min-block-size: 36px; padding: 0.3rem 0.8rem 0.3rem 0.4rem; border-radius: 999px;
      border: 1px solid rgba(203, 213, 225, 0.75); background: rgba(255, 255, 255, 0.92);
      color: var(--bb-navy-900); font-size: 0.8rem; font-weight: 600; cursor: pointer; white-space: nowrap;
      transition: background-color 0.16s ease, box-shadow 0.16s ease, scale 150ms ease-out;
    }
    .dock-item:active { scale: 0.96; }
    .dock-icon { padding: 0.15rem 0.42rem; border-radius: 999px; background: #fee2e2; color: var(--bb-coral-700); font-size: 0.7rem; font-weight: 800; }
    @media (prefers-reduced-motion: no-preference) {
      .dock-item {
        transition: transform 260ms ease-out, background-color 0.16s ease, box-shadow 0.16s ease;
        transition-timing-function: linear(0, 0.45 15%, 1.08 35%, 0.97 55%, 1.01 75%, 1), ease, ease;
      }
      .dock-item:hover { transform: translateY(-2px); box-shadow: 0 6px 14px rgba(15, 41, 74, 0.1); }
    }
    .section { padding-block: 2.6rem; }
    .section-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 1rem; margin-block-end: 1.35rem; }
    .section-head h2 { font-size: 1.5rem; margin-block-end: 0.25rem; }
    .section-head p { margin: 0; color: var(--bb-slate-500); }
    .offers-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1rem; }
    .offer-card { padding: 1.25rem; border-inline-start: 4px solid var(--bb-coral-600); display: flex; flex-direction: column; gap: 0.5rem; }
    .offer-pct { display: inline-block; align-self: flex-start; padding: 0.2rem 0.6rem; border-radius: 999px; background: #fee2e2; color: var(--bb-coral-700); font-weight: 800; font-size: 0.78rem; }
    .offer-card h3 { font-size: 1.05rem; }
    .offer-card p { margin: 0; font-size: 0.875rem; color: var(--bb-slate-700); }
    .offer-foot { display: flex; justify-content: space-between; align-items: center; margin-block-start: auto; padding-block-start: 0.5rem; }
    .coupon-code { padding: 0.25rem 0.65rem; background: var(--bb-slate-100); border: 1px dashed var(--bb-navy-800); border-radius: 8px; font-weight: 700; color: var(--bb-navy-900); }
    .dest-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 1rem; }
    .dest-card { padding: 1.15rem; text-align: start; cursor: pointer; display: flex; flex-direction: column; gap: 0.35rem; }
    .dest-card:hover { border-color: var(--bb-coral-600); }
    .dest-tag { font-size: 0.72rem; font-weight: 700; color: var(--bb-coral-600); text-transform: uppercase; }
    .dest-card strong { font-size: 1.08rem; color: var(--bb-navy-900); }
    .dest-card small { color: var(--bb-slate-500); }
    .routes-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 1.25rem; }
    .route-card { padding: 1.35rem; display: flex; flex-direction: column; gap: 0.65rem; }
    .route-top { display: flex; justify-content: space-between; align-items: center; }
    .route-dist { font-size: 0.85rem; font-weight: 600; color: var(--bb-slate-500); }
    .fare-tag { font-size: 1.05rem; font-weight: 800; color: var(--bb-navy-900); }
    .route-meta { margin: 0; font-size: 0.875rem; color: var(--bb-slate-500); }
    .op-strip { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 0.9rem; }
    .op-pill-card { padding: 1rem 1.15rem; display: flex; flex-direction: column; gap: 0.3rem; }
    .op-top { display: flex; justify-content: space-between; align-items: center; }
    .op-name { font-weight: 600; font-size: 0.92rem; color: var(--bb-navy-900); }
    .op-pill-card small { color: var(--bb-slate-500); font-size: 0.78rem; }
    .benefits-band { background: #eef4fc; padding-block: 3.25rem; border-block: 1px solid var(--bb-slate-200); }
    .benefits-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1.25rem; }
    .benefit-card { padding: 1.35rem; }
    .benefit-card h3 { font-size: 1.05rem; margin-block-end: 0.45rem; }
    .benefit-card p { margin: 0; font-size: 0.9rem; color: var(--bb-slate-700); }
    .empty-reviews { padding: 1.75rem; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 0.75rem; color: var(--bb-slate-700); }
    .testi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1.25rem; }
    .testi-card { margin: 0; padding: 1.35rem; display: flex; flex-direction: column; gap: 0.65rem; }
    .review-stars { font-size: 0.85rem; font-weight: 700; color: var(--bb-coral-600); }
    .testi-card p { margin: 0; color: var(--bb-slate-700); font-style: italic; }
    .testi-card footer { font-size: 0.82rem; font-weight: 600; color: var(--bb-navy-900); }
    .app-banner { padding: 2rem; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1.5rem; background: linear-gradient(135deg, #ffffff, #f8fafc); }
    .app-actions { display: flex; gap: 0.75rem; flex-wrap: wrap; margin-block-start: 1rem; }
    .app-highlights { display: flex; gap: 1.5rem; flex-wrap: wrap; }
    .app-highlights > div { display: flex; flex-direction: column; align-items: center; padding: 0.85rem 1.25rem; border-radius: 14px; background: var(--bb-blue-50); border: 1px solid var(--bb-blue-100); }
    .app-highlights strong { font-size: 1.45rem; color: var(--bb-coral-600); }
    .app-highlights span { font-size: 0.78rem; color: var(--bb-slate-700); font-weight: 600; }
    @media (max-width: 1020px) {
      .search-dock-grid { grid-template-columns: 1fr 1fr; }
      .swap-btn { grid-column: 1 / -1; min-block-size: 36px; }
      .search-submit { grid-column: 1 / -1; }
    }
    @media (max-width: 560px) { .search-dock-grid { grid-template-columns: 1fr; } }
  `]
})
export class HomeComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly tripService = inject(TripService);
  private readonly platformService = inject(PlatformService);
  private readonly toast = inject(ToastService);
  readonly i18n = inject(I18nService);
  protected readonly Math = Math;

  readonly todayStr = new Date().toISOString().split('T')[0];
  readonly cities = signal<string[]>([]);
  readonly featuredRoutes = signal<Route[]>([]);
  readonly featuredTrips = signal<Trip[]>([]);
  readonly coupons = signal<CouponItem[]>([]);
  readonly operators = signal<TransitOperator[]>([]);
  readonly reviews = signal<ReviewItem[]>([]);
  readonly loading = signal(true);

  readonly taglineIndex = signal(0);
  readonly pausedRotation = signal(false);
  private rotationHandle: ReturnType<typeof setInterval> | null = null;

  readonly activeTagline = () => CAMPAIGN_TAGLINES[this.taglineIndex() % CAMPAIGN_TAGLINES.length];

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
    returnDate: [''],
    passengers: [1, [Validators.min(1), Validators.max(6)]]
  });

  ngOnInit(): void {
    this.rotationHandle = setInterval(() => {
      if (!this.pausedRotation()) {
        this.taglineIndex.update((i) => (i + 1) % CAMPAIGN_TAGLINES.length);
      }
    }, 5500);

    this.tripService.getCities().subscribe({ next: (res) => this.cities.set(res.data || []), error: () => {} });
    this.tripService.getFeaturedRoutes().subscribe({
      next: (res) => { this.featuredRoutes.set(res.data || []); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
    this.tripService.getFeaturedTrips().subscribe({ next: (res) => this.featuredTrips.set(res.data || []), error: () => {} });
    this.tripService.getOperators().subscribe({ next: (res) => this.operators.set(res.data || []), error: () => {} });
    this.platformService.getPublicCoupons().subscribe({ next: (res) => this.coupons.set(res.data || []), error: () => {} });
    this.platformService.getPublicReviews().subscribe({ next: (res) => this.reviews.set(res.data || []), error: () => {} });
  }

  ngOnDestroy(): void {
    if (this.rotationHandle) clearInterval(this.rotationHandle);
  }

  toggleRotation(): void {
    this.pausedRotation.set(!this.pausedRotation());
  }

  swapCities(): void {
    const src = this.searchForm.value.source || '';
    const dst = this.searchForm.value.destination || '';
    this.searchForm.patchValue({ source: dst, destination: src });
  }

  copyCode(code: string): void {
    navigator.clipboard?.writeText(code);
    this.toast.success(`Coupon code ${code} copied!`);
  }

  onSearch(): void {
    const v = this.searchForm.value;
    this.router.navigate(['/search'], {
      queryParams: {
        source: v.source || undefined,
        destination: v.destination || undefined,
        date: v.date || undefined,
        returnDate: v.returnDate || undefined,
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
