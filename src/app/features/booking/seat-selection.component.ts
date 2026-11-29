import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NavbarComponent } from '../../layout/navbar/navbar.component';
import { FooterComponent } from '../../layout/footer/footer.component';
import { RouteMapComponent } from '../../shared/components/route-map.component';
import { TripService } from '../../core/services/trip.service';
import { BookingService } from '../../core/services/booking.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { Seat, Trip } from '../../core/models/api.model';

@Component({
  selector: 'app-seat-selection',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, NavbarComponent, FooterComponent, RouteMapComponent, CurrencyPipe, DatePipe],
  template: `
    <app-navbar />
    <main id="content" class="container seat-page">
      <div class="crumb-row">
        <a routerLink="/search" class="btn btn-secondary btn-sm">&larr; Back to Search</a>
        <button type="button" class="btn btn-secondary btn-sm" (click)="refreshSeats()">Refresh Live Availability</button>
      </div>

      @if (loading()) {
        <div class="card pad">Loading interactive bus seat layout...</div>
      } @else if (trip()) {
        <div class="seat-layout-grid">
          <!-- Left: Deck & Seats -->
          <section class="card pad">
            <div class="trip-banner">
              <div>
                <span class="badge badge-info">{{ trip()!.tripCode }}</span>
                <h1>{{ trip()!.route.sourceCity }} &rarr; {{ trip()!.route.destinationCity }}</h1>
                <p>{{ trip()!.bus.operatorName }} &middot; {{ trip()!.bus.busName }} ({{ trip()!.bus.busType }})</p>
                <p class="tabular">Departure: {{ trip()!.departureTime | date:'dd MMM yyyy, hh:mm a' }}</p>
              </div>
              <div class="pax-limit">
                <label for="seat-limit">Max Seats (Passengers):</label>
                <select id="seat-limit" [(ngModel)]="maxSeats" (change)="trimSelection()">
                  @for (n of [1,2,3,4,5,6]; track n) {
                    <option [value]="n">{{ n }}</option>
                  }
                </select>
              </div>
            </div>

            <!-- Legend -->
            <div class="legend">
              <span><i class="swatch avail"></i> Available</span>
              <span><i class="swatch selected"></i> Selected</span>
              <span><i class="swatch booked"></i> Booked</span>
              <span><i class="swatch window"></i> Window Seat</span>
            </div>

            <!-- Lower Deck -->
            <div class="deck-box">
              <div class="deck-title">
                <strong>Lower Deck</strong>
                <small>Driver Front &rarr;</small>
              </div>
              <div class="seats-grid" [style.gridTemplateColumns]="'repeat(' + lowerCols() + ', minmax(68px, 1fr))'">
                @for (seat of lowerSeats(); track seat.id) {
                  <button
                    type="button"
                    class="seat-btn"
                    [class.booked]="seat.status !== 'AVAILABLE'"
                    [class.selected]="isSelected(seat.id)"
                    [class.sleeper]="seat.seatType.includes('SLEEPER')"
                    [class.window]="seat.windowSeat"
                    [disabled]="seat.status !== 'AVAILABLE'"
                    (click)="toggleSeat(seat)"
                    [attr.aria-pressed]="isSelected(seat.id)"
                    [attr.aria-label]="'Seat ' + seat.seatNumber + ', ' + seat.seatType + ', rupees ' + seat.fare + ', ' + seat.status"
                  >
                    <strong>{{ seat.seatNumber }}</strong>
                    <small class="tabular">&#8377;{{ seat.fare }}</small>
                  </button>
                }
              </div>
            </div>

            <!-- Upper Deck (if present) -->
            @if (upperSeats().length > 0) {
              <div class="deck-box">
                <div class="deck-title">
                  <strong>Upper Deck</strong>
                  <small>Sleeper Berths</small>
                </div>
                <div class="seats-grid" [style.gridTemplateColumns]="'repeat(' + upperCols() + ', minmax(68px, 1fr))'">
                  @for (seat of upperSeats(); track seat.id) {
                    <button
                      type="button"
                      class="seat-btn sleeper"
                      [class.booked]="seat.status !== 'AVAILABLE'"
                      [class.selected]="isSelected(seat.id)"
                      [class.window]="seat.windowSeat"
                      [disabled]="seat.status !== 'AVAILABLE'"
                      (click)="toggleSeat(seat)"
                      [attr.aria-pressed]="isSelected(seat.id)"
                    >
                      <strong>{{ seat.seatNumber }}</strong>
                      <small class="tabular">&#8377;{{ seat.fare }}</small>
                    </button>
                  }
                </div>
              </div>
            }

            <!-- Interactive Corridor Map -->
            <div style="margin-block-start: 1.5rem;">
              <app-route-map [route]="trip()!.route" [heightPx]="270" />
            </div>
          </section>

          <!-- Right: Summary Sidebar -->
          <aside class="card pad summary-card">
            <h2>Booking Summary</h2>
            <p class="sub">Select up to <strong>{{ maxSeats }}</strong> seat(s) to proceed.</p>

            @if (selectedSeats().length === 0) {
              <div class="empty-pick">No seats selected yet. Click an available seat on the bus layout.</div>
            } @else {
              <ul class="picked-list">
                @for (s of selectedSeats(); track s.id) {
                  <li>
                    <span>Seat <strong>{{ s.seatNumber }}</strong> ({{ s.deck }})</span>
                    <span class="tabular">{{ s.fare | currency:'INR':'symbol':'1.0-0' }}</span>
                  </li>
                }
              </ul>
              <div class="fare-rows">
                <div><span>Base Fare</span><span class="tabular">{{ baseFare() | currency:'INR':'symbol':'1.2-2' }}</span></div>
                <div><span>GST (5%)</span><span class="tabular">{{ gstAmount() | currency:'INR':'symbol':'1.2-2' }}</span></div>
                <div class="total"><span>Total Payable</span><span class="tabular">{{ totalPayable() | currency:'INR':'symbol':'1.2-2' }}</span></div>
              </div>
            }

            <button
              type="button"
              class="btn btn-primary proceed-btn"
              [disabled]="selectedSeats().length === 0"
              (click)="proceed()"
            >
              Continue to Passenger Details
            </button>

            <p class="lock-note">
              Transaction-safe booking: Seats are verified and locked atomically on PostgreSQL during confirmation.
            </p>
          </aside>
        </div>
      }
    </main>
    <app-footer />
  `,
  styles: [`
    .seat-page { padding-block: 1.75rem; display: flex; flex-direction: column; gap: 1.25rem; }
    .crumb-row { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.75rem; }
    .pad { padding: 1.5rem; }
    .seat-layout-grid { display: grid; grid-template-columns: 1.45fr 0.85fr; gap: 1.25rem; align-items: start; }
    .trip-banner { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 1rem; padding-block-end: 1rem; border-block-end: 1px solid var(--bb-slate-200); margin-block-end: 1rem; }
    .trip-banner h1 { font-size: 1.4rem; margin-block: 0.35rem 0.2rem; }
    .trip-banner p { margin: 0; font-size: 0.875rem; color: var(--bb-slate-500); }
    .pax-limit { display: flex; flex-direction: column; gap: 0.35rem; font-size: 0.85rem; font-weight: 600; }
    .pax-limit select { min-block-size: 40px; padding: 0.35rem 0.7rem; border-radius: 8px; border: 1px solid var(--bb-slate-300); font: inherit; }
    .legend { display: flex; flex-wrap: wrap; gap: 1rem; font-size: 0.82rem; font-weight: 600; color: var(--bb-slate-700); margin-block-end: 1.25rem; }
    .legend span { display: inline-flex; align-items: center; gap: 0.4rem; }
    .swatch { inline-size: 18px; block-size: 18px; border-radius: 5px; display: inline-block; border: 2px solid var(--bb-slate-300); }
    .swatch.avail { background: #ffffff; border-color: #1d6fe8; }
    .swatch.selected { background: #1d6fe8; border-color: #0f294a; }
    .swatch.booked { background: #e2e8f0; border-color: #94a3b8; }
    .swatch.window { background: #f0fdf4; border-color: #15803d; }
    .deck-box { border: 1px solid var(--bb-slate-200); border-radius: 12px; padding: 1rem; margin-block-end: 1rem; background: #fbfdff; }
    .deck-title { display: flex; justify-content: space-between; margin-block-end: 0.85rem; font-size: 0.9rem; color: var(--bb-navy-900); }
    .seats-grid { display: grid; gap: 0.65rem; }
    .seat-btn {
      min-block-size: 54px;
      border-radius: 8px;
      border: 2px solid #93c5fd;
      background: #ffffff;
      color: var(--bb-navy-900);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: transform 0.12s ease, background-color 0.15s ease, border-color 0.15s ease;
    }
    .seat-btn.sleeper { min-block-size: 64px; }
    .seat-btn.window { border-style: dashed; border-color: #16a34a; }
    .seat-btn:hover:not(:disabled) { transform: translateY(-2px); border-color: var(--bb-blue-600); background: var(--bb-blue-50); }
    .seat-btn.selected { background: linear-gradient(135deg, #0f294a, #1d6fe8); color: #ffffff; border-color: #091a32; border-style: solid; }
    .seat-btn.booked { background: #e2e8f0; color: #64748b; border-color: #cbd5e1; cursor: not-allowed; }
    .summary-card { position: sticky; inset-block-start: 88px; }
    .summary-card h2 { font-size: 1.2rem; }
    .sub { color: var(--bb-slate-500); font-size: 0.875rem; margin-block: 0.35rem 1rem; }
    .empty-pick { padding: 1rem; border-radius: 8px; background: var(--bb-slate-100); font-size: 0.875rem; color: var(--bb-slate-700); margin-block-end: 1rem; }
    .picked-list { list-style: none; padding: 0; margin: 0 0 1rem; display: flex; flex-direction: column; gap: 0.5rem; }
    .picked-list li { display: flex; justify-content: space-between; font-size: 0.9rem; padding-block-end: 0.45rem; border-block-end: 1px dashed var(--bb-slate-200); }
    .fare-rows { display: flex; flex-direction: column; gap: 0.45rem; margin-block-end: 1.25rem; font-size: 0.9rem; }
    .fare-rows > div { display: flex; justify-content: space-between; }
    .fare-rows .total { padding-block-start: 0.5rem; border-block-start: 1px solid var(--bb-slate-200); font-weight: 800; font-size: 1.05rem; color: var(--bb-navy-900); }
    .proceed-btn { inline-size: 100%; }
    .lock-note { font-size: 0.78rem; color: var(--bb-slate-500); margin-block: 0.85rem 0 0; }
    @media (max-width: 900px) {
      .seat-layout-grid { grid-template-columns: 1fr; }
      .summary-card { position: static; }
    }
  `]
})
export class SeatSelectionComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly tripService = inject(TripService);
  private readonly bookingService = inject(BookingService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  readonly trip = signal<Trip | null>(null);
  readonly seats = signal<Seat[]>([]);
  readonly selectedSeats = signal<Seat[]>([]);
  readonly loading = signal(true);

  maxSeats = 1;

  readonly lowerSeats = computed(() => this.seats().filter((s) => s.deck === 'LOWER'));
  readonly upperSeats = computed(() => this.seats().filter((s) => s.deck === 'UPPER'));
  readonly lowerCols = computed(() => Math.max(3, ...this.lowerSeats().map((s) => s.colNo)));
  readonly upperCols = computed(() => Math.max(3, ...this.upperSeats().map((s) => s.colNo)));

  readonly baseFare = computed(() => this.selectedSeats().reduce((sum, s) => sum + Number(s.fare), 0));
  readonly gstAmount = computed(() => Math.round(this.baseFare() * 0.05 * 100) / 100);
  readonly totalPayable = computed(() => this.baseFare() + this.gstAmount());

  ngOnInit(): void {
    const tripId = this.route.snapshot.paramMap.get('id')!;
    const pax = Number(this.route.snapshot.queryParamMap.get('pax') || 1);
    this.maxSeats = Math.min(6, Math.max(1, pax));
    this.loadTripAndSeats(tripId);
  }

  refreshSeats(): void {
    const tripId = this.route.snapshot.paramMap.get('id')!;
    this.loadTripAndSeats(tripId);
    this.toast.info('Refreshed live seat availability.');
  }

  private loadTripAndSeats(tripId: string): void {
    this.loading.set(true);
    this.tripService.getTrip(tripId).subscribe({
      next: (res) => {
        this.trip.set(res.data);
        this.tripService.getTripSeats(tripId).subscribe({
          next: (sRes) => {
            this.seats.set(sRes.data || []);
            // Remove any previously selected seat if it became booked
            const stillAvailableIds = new Set((sRes.data || []).filter((s) => s.status === 'AVAILABLE').map((s) => s.id));
            this.selectedSeats.update((list) => list.filter((s) => stillAvailableIds.has(s.id)));
            this.loading.set(false);
          },
          error: () => this.loading.set(false)
        });
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('Trip not found.');
      }
    });
  }

  isSelected(id: string): boolean {
    return this.selectedSeats().some((s) => s.id === id);
  }

  toggleSeat(seat: Seat): void {
    if (seat.status !== 'AVAILABLE') return;
    if (this.isSelected(seat.id)) {
      this.selectedSeats.update((list) => list.filter((s) => s.id !== seat.id));
      return;
    }
    if (this.selectedSeats().length >= this.maxSeats) {
      this.toast.info(`Maximum ${this.maxSeats} seat(s) allowed. Increase Max Seats if needed.`);
      return;
    }
    this.selectedSeats.update((list) => [...list, seat]);
  }

  trimSelection(): void {
    if (this.selectedSeats().length > this.maxSeats) {
      this.selectedSeats.update((list) => list.slice(0, this.maxSeats));
    }
  }

  proceed(): void {
    const t = this.trip();
    if (!t || this.selectedSeats().length === 0) return;

    this.bookingService.setDraft({
      trip: t,
      selectedSeats: this.selectedSeats(),
      passengerCount: this.selectedSeats().length
    });

    if (!this.auth.isLoggedIn()) {
      this.toast.info('Please sign in to complete your booking.');
      this.router.navigate(['/login'], { queryParams: { returnUrl: '/passenger-details' } });
      return;
    }

    this.router.navigate(['/passenger-details']);
  }
}
