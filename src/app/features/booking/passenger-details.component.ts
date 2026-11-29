import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NavbarComponent } from '../../layout/navbar/navbar.component';
import { FooterComponent } from '../../layout/footer/footer.component';
import { BookingService } from '../../core/services/booking.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-passenger-details',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, NavbarComponent, FooterComponent, CurrencyPipe, DatePipe],
  template: `
    <app-navbar />
    <main id="content" class="container checkout-page">
      @if (!draft()) {
        <div class="card pad" style="text-align: center;">
          <h1>No Active Seat Selection</h1>
          <p>Please select a bus trip and seats before entering passenger details.</p>
          <a routerLink="/search" class="btn btn-primary">Search Buses</a>
        </div>
      } @else {
        <div class="checkout-grid">
          <section class="card pad">
            <h1>Passenger Details &amp; Demo Payment</h1>
            <p class="sub">{{ draft()!.trip.route.sourceCity }} &rarr; {{ draft()!.trip.route.destinationCity }} &middot; {{ draft()!.trip.departureTime | date:'dd MMM, hh:mm a' }}</p>

            @if (errorMsg()) {
              <div class="error-banner" role="alert">{{ errorMsg() }}</div>
            }

            <form [formGroup]="form" (ngSubmit)="confirmBooking()">
              <div class="points-grid">
                <div class="field">
                  <label for="boarding-pt">Boarding Point</label>
                  <select id="boarding-pt" formControlName="boardingPoint" required>
                    @for (bp of draft()!.trip.boardingPoints; track bp) {
                      <option [value]="bp">{{ bp }}</option>
                    }
                  </select>
                </div>
                <div class="field">
                  <label for="dropping-pt">Dropping Point</label>
                  <select id="dropping-pt" formControlName="droppingPoint" required>
                    @for (dp of draft()!.trip.droppingPoints; track dp) {
                      <option [value]="dp">{{ dp }}</option>
                    }
                  </select>
                </div>
              </div>

              <div formArrayName="passengers">
                @for (ctrl of passengersArray.controls; track $index) {
                  <fieldset class="pax-fieldset" [formGroupName]="$index">
                    <legend>Passenger {{ $index + 1 }} &mdash; Seat {{ draft()!.selectedSeats[$index].seatNumber }}</legend>
                    <div class="pax-grid">
                      <div class="field">
                        <label [for]="'p-name-' + $index">Full Name</label>
                        <input [id]="'p-name-' + $index" type="text" formControlName="fullName" required autocomplete="name">
                      </div>
                      <div class="field">
                        <label [for]="'p-age-' + $index">Age</label>
                        <input [id]="'p-age-' + $index" type="number" formControlName="age" min="1" max="120" required>
                      </div>
                      <div class="field">
                        <label [for]="'p-gender-' + $index">Gender</label>
                        <select [id]="'p-gender-' + $index" formControlName="gender" required>
                          <option value="MALE">Male</option>
                          <option value="FEMALE">Female</option>
                          <option value="OTHER">Other</option>
                        </select>
                      </div>
                      <div class="field">
                        <label [for]="'p-phone-' + $index">Phone</label>
                        <input [id]="'p-phone-' + $index" type="tel" formControlName="phone" required autocomplete="tel">
                      </div>
                      <div class="field">
                        <label [for]="'p-email-' + $index">Email</label>
                        <input [id]="'p-email-' + $index" type="email" formControlName="email" required autocomplete="email">
                      </div>
                    </div>
                  </fieldset>
                }
              </div>

              <!-- Payment Mode (Clearly Labelled Demo Mode) -->
              <div class="demo-pay-box">
                <div class="demo-pay-head">
                  <strong>Payment Method</strong>
                  <span class="badge badge-demo">DEMO PAYMENT MODE</span>
                </div>
                <p class="demo-pay-note">
                  For development &amp; academic evaluation, this processes a simulated payment record in PostgreSQL. No real bank charge occurs.
                </p>
                <div class="field" style="margin: 0;">
                  <label for="pay-mode">Select Demo Mode</label>
                  <select id="pay-mode" formControlName="paymentMode">
                    <option value="DEMO_UPI">Demo UPI (Instant Confirm)</option>
                    <option value="DEMO_CARD">Demo Debit / Credit Card</option>
                    <option value="DEMO_NETBANKING">Demo NetBanking</option>
                  </select>
                </div>
              </div>

              <button type="submit" class="btn btn-primary confirm-btn" [disabled]="submitting()">
                {{ submitting() ? 'Locking Seats & Confirming...' : ('Confirm & Pay ' + (totalPayable() | currency:'INR':'symbol':'1.2-2')) }}
              </button>
            </form>
          </section>

          <aside class="card pad">
            <h2>Fare Breakdown</h2>
            <p class="sub">{{ draft()!.trip.bus.operatorName }} &middot; {{ draft()!.trip.bus.busName }}</p>
            <div class="fare-rows">
              @for (s of draft()!.selectedSeats; track s.id) {
                <div><span>Seat {{ s.seatNumber }}</span><span class="tabular">{{ s.fare | currency:'INR':'symbol':'1.2-2' }}</span></div>
              }
              <div><span>GST (5%)</span><span class="tabular">{{ gstAmount() | currency:'INR':'symbol':'1.2-2' }}</span></div>
              <div class="total"><span>Total Amount</span><span class="tabular">{{ totalPayable() | currency:'INR':'symbol':'1.2-2' }}</span></div>
            </div>
          </aside>
        </div>
      }
    </main>
    <app-footer />
  `,
  styles: [`
    .checkout-page { padding-block: 2rem; }
    .pad { padding: 1.5rem; }
    .checkout-grid { display: grid; grid-template-columns: 1.45fr 0.75fr; gap: 1.25rem; align-items: start; }
    .sub { color: var(--bb-slate-500); margin-block: 0.35rem 1.25rem; }
    .points-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-block-end: 1rem; }
    .pax-fieldset { border: 1px solid var(--bb-slate-200); border-radius: 12px; padding: 1rem; margin-block-end: 1rem; background: #fbfdff; }
    .pax-fieldset legend { font-weight: 700; color: var(--bb-navy-900); padding-inline: 0.4rem; font-size: 0.95rem; }
    .pax-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 0.75rem; }
    .demo-pay-box { padding: 1rem; border: 1px dashed #818cf8; border-radius: 12px; background: #eef2ff; margin-block-end: 1.25rem; }
    .demo-pay-head { display: flex; justify-content: space-between; align-items: center; margin-block-end: 0.35rem; }
    .demo-pay-note { font-size: 0.82rem; color: #312e81; margin: 0 0 0.75rem; }
    .confirm-btn { inline-size: 100%; min-block-size: 48px; }
    .error-banner { padding: 0.75rem 1rem; border-radius: 8px; background: var(--bb-danger-bg); color: var(--bb-danger); font-weight: 600; margin-block-end: 1rem; }
    .fare-rows { display: flex; flex-direction: column; gap: 0.5rem; font-size: 0.925rem; }
    .fare-rows > div { display: flex; justify-content: space-between; }
    .fare-rows .total { padding-block-start: 0.6rem; border-block-start: 1px solid var(--bb-slate-200); font-weight: 800; font-size: 1.1rem; color: var(--bb-navy-900); }
    @media (max-width: 900px) {
      .checkout-grid, .points-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class PassengerDetailsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly bookingService = inject(BookingService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly draft = this.bookingService.activeDraft;
  readonly submitting = signal(false);
  readonly errorMsg = signal('');

  readonly baseFare = computed(() => (this.draft()?.selectedSeats || []).reduce((s, x) => s + Number(x.fare), 0));
  readonly gstAmount = computed(() => Math.round(this.baseFare() * 0.05 * 100) / 100);
  readonly totalPayable = computed(() => this.baseFare() + this.gstAmount());

  readonly form = this.fb.group({
    boardingPoint: ['', Validators.required],
    droppingPoint: ['', Validators.required],
    paymentMode: ['DEMO_UPI', Validators.required],
    passengers: this.fb.array([])
  });

  get passengersArray(): FormArray {
    return this.form.get('passengers') as FormArray;
  }

  ngOnInit(): void {
    const d = this.draft();
    if (!d) return;

    this.form.patchValue({
      boardingPoint: d.trip.boardingPoints[0] || 'Central Terminal',
      droppingPoint: d.trip.droppingPoints[0] || 'Main Bus Hub'
    });

    const user = this.auth.currentUser();
    d.selectedSeats.forEach((_seat, idx) => {
      this.passengersArray.push(this.fb.group({
        fullName: [idx === 0 && user ? user.fullName : '', [Validators.required, Validators.minLength(2)]],
        age: [24, [Validators.required, Validators.min(1), Validators.max(120)]],
        gender: ['MALE', Validators.required],
        phone: [idx === 0 && user ? user.phone : '', [Validators.required, Validators.pattern(/^[0-9+\-\s]{10,15}$/)]],
        email: [idx === 0 && user ? user.email : '', [Validators.required, Validators.email]]
      }));
    });
  }

  confirmBooking(): void {
    const d = this.draft();
    if (!d) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMsg.set('Please complete valid passenger details for every selected seat.');
      return;
    }

    this.submitting.set(true);
    this.errorMsg.set('');

    const paxValues = this.passengersArray.value as Array<{
      fullName: string;
      age: number;
      gender: string;
      phone: string;
      email: string;
    }>;

    this.bookingService.createBooking({
      tripId: d.trip.id,
      customerId: d.customerId,
      boardingPoint: this.form.value.boardingPoint!,
      droppingPoint: this.form.value.droppingPoint!,
      paymentMode: this.form.value.paymentMode!,
      autoConfirmDemoPayment: true,
      passengers: d.selectedSeats.map((seat, i) => ({
        seatId: seat.id,
        fullName: paxValues[i].fullName,
        age: Number(paxValues[i].age),
        gender: paxValues[i].gender,
        phone: paxValues[i].phone,
        email: paxValues[i].email
      }))
    }).subscribe({
      next: (res) => {
        this.submitting.set(false);
        this.bookingService.clearDraft();
        this.toast.success(`Booking confirmed! PNR: ${res.data.pnr}`);
        this.router.navigate(['/booking-confirmation', res.data.id]);
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMsg.set(err?.error?.message || 'Booking could not be completed.');
      }
    });
  }
}
