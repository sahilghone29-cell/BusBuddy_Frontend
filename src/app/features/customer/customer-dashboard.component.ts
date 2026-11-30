import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NavbarComponent } from '../../layout/navbar/navbar.component';
import { FooterComponent } from '../../layout/footer/footer.component';
import { PlatformService } from '../../core/services/platform.service';
import { I18nService } from '../../core/services/i18n.service';
import { ToastService } from '../../core/services/toast.service';
import { Payment, RefundItem, SavedPassenger, UserSummary } from '../../core/models/api.model';

@Component({
  selector: 'app-customer-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink, NavbarComponent, FooterComponent, CurrencyPipe, DatePipe],
  template: `
    <app-navbar />
    <main id="content" class="container dash-wrap">
      <div class="dash-head">
        <div>
          <h1>{{ i18n.t('dash.title') }}</h1>
          <p>Manage your verified profile, saved co-passengers, payment receipts, refunds, and notifications.</p>
        </div>
        <a routerLink="/my-bookings" class="btn btn-primary btn-sm">My Bookings &amp; Tickets</a>
      </div>

      <div class="tabs-bar" role="tablist">
        <button type="button" [class.active]="tab() === 'PROFILE'" (click)="tab.set('PROFILE')">{{ i18n.t('dash.profile') }}</button>
        <button type="button" [class.active]="tab() === 'PASSENGERS'" (click)="tab.set('PASSENGERS')">{{ i18n.t('dash.passengers') }} ({{ passengers().length }})</button>
        <button type="button" [class.active]="tab() === 'PAYMENTS'" (click)="tab.set('PAYMENTS')">{{ i18n.t('dash.payments') }} ({{ payments().length }})</button>
        <button type="button" [class.active]="tab() === 'REFUNDS'" (click)="tab.set('REFUNDS')">{{ i18n.t('dash.refunds') }} ({{ refunds().length }})</button>
        <button type="button" [class.active]="tab() === 'NOTIFS'" (click)="tab.set('NOTIFS')">{{ i18n.t('dash.notifications') }} ({{ notifications().length }})</button>
      </div>

      @if (tab() === 'PROFILE') {
        <section class="grid-2">
          <div class="card pad">
            <h2>Account Profile</h2>
            <form [formGroup]="profileForm" (ngSubmit)="saveProfile()">
              <div class="field"><label for="cp-name">Full Name</label><input id="cp-name" formControlName="fullName" required></div>
              <div class="field"><label for="cp-phone">Phone Number</label><input id="cp-phone" formControlName="phone" required></div>
              <div class="field"><label for="cp-city">Home City</label><input id="cp-city" formControlName="city"></div>
              <div class="field"><label for="cp-dob">Date of Birth</label><input id="cp-dob" type="date" formControlName="dateOfBirth"></div>
              <div class="field">
                <label for="cp-lang">Preferred Language</label>
                <select id="cp-lang" formControlName="preferredLanguage">
                  @for (l of i18n.languages; track l.code) {
                    <option [value]="l.code">{{ l.label }}</option>
                  }
                </select>
              </div>
              <button type="submit" class="btn btn-primary btn-sm">Save Profile</button>
            </form>
          </div>

          <div class="card pad">
            <h2>Email Verification (OTP)</h2>
            @if (profile()?.emailVerified) {
              <span class="badge badge-success" style="margin-block: 0.75rem;">Email Verified ({{ profile()?.email }})</span>
              <p>Your account email is verified for booking tickets and refund notifications.</p>
            } @else {
              <span class="badge badge-warning" style="margin-block: 0.75rem;">Email Not Verified</span>
              <p>Verify <strong>{{ profile()?.email }}</strong> using a 6-digit OTP sent via configured SMTP.</p>
              <div style="display:flex; gap:0.5rem; margin-block-end:0.85rem;">
                <button type="button" class="btn btn-secondary btn-sm" (click)="sendOtp()">Send OTP Code</button>
              </div>
              @if (otpStatus()) {
                <p style="font-size:0.84rem; color:var(--bb-slate-700);">{{ otpStatus() }}</p>
              }
              <div class="field">
                <label for="otp-code">Enter 6-Digit OTP</label>
                <input id="otp-code" type="text" [(ngModel)]="otpInput" placeholder="e.g. 482910">
              </div>
              <button type="button" class="btn btn-primary btn-sm" (click)="verifyOtp()">Verify Email</button>
            }
          </div>
        </section>
      } @else if (tab() === 'PASSENGERS') {
        <section class="grid-2">
          <div class="card pad">
            <h2>Add Saved Passenger</h2>
            <form [formGroup]="paxForm" (ngSubmit)="addPassenger()">
              <div class="field"><label>Full Name</label><input formControlName="fullName" required></div>
              <div class="field"><label>Age</label><input type="number" formControlName="age" required></div>
              <div class="field"><label>Gender</label>
                <select formControlName="gender"><option value="MALE">Male</option><option value="FEMALE">Female</option><option value="OTHER">Other</option></select>
              </div>
              <div class="field"><label>Phone</label><input formControlName="phone" required></div>
              <div class="field"><label>Email</label><input type="email" formControlName="email" required></div>
              <button type="submit" class="btn btn-primary btn-sm">Save Passenger</button>
            </form>
          </div>
          <div class="card pad">
            <h2>Saved Co-Travelers</h2>
            @for (p of passengers(); track p.id) {
              <div class="row-item">
                <div><strong>{{ p.fullName }}</strong><small> &middot; {{ p.age }} / {{ p.gender }} &middot; {{ p.phone }}</small></div>
                <button type="button" class="btn btn-danger btn-sm" (click)="removePassenger(p.id)">Remove</button>
              </div>
            } @empty {
              <p style="color:var(--bb-slate-500);">No saved passengers yet.</p>
            }
          </div>
        </section>
      } @else if (tab() === 'PAYMENTS') {
        <section class="card pad">
          <h2>Payment Transaction History</h2>
          @for (p of payments(); track p.id) {
            <div class="row-item">
              <div>
                <strong>PNR {{ p.bookingPnr }}</strong> &middot; {{ p.paymentMode }} &middot; <code>{{ p.transactionRef }}</code>
                @if (p.utrReference) { <small> &middot; UTR: {{ p.utrReference }}</small> }
              </div>
              <div>
                <span class="badge" [class]="p.paymentStatus === 'SUCCESS' ? 'badge-success' : 'badge-warning'">{{ p.paymentStatus }}</span>
                <strong class="tabular" style="margin-inline-start:0.75rem;">{{ p.amount | currency:'INR':'symbol':'1.2-2' }}</strong>
              </div>
            </div>
          } @empty {
            <p style="color:var(--bb-slate-500);">No payment records found.</p>
          }
        </section>
      } @else if (tab() === 'REFUNDS') {
        <section class="card pad">
          <h2>Refund Requests &amp; Status</h2>
          @for (r of refunds(); track r.id) {
            <div class="row-item">
              <div><strong>PNR {{ r.bookingPnr }}</strong> &middot; {{ r.reason }}</div>
              <div>
                <span class="badge badge-info">{{ r.status }}</span>
                <strong class="tabular" style="margin-inline-start:0.75rem;">{{ r.amount | currency:'INR':'symbol':'1.2-2' }}</strong>
              </div>
            </div>
          } @empty {
            <p style="color:var(--bb-slate-500);">No refund requests yet.</p>
          }
        </section>
      } @else {
        <section class="card pad">
          <h2>Notifications &amp; Email Log</h2>
          @for (n of notifications(); track n.id) {
            <div class="row-item">
              <div>
                <strong>{{ n.title }}</strong> <span class="badge badge-neutral">{{ n.channel }}</span>
                <p style="margin:0.25rem 0 0; font-size:0.85rem; color:var(--bb-slate-600);">{{ n.message }}</p>
              </div>
              <small>{{ n.createdAt | date:'dd MMM, hh:mm a' }}</small>
            </div>
          } @empty {
            <p style="color:var(--bb-slate-500);">No notifications yet.</p>
          }
        </section>
      }
    </main>
    <app-footer />
  `,
  styles: [`
    .dash-wrap { padding-block: 2rem; display: flex; flex-direction: column; gap: 1.25rem; }
    .dash-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1rem; }
    .dash-head p { margin: 0.25rem 0 0; color: var(--bb-slate-500); }
    .tabs-bar { display: flex; gap: 0.5rem; flex-wrap: wrap; }
    .tabs-bar button { min-block-size: 40px; padding: 0.45rem 0.95rem; border-radius: 999px; border: 1px solid var(--bb-slate-300); background: #fff; font-weight: 600; cursor: pointer; }
    .tabs-bar button.active { background: var(--bb-coral-600); color: #fff; border-color: var(--bb-coral-600); }
    .grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1.25rem; }
    .pad { padding: 1.5rem; }
    .row-item { display: flex; justify-content: space-between; align-items: center; gap: 1rem; padding-block: 0.75rem; border-block-end: 1px solid var(--bb-slate-200); }
  `]
})
export class CustomerDashboardComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly platformService = inject(PlatformService);
  private readonly toast = inject(ToastService);
  readonly i18n = inject(I18nService);

  readonly tab = signal<'PROFILE' | 'PASSENGERS' | 'PAYMENTS' | 'REFUNDS' | 'NOTIFS'>('PROFILE');
  readonly profile = signal<UserSummary | null>(null);
  readonly passengers = signal<SavedPassenger[]>([]);
  readonly payments = signal<Payment[]>([]);
  readonly refunds = signal<RefundItem[]>([]);
  readonly notifications = signal<Array<{ id: string; channel: string; title: string; message: string; read: boolean; createdAt: string }>>([]);
  readonly otpStatus = signal('');
  otpInput = '';

  readonly profileForm = this.fb.group({
    fullName: ['', Validators.required],
    phone: ['', Validators.required],
    city: [''],
    dateOfBirth: [''],
    preferredLanguage: ['en']
  });

  readonly paxForm = this.fb.group({
    fullName: ['', Validators.required],
    age: [25, Validators.required],
    gender: ['MALE', Validators.required],
    phone: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]]
  });

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.platformService.getProfile().subscribe({
      next: (res) => {
        this.profile.set(res.data);
        this.profileForm.patchValue({
          fullName: res.data.fullName,
          phone: res.data.phone,
          city: res.data.city || '',
          dateOfBirth: res.data.dateOfBirth || '',
          preferredLanguage: res.data.preferredLanguage || this.i18n.lang()
        });
      }
    });
    this.platformService.listSavedPassengers().subscribe({ next: (res) => this.passengers.set(res.data || []), error: () => {} });
    this.platformService.myPayments().subscribe({ next: (res) => this.payments.set(res.data || []), error: () => {} });
    this.platformService.myRefunds().subscribe({ next: (res) => this.refunds.set(res.data || []), error: () => {} });
    this.platformService.myNotifications().subscribe({ next: (res) => this.notifications.set(res.data || []), error: () => {} });
  }

  saveProfile(): void {
    if (this.profileForm.invalid) return;
    const v = this.profileForm.value;
    this.platformService.updateProfile({
      fullName: v.fullName!,
      phone: v.phone!,
      city: v.city || undefined,
      dateOfBirth: v.dateOfBirth || undefined,
      preferredLanguage: v.preferredLanguage || 'en'
    }).subscribe({
      next: (res) => {
        this.profile.set(res.data);
        if (v.preferredLanguage) this.i18n.setLang(v.preferredLanguage);
        this.toast.success('Profile updated!');
      },
      error: (err) => this.toast.error(err?.error?.message || 'Update failed.')
    });
  }

  sendOtp(): void {
    const email = this.profile()?.email;
    if (!email) return;
    this.platformService.sendVerificationOtp(email).subscribe({
      next: (res) => this.otpStatus.set(res.data.message),
      error: (err) => this.otpStatus.set(err?.error?.message || 'Failed to send OTP.')
    });
  }

  verifyOtp(): void {
    const email = this.profile()?.email;
    if (!email || !this.otpInput.trim()) return;
    this.platformService.verifyOtp(email, this.otpInput.trim()).subscribe({
      next: () => {
        this.toast.success('Email verified!');
        this.loadAll();
      },
      error: (err) => this.toast.error(err?.error?.message || 'Invalid OTP.')
    });
  }

  addPassenger(): void {
    if (this.paxForm.invalid) return;
    const v = this.paxForm.value;
    this.platformService.addSavedPassenger({
      fullName: v.fullName!,
      age: Number(v.age),
      gender: v.gender!,
      phone: v.phone!,
      email: v.email!
    }).subscribe({
      next: () => {
        this.paxForm.reset({ fullName: '', age: 25, gender: 'MALE', phone: '', email: '' });
        this.toast.success('Passenger saved.');
        this.loadAll();
      },
      error: (err) => this.toast.error(err?.error?.message || 'Failed.')
    });
  }

  removePassenger(id: string): void {
    this.platformService.deleteSavedPassenger(id).subscribe({
      next: () => { this.toast.success('Removed.'); this.loadAll(); }
    });
  }
}
