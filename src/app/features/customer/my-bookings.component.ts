import { Component, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NavbarComponent } from '../../layout/navbar/navbar.component';
import { FooterComponent } from '../../layout/footer/footer.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { BookingService } from '../../core/services/booking.service';
import { PlatformService } from '../../core/services/platform.service';
import { ToastService } from '../../core/services/toast.service';
import { Booking } from '../../core/models/api.model';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-my-bookings',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, NavbarComponent, FooterComponent, ConfirmDialogComponent, CurrencyPipe, DatePipe],
  template: `
    <app-navbar />
    <main id="content" class="container bookings-page">
      <div class="page-head">
        <div>
          <h1>My Bookings</h1>
          <p>Manage your upcoming journeys, view QR tickets, or cancel eligible bookings.</p>
        </div>
        <a routerLink="/search" class="btn btn-primary btn-sm">+ Book New Trip</a>
      </div>

      <div class="tabs-bar" role="tablist" aria-label="Booking categories">
        <button type="button" role="tab" [attr.aria-selected]="tab() === 'UPCOMING'" [class.active]="tab() === 'UPCOMING'" (click)="tab.set('UPCOMING')">
          Upcoming ({{ upcoming().length }})
        </button>
        <button type="button" role="tab" [attr.aria-selected]="tab() === 'COMPLETED'" [class.active]="tab() === 'COMPLETED'" (click)="tab.set('COMPLETED')">
          Completed ({{ completed().length }})
        </button>
        <button type="button" role="tab" [attr.aria-selected]="tab() === 'CANCELLED'" [class.active]="tab() === 'CANCELLED'" (click)="tab.set('CANCELLED')">
          Cancelled ({{ cancelled().length }})
        </button>
      </div>

      @if (loading()) {
        <div class="card pad">Loading your reservations...</div>
      } @else if (visibleBookings().length === 0) {
        <div class="card pad empty">
          <h3>No {{ tab().toLowerCase() }} bookings found</h3>
          <p>Search intercity buses to create a reservation.</p>
          <a routerLink="/search" class="btn btn-primary btn-sm">Search Buses</a>
        </div>
      } @else {
        <div class="list-stack">
          @for (b of visibleBookings(); track b.id) {
            <article class="card booking-card">
              <div class="bk-top">
                <div>
                  <span class="badge" [class]="b.bookingStatus === 'CANCELLED' ? 'badge-danger' : (b.bookingStatus === 'COMPLETED' ? 'badge-neutral' : 'badge-success')">
                    {{ b.bookingStatus }}
                  </span>
                  <strong class="pnr tabular">PNR: {{ b.pnr }}</strong>
                </div>
                <strong class="tabular amt">{{ b.totalAmount | currency:'INR':'symbol':'1.2-2' }}</strong>
              </div>

              <div class="bk-body">
                <div>
                  <h2>{{ b.sourceCity }} &rarr; {{ b.destinationCity }}</h2>
                  <p>{{ b.operatorName }} &middot; {{ b.busName }}</p>
                  <p class="tabular">Departs: {{ b.departureTime | date:'dd MMM yyyy, hh:mm a' }}</p>
                  <p>Seats: <strong>{{ seatList(b) }}</strong> &middot; Boarding: {{ b.boardingPoint }}</p>
                </div>
                <div class="bk-actions">
                  <a [routerLink]="['/booking-confirmation', b.id]" class="btn btn-secondary btn-sm">View / Print QR Ticket</a>
                  @if (b.bookingStatus === 'CONFIRMED' || b.bookingStatus === 'PENDING' || b.bookingStatus === 'PENDING_VERIFICATION') {
                    <button type="button" class="btn btn-danger btn-sm" (click)="promptCancel(b)">Cancel Booking</button>
                  }
                  @if (b.bookingStatus === 'CONFIRMED' || b.bookingStatus === 'COMPLETED') {
                    <button type="button" class="btn btn-secondary btn-sm" (click)="openReview(b)">Write Review</button>
                  }
                  @if (b.bookingStatus === 'CANCELLED') {
                    <button type="button" class="btn btn-secondary btn-sm" (click)="requestRefund(b)">Request Refund</button>
                  }
                </div>
              </div>
            </article>
          }
        </div>
      }

      @if (reviewBooking()) {
        <section class="card pad">
          <h2>Rate Journey &mdash; PNR {{ reviewBooking()!.pnr }}</h2>
          <div style="display:grid; gap:0.75rem; max-inline-size:520px; margin-block-start:0.75rem;">
            <div class="field"><label>Rating (1 to 5)</label><input type="number" [(ngModel)]="reviewRating" min="1" max="5"></div>
            <div class="field"><label>Your Review</label><textarea [(ngModel)]="reviewComment" rows="3" placeholder="Share your experience..."></textarea></div>
            <div style="display:flex; gap:0.5rem;">
              <button type="button" class="btn btn-primary btn-sm" (click)="submitReview()">Submit Verified Review</button>
              <button type="button" class="btn btn-secondary btn-sm" (click)="reviewBooking.set(null)">Cancel</button>
            </div>
          </div>
        </section>
      }

      <app-confirm-dialog
        #cancelDlg
        title="Cancel This Booking?"
        [message]="'Cancelling PNR ' + (pendingCancel()?.pnr || '') + ' will release the reserved seat(s) and initiate a demo refund.'"
        confirmText="Yes, Cancel Booking"
        cancelText="Keep Ticket"
        (confirmed)="executeCancel()"
      />
    </main>
    <app-footer />
  `,
  styles: [`
    .bookings-page { padding-block: 2rem; display: flex; flex-direction: column; gap: 1.25rem; }
    .page-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1rem; }
    .page-head p { margin: 0.25rem 0 0; color: var(--bb-slate-500); }
    .tabs-bar { display: flex; gap: 0.5rem; flex-wrap: wrap; }
    .tabs-bar button { min-block-size: 42px; padding: 0.5rem 1rem; border-radius: 999px; border: 1px solid var(--bb-slate-300); background: #fff; font-weight: 600; cursor: pointer; color: var(--bb-slate-700); }
    .tabs-bar button.active { background: var(--bb-navy-900); color: #fff; border-color: var(--bb-navy-900); }
    .pad { padding: 1.75rem; }
    .empty { text-align: center; }
    .list-stack { display: flex; flex-direction: column; gap: 1rem; }
    .booking-card { padding: 1.25rem; }
    .bk-top { display: flex; justify-content: space-between; align-items: center; padding-block-end: 0.75rem; border-block-end: 1px solid var(--bb-slate-100); margin-block-end: 0.75rem; }
    .pnr { margin-inline-start: 0.65rem; color: var(--bb-navy-900); }
    .amt { font-size: 1.15rem; color: var(--bb-navy-900); }
    .bk-body { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 1rem; align-items: center; }
    .bk-body h2 { font-size: 1.15rem; margin-block-end: 0.25rem; }
    .bk-body p { margin: 0.15rem 0; font-size: 0.875rem; color: var(--bb-slate-700); }
    .bk-actions { display: flex; gap: 0.6rem; flex-wrap: wrap; }
  `]
})
export class MyBookingsComponent implements OnInit {
  private readonly bookingService = inject(BookingService);
  private readonly platformService = inject(PlatformService);
  private readonly toast = inject(ToastService);

