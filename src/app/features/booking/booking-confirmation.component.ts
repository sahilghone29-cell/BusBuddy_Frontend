import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import * as QRCode from 'qrcode';
import { NavbarComponent } from '../../layout/navbar/navbar.component';
import { FooterComponent } from '../../layout/footer/footer.component';
import { BookingService } from '../../core/services/booking.service';
import { Booking } from '../../core/models/api.model';

@Component({
  selector: 'app-booking-confirmation',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent, FooterComponent, CurrencyPipe, DatePipe],
  template: `
    <app-navbar />
    <main id="content" class="container ticket-page">
      @if (loading()) {
        <div class="card pad">Loading your ticket...</div>
      } @else if (booking()) {
        <div class="ticket-actions no-print">
          <a routerLink="/my-bookings" class="btn btn-secondary btn-sm">&larr; My Bookings</a>
          <button type="button" class="btn btn-primary btn-sm" (click)="printTicket()">Print / Save Ticket PDF</button>
        </div>

        <article class="card ticket-card">
          <header class="ticket-head">
            <div>
              <span class="badge" [class]="booking()!.bookingStatus === 'CANCELLED' ? 'badge-danger' : 'badge-success'">
                {{ booking()!.bookingStatus }}
              </span>
              <h1>BusBuddy E-Ticket</h1>
              <p class="pnr-line">PNR: <strong class="tabular">{{ booking()!.pnr }}</strong></p>
            </div>
            @if (qrDataUrl()) {
              <div class="qr-wrap">
                <img [src]="qrDataUrl()" alt="QR Code for PNR {{ booking()!.pnr }}" width="120" height="120">
                <small>Scan at Boarding</small>
              </div>
            }
          </header>

          <section class="ticket-route">
            <div>
              <small>FROM</small>
              <strong>{{ booking()!.sourceCity }}</strong>
              <span>{{ booking()!.boardingPoint }}</span>
              <span class="tabular">{{ booking()!.departureTime | date:'dd MMM yyyy, hh:mm a' }}</span>
            </div>
            <div class="arrow">&rarr;</div>
            <div>
              <small>TO</small>
              <strong>{{ booking()!.destinationCity }}</strong>
              <span>{{ booking()!.droppingPoint }}</span>
              <span class="tabular">{{ booking()!.arrivalTime | date:'dd MMM yyyy, hh:mm a' }}</span>
            </div>
          </section>

          <section class="bus-strip">
            <div><strong>Operator:</strong> {{ booking()!.operatorName }}</div>
            <div><strong>Bus:</strong> {{ booking()!.busName }} ({{ booking()!.busType }})</div>
            <div><strong>Trip Code:</strong> {{ booking()!.tripCode }}</div>
          </section>

          <div class="table-wrapper" tabindex="0" role="region" aria-label="Ticket passenger list">
            <table class="bb-table">
              <caption>Passengers &amp; Seat Assignments</caption>
              <thead>
                <tr>
                  <th scope="col">Seat</th>
                  <th scope="col">Passenger Name</th>
                  <th scope="col">Age / Gender</th>
                  <th scope="col">Contact</th>
                  <th scope="col">Fare</th>
                </tr>
              </thead>
              <tbody>
                @for (p of booking()!.passengers; track p.id) {
                  <tr>
                    <td><strong>{{ p.seatNumber }}</strong></td>
                    <td>{{ p.fullName }}</td>
                    <td>{{ p.age }} / {{ p.gender }}</td>
                    <td>{{ p.phone }}</td>
                    <td class="tabular">{{ p.seatFare | currency:'INR':'symbol':'1.2-2' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <footer class="ticket-foot">
            <div>
              <strong>Payment Reference:</strong> {{ booking()!.payment?.transactionRef || 'N/A' }}
              ({{ booking()!.payment?.paymentMode }} &middot; {{ booking()!.payment?.paymentStatus }})
              @if (booking()!.payment?.paymentStatus === 'PENDING_VERIFICATION') {
                <span class="badge badge-warning" style="margin-inline-start: 0.4rem;">PENDING OPERATOR VERIFICATION</span>
              } @else if (booking()!.payment?.demo) {
                <span class="badge badge-neutral" style="margin-inline-start: 0.4rem;">EVALUATION SANDBOX</span>
              }
            </div>
            <div class="fare-total">
              <span>Base: {{ booking()!.baseFare | currency:'INR':'symbol':'1.2-2' }}</span>
              <span>GST: {{ booking()!.taxAmount | currency:'INR':'symbol':'1.2-2' }}</span>
              <strong>Total Paid: {{ booking()!.totalAmount | currency:'INR':'symbol':'1.2-2' }}</strong>
            </div>
          </footer>
        </article>
      }
    </main>
    <app-footer />
  `,
  styles: [`
    .ticket-page { padding-block: 2rem; max-inline-size: 920px; }
    .pad { padding: 1.5rem; }
    .ticket-actions { display: flex; justify-content: space-between; margin-block-end: 1rem; }
    .ticket-card { overflow: hidden; }
    .ticket-head { display: flex; justify-content: space-between; align-items: center; gap: 1rem; padding: 1.5rem; background: linear-gradient(135deg, #091a32, #173a67); color: #ffffff; }
    .ticket-head h1 { color: #ffffff; font-size: 1.5rem; margin-block: 0.45rem 0.15rem; }
    .pnr-line { margin: 0; font-size: 1.05rem; color: #bae6fd; }
    .qr-wrap { background: #ffffff; padding: 0.45rem; border-radius: 10px; text-align: center; color: var(--bb-navy-900); display: flex; flex-direction: column; align-items: center; }
    .qr-wrap small { font-size: 0.7rem; font-weight: 700; }
    .ticket-route { display: grid; grid-template-columns: 1fr auto 1fr; gap: 1rem; align-items: center; padding: 1.5rem; border-block-end: 1px solid var(--bb-slate-200); }
    .ticket-route > div { display: flex; flex-direction: column; gap: 0.15rem; }
    .ticket-route small { font-size: 0.72rem; font-weight: 700; color: var(--bb-slate-500); }
    .ticket-route strong { font-size: 1.35rem; color: var(--bb-navy-900); }
    .ticket-route .arrow { font-size: 1.5rem; font-weight: 800; color: var(--bb-blue-600); text-align: center; }
    .bus-strip { display: flex; flex-wrap: wrap; gap: 1.5rem; padding: 1rem 1.5rem; background: var(--bb-slate-100); font-size: 0.9rem; }
    .ticket-foot { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1rem; padding: 1.25rem 1.5rem; background: var(--bb-blue-50); }
    .fare-total { display: flex; flex-wrap: wrap; gap: 1rem; align-items: center; font-size: 0.9rem; }
    .fare-total strong { font-size: 1.1rem; color: var(--bb-navy-900); }
    @media (max-width: 640px) {
      .ticket-route { grid-template-columns: 1fr; }
      .ticket-head { flex-direction: column; align-items: flex-start; }
    }
  `]
})
export class BookingConfirmationComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly bookingService = inject(BookingService);

  readonly booking = signal<Booking | null>(null);
  readonly qrDataUrl = signal<string>('');
  readonly loading = signal(true);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.bookingService.getBooking(id).subscribe({
      next: async (res) => {
        this.booking.set(res.data);
        this.loading.set(false);
        const payload = JSON.stringify({
          pnr: res.data.pnr,
          route: `${res.data.sourceCity}->${res.data.destinationCity}`,
          trip: res.data.tripCode,
          seats: res.data.passengers.map((p) => p.seatNumber).join(','),
          status: res.data.bookingStatus
        });
        this.qrDataUrl.set(await QRCode.toDataURL(payload, { width: 160, margin: 1 }));
      },
      error: () => this.loading.set(false)
    });
  }

  printTicket(): void {
    window.print();
  }
}
