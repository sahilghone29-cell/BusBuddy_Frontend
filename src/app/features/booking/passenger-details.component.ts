import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { FormArray, FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NavbarComponent } from '../../layout/navbar/navbar.component';
import { FooterComponent } from '../../layout/footer/footer.component';
import { BookingService } from '../../core/services/booking.service';
import { AuthService } from '../../core/services/auth.service';
import { PlatformService } from '../../core/services/platform.service';
import { I18nService } from '../../core/services/i18n.service';
import { ToastService } from '../../core/services/toast.service';
import { PaymentConfig, SavedPassenger } from '../../core/models/api.model';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

@Component({
  selector: 'app-passenger-details',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink, NavbarComponent, FooterComponent, CurrencyPipe, DatePipe],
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
            <h1>{{ i18n.t('pay.title') }}</h1>
            <p class="sub">{{ draft()!.trip.route.sourceCity }} &rarr; {{ draft()!.trip.route.destinationCity }} &middot; {{ draft()!.trip.departureTime | date:'dd MMM, hh:mm a' }}</p>

            @if (errorMsg()) {
              <div class="error-banner" role="alert">{{ errorMsg() }}</div>
            }

            @if (savedPassengers().length > 0) {
              <div class="saved-strip">
                <span>Quick-fill from Saved Passengers:</span>
                <div class="saved-chips">
                  @for (sp of savedPassengers(); track sp.id) {
                    <button type="button" class="btn btn-secondary btn-sm" (click)="fillFromSaved(sp)">
                      + {{ sp.fullName }}
                    </button>
                  }
                </div>
              </div>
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

              <!-- Promo Coupon -->
              <div class="coupon-box">
                <label for="coupon-in">Promo Coupon Code (Optional)</label>
                <div class="coupon-row">
                  <input id="coupon-in" type="text" [(ngModel)]="couponInput" [ngModelOptions]="{standalone: true}" placeholder="e.g. SAFAR10">
                  <button type="button" class="btn btn-secondary btn-sm" (click)="applyCoupon()">Apply Coupon</button>
                </div>
                @if (couponMessage()) {
                  <small [style.color]="discountAmount() > 0 ? 'var(--bb-success)' : 'var(--bb-danger)'">{{ couponMessage() }}</small>
                }
              </div>

              <!-- Payment Options -->
              <div class="pay-box">
                <div class="pay-head">
                  <strong>Select Payment Gateway Method</strong>
                  <span class="badge badge-info">
                    {{ paymentConfig()?.razorpayConfigured ? 'Razorpay Live/Test Active' : 'Manual UPI / Counter Checkout' }}
                  </span>
                </div>

                <div class="field" style="margin-block: 0.65rem;">
                  <label for="pay-mode">Payment Method</label>
                  <select id="pay-mode" formControlName="paymentMode">
                    @if (paymentConfig()?.razorpayConfigured) {
                      <option value="RAZORPAY">Razorpay Hosted Checkout (UPI / Cards / NetBanking / Wallets)</option>
                    }
                    @if (paymentConfig()?.manualUpiEnabled !== false) {
                      <option value="MANUAL_UPI">Manual UPI QR Payment (Pending Operator Verification)</option>
                    }
                    <option value="CASH_COUNTER">Pay at Boarding / Staff Desk</option>
                    @if (paymentConfig()?.paymentMode === 'DEMO') {
                      <option value="DEMO_UPI">Evaluation Sandbox Payment</option>
                    }
                  </select>
                </div>

                @if (!paymentConfig()?.razorpayConfigured) {
                  <p class="gateway-note">
                    Automated Razorpay Checkout activates automatically when <code>RAZORPAY_KEY_ID</code> and <code>RAZORPAY_KEY_SECRET</code> are configured on the backend.
                  </p>
                }

                @if (form.value.paymentMode === 'MANUAL_UPI') {
                  <div class="manual-upi-panel">
                    <div class="qr-box">
                      <img src="/assets/upi-qr-sahil.jpg" alt="Personal UPI Payment QR" width="160" height="160">
                    </div>
                    <div class="upi-details">
                      <strong>Personal Manual UPI Verification Only</strong>
                      <p>Scan to pay <strong>{{ totalPayable() | currency:'INR':'symbol':'1.2-2' }}</strong> to <strong>{{ paymentConfig()?.manualUpiName || 'Sahil Ghone' }}</strong> (<code>{{ paymentConfig()?.manualUpiId || 'sahilghone29-1@oksbi' }}</code>).</p>
                      <p class="upi-warn">
                        Note: This static personal QR does NOT auto-confirm tickets. After paying, enter your 12-digit UTR / transaction ID below; your booking remains <strong>PENDING_VERIFICATION</strong> until staff/admin verifies receipt.
                      </p>
                      <div class="field" style="margin:0;">
                        <label for="utr-ref">UPI Transaction / UTR Reference</label>
                        <input id="utr-ref" type="text" [(ngModel)]="utrReference" [ngModelOptions]="{standalone: true}" placeholder="Enter 12-digit UTR number">
                      </div>
                    </div>
                  </div>
                }
              </div>

              <label class="consent-row">
                <input type="checkbox" formControlName="acceptedTerms">
                <span>
                  I accept the <a routerLink="/terms" target="_blank">Terms</a>, <a routerLink="/privacy-policy" target="_blank">Privacy Policy</a>, and <a routerLink="/cancellation-policy" target="_blank">Cancellation Policy</a>.
                </span>
              </label>

              <button type="submit" class="btn btn-primary confirm-btn" [disabled]="submitting()">
                {{ submitting() ? 'Processing Reservation...' : (i18n.t('pay.confirmBtn') + ' ' + (totalPayable() | currency:'INR':'symbol':'1.2-2')) }}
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
              @if (discountAmount() > 0) {
                <div style="color: var(--bb-success);">
                  <span>Coupon ({{ appliedCoupon() }})</span>
                  <span class="tabular">-{{ discountAmount() | currency:'INR':'symbol':'1.2-2' }}</span>
                </div>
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
    .sub { color: var(--bb-slate-500); margin-block: 0.35rem 1.15rem; }
    .saved-strip { display: flex; flex-wrap: wrap; align-items: center; gap: 0.65rem; padding: 0.75rem 1rem; border-radius: 12px; background: var(--bb-blue-50); margin-block-end: 1rem; font-size: 0.85rem; font-weight: 600; }
    .saved-chips { display: flex; flex-wrap: wrap; gap: 0.4rem; }
    .points-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-block-end: 1rem; }
    .pax-fieldset { border: 1px solid var(--bb-slate-200); border-radius: 12px; padding: 1rem; margin-block-end: 1rem; background: #fbfdff; }
    .pax-fieldset legend { font-weight: 700; color: var(--bb-navy-900); padding-inline: 0.4rem; font-size: 0.95rem; }
    .pax-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 0.75rem; }
    .coupon-box { padding: 0.9rem 1rem; border: 1px solid var(--bb-slate-200); border-radius: 12px; margin-block-end: 1rem; }
    .coupon-box label { display: block; font-size: 0.85rem; font-weight: 700; margin-block-end: 0.4rem; }
    .coupon-row { display: flex; gap: 0.5rem; }
    .coupon-row input { flex: 1; min-block-size: 40px; padding: 0.4rem 0.7rem; border: 1px solid var(--bb-slate-300); border-radius: 8px; }
    .pay-box { padding: 1rem; border: 1px solid var(--bb-slate-200); border-radius: 14px; background: #f8fafc; margin-block-end: 1rem; }
    .pay-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem; }
    .gateway-note { font-size: 0.8rem; color: var(--bb-slate-500); margin: 0.25rem 0 0; }
    .manual-upi-panel { display: grid; grid-template-columns: auto 1fr; gap: 1rem; align-items: center; margin-block-start: 0.75rem; padding: 0.85rem; background: #ffffff; border-radius: 12px; border: 1px solid var(--bb-slate-200); }
    .qr-box img { border-radius: 10px; border: 1px solid var(--bb-slate-200); object-fit: contain; }
    .upi-details p { margin: 0.35rem 0; font-size: 0.84rem; color: var(--bb-slate-700); }
    .upi-warn { color: var(--bb-warning) !important; font-weight: 600; }
    .consent-row { display: flex; align-items: flex-start; gap: 0.5rem; font-size: 0.85rem; color: var(--bb-slate-700); margin-block-end: 1rem; cursor: pointer; }
    .consent-row a { color: var(--bb-blue-600); text-decoration: underline; }
    .confirm-btn { inline-size: 100%; min-block-size: 48px; }
    .error-banner { padding: 0.75rem 1rem; border-radius: 8px; background: var(--bb-danger-bg); color: var(--bb-danger); font-weight: 600; margin-block-end: 1rem; }
    .fare-rows { display: flex; flex-direction: column; gap: 0.5rem; font-size: 0.925rem; }
    .fare-rows > div { display: flex; justify-content: space-between; }
    .fare-rows .total { padding-block-start: 0.6rem; border-block-start: 1px solid var(--bb-slate-200); font-weight: 800; font-size: 1.1rem; color: var(--bb-navy-900); }
    @media (max-width: 900px) {
      .checkout-grid, .points-grid, .manual-upi-panel { grid-template-columns: 1fr; }
    }
  `]
})
export class PassengerDetailsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly bookingService = inject(BookingService);
  private readonly auth = inject(AuthService);
  private readonly platformService = inject(PlatformService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  readonly i18n = inject(I18nService);

  readonly draft = this.bookingService.activeDraft;
  readonly submitting = signal(false);
  readonly errorMsg = signal('');
  readonly paymentConfig = signal<PaymentConfig | null>(null);
  readonly savedPassengers = signal<SavedPassenger[]>([]);
  readonly discountAmount = signal(0);
  readonly appliedCoupon = signal('');
  readonly couponMessage = signal('');

  couponInput = '';
  utrReference = '';

  readonly baseFare = computed(() => (this.draft()?.selectedSeats || []).reduce((s, x) => s + Number(x.fare), 0));
  readonly netBase = computed(() => Math.max(0, this.baseFare() - this.discountAmount()));
  readonly gstAmount = computed(() => Math.round(this.netBase() * 0.05 * 100) / 100);
  readonly totalPayable = computed(() => this.netBase() + this.gstAmount());

  readonly form = this.fb.group({
    boardingPoint: ['', Validators.required],
    droppingPoint: ['', Validators.required],
    paymentMode: ['MANUAL_UPI', Validators.required],
    acceptedTerms: [true, Validators.requiredTrue],
    passengers: this.fb.array([])
  });

  get passengersArray(): FormArray {
    return this.form.get('passengers') as FormArray;
  }

  ngOnInit(): void {
    const d = this.draft();
    if (!d) return;

    this.platformService.getPaymentConfig().subscribe({
      next: (res) => {
        const cfg = res.data;
        this.paymentConfig.set(cfg);
        if (cfg.razorpayConfigured) {
          this.form.patchValue({ paymentMode: 'RAZORPAY' });
        } else if (cfg.paymentMode === 'DEMO') {
          this.form.patchValue({ paymentMode: 'DEMO_UPI' });
        } else {
          this.form.patchValue({ paymentMode: 'MANUAL_UPI' });
        }
      },
      error: () => {}
    });

    if (this.auth.isLoggedIn()) {
      this.platformService.listSavedPassengers().subscribe({
        next: (res) => this.savedPassengers.set(res.data || []),
        error: () => {}
      });
    }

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

  fillFromSaved(sp: SavedPassenger): void {
    if (this.passengersArray.length > 0) {
      this.passengersArray.at(0).patchValue({
        fullName: sp.fullName,
        age: sp.age,
        gender: sp.gender,
        phone: sp.phone,
        email: sp.email
      });
      this.toast.success(`Filled passenger from ${sp.fullName}`);
    }
  }

  applyCoupon(): void {
    const code = this.couponInput.trim().toUpperCase();
    if (!code) return;
    this.platformService.validateCoupon(code, this.baseFare()).subscribe({
      next: (res) => {
        if (res.data.valid) {
          this.discountAmount.set(Number(res.data.discountAmount));
          this.appliedCoupon.set(res.data.code);
        } else {
          this.discountAmount.set(0);
          this.appliedCoupon.set('');
        }
        this.couponMessage.set(res.data.message);
      },
      error: () => this.couponMessage.set('Could not validate coupon.')
    });
  }

  confirmBooking(): void {
    const d = this.draft();
    if (!d) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMsg.set(this.i18n.t('auth.required'));
      return;
    }

    const payMode = this.form.value.paymentMode!;
    if (payMode === 'MANUAL_UPI' && this.utrReference.trim().length < 6) {
      this.errorMsg.set('Please complete payment via UPI QR and enter your UTR reference number (min 6 characters).');
      return;
    }

    this.submitting.set(true);
    this.errorMsg.set('');

    const paxValues = this.passengersArray.value as Array<{
      fullName: string; age: number; gender: string; phone: string; email: string;
    }>;

    const autoConfirm = payMode === 'DEMO_UPI' || payMode === 'DEMO_CARD' || payMode === 'DEMO_NETBANKING';

    this.bookingService.createBooking({
      tripId: d.trip.id,
      customerId: d.customerId,
      boardingPoint: this.form.value.boardingPoint!,
      droppingPoint: this.form.value.droppingPoint!,
      paymentMode: payMode,
      autoConfirmDemoPayment: autoConfirm,
      couponCode: this.appliedCoupon() || undefined,
      passengers: d.selectedSeats.map((seat, i) => ({
        seatId: seat.id,
        fullName: paxValues[i].fullName.trim(),
        age: Number(paxValues[i].age),
        gender: paxValues[i].gender,
        phone: paxValues[i].phone.trim(),
        email: paxValues[i].email.trim()
      }))
    }).subscribe({
      next: (res) => {
        const booking = res.data;
        if (payMode === 'MANUAL_UPI') {
          this.platformService.submitManualUpi(booking.id, this.utrReference.trim()).subscribe({
            next: () => this.finishBooking(booking.id, `Booking ${booking.pnr} saved (Pending UPI Verification)`),
            error: (err) => {
              this.submitting.set(false);
              this.errorMsg.set(err?.error?.message || 'Manual UPI submission failed.');
            }
          });
        } else if (payMode === 'RAZORPAY') {
          this.launchRazorpayCheckout(booking.id, booking.pnr);
        } else {
          this.finishBooking(booking.id, `Booking ${booking.pnr} recorded!`);
        }
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMsg.set(err?.error?.message || 'Booking could not be completed.');
      }
    });
  }

  private launchRazorpayCheckout(bookingId: string, pnr: string): void {
    this.platformService.createRazorpayOrder(bookingId).subscribe({
      next: async (res) => {
        const order = res.data;
        if (!order.configured) {
          this.submitting.set(false);
          this.errorMsg.set(order.message);
          return;
        }
        await this.ensureRazorpayScript();
        if (!window.Razorpay) {
          this.submitting.set(false);
          this.errorMsg.set('Unable to load Razorpay Checkout script.');
          return;
        }
        const rzp = new window.Razorpay({
          key: order.keyId,
          amount: order.amountPaise,
          currency: order.currency,
          name: 'BusBuddy',
          description: `Bus Ticket PNR ${pnr}`,
          order_id: order.orderId,
          handler: (response: Record<string, string>) => {
            this.platformService.verifyRazorpayPayment({
              bookingId,
              paymentMode: 'RAZORPAY',
              gatewayOrderId: response['razorpay_order_id'],
              gatewayPaymentId: response['razorpay_payment_id'],
              gatewaySignature: response['razorpay_signature']
            }).subscribe({
              next: () => this.finishBooking(bookingId, `Payment verified! PNR: ${pnr}`),
              error: (err) => {
                this.submitting.set(false);
                this.errorMsg.set(err?.error?.message || 'Signature verification failed.');
              }
            });
          }
        });
        rzp.open();
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMsg.set(err?.error?.message || 'Razorpay order creation failed.');
      }
    });
  }

  private ensureRazorpayScript(): Promise<void> {
    if (window.Razorpay) return Promise.resolve();
    return new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = 'https://checkout.razorpay.com/v1/checkout.js';
      s.onload = () => resolve();
      s.onerror = () => resolve();
      document.body.appendChild(s);
    });
  }

  private finishBooking(bookingId: string, toastMsg: string): void {
    this.submitting.set(false);
    this.bookingService.clearDraft();
    this.toast.success(toastMsg);
    this.router.navigate(['/booking-confirmation', bookingId]);
  }
}