  @ViewChild('cancelDlg') cancelDlg!: ConfirmDialogComponent;

  readonly bookings = signal<Booking[]>([]);
  readonly loading = signal(true);
  readonly tab = signal<'UPCOMING' | 'COMPLETED' | 'CANCELLED'>('UPCOMING');
  readonly pendingCancel = signal<Booking | null>(null);
  readonly reviewBooking = signal<Booking | null>(null);
  reviewRating = 5;
  reviewComment = '';

  readonly upcoming = computed(() =>
    this.bookings().filter((b) => b.bookingStatus === 'CONFIRMED' || b.bookingStatus === 'PENDING' || b.bookingStatus === 'PENDING_VERIFICATION')
  );
  readonly completed = computed(() =>
    this.bookings().filter((b) => b.bookingStatus === 'COMPLETED')
  );
  readonly cancelled = computed(() =>
    this.bookings().filter((b) => b.bookingStatus === 'CANCELLED')
  );
  readonly visibleBookings = computed(() => {
    if (this.tab() === 'COMPLETED') return this.completed();
    if (this.tab() === 'CANCELLED') return this.cancelled();
    return this.upcoming();
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.bookingService.getMyBookings().subscribe({
      next: (res) => {
        this.bookings.set(res.data || []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  seatList(b: Booking): string {
    return b.passengers.map((p) => p.seatNumber).join(', ');
  }

  promptCancel(b: Booking): void {
    this.pendingCancel.set(b);
    this.cancelDlg.open();
  }

  executeCancel(): void {
    const b = this.pendingCancel();
    if (!b) return;
    this.bookingService.cancelBooking(b.id, 'Customer requested cancellation').subscribe({
      next: () => {
        this.toast.success(`Booking ${b.pnr} cancelled and seats released.`);
        this.load();
      },
      error: (err) => this.toast.error(err?.error?.message || 'Could not cancel booking.')
    });
  }

  openReview(b: Booking): void {
    this.reviewBooking.set(b);
    this.reviewRating = 5;
    this.reviewComment = '';
  }

  submitReview(): void {
    const b = this.reviewBooking();
    if (!b || this.reviewComment.trim().length < 5) {
      this.toast.error('Please enter at least 5 characters for your review.');
      return;
    }
    this.platformService.submitReview(b.id, Number(this.reviewRating), this.reviewComment.trim()).subscribe({
      next: () => {
        this.toast.success('Thank you! Your verified review is published.');
        this.reviewBooking.set(null);
      },
      error: (err) => this.toast.error(err?.error?.message || 'Review failed.')
    });
  }

  requestRefund(b: Booking): void {
    this.platformService.requestRefund(b.id, 'Customer requested refund after cancellation').subscribe({
      next: () => this.toast.success(`Refund requested for PNR ${b.pnr}. Track status in My Dashboard.`),
      error: (err) => this.toast.error(err?.error?.message || 'Refund request failed.')
    });
  }
}
