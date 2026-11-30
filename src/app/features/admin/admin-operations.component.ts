import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { DashboardShellComponent } from '../../layout/dashboard-shell/dashboard-shell.component';
import { ADMIN_NAV_ITEMS } from './admin-nav';
import { PlatformService } from '../../core/services/platform.service';
import { ToastService } from '../../core/services/toast.service';
import { CouponItem, RefundItem, ReviewItem, TransitOperator } from '../../core/models/api.model';

@Component({
  selector: 'app-admin-operations',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, DashboardShellComponent, CurrencyPipe],
  template: `
    <app-dashboard-shell title="Operators, Coupons, Refunds &amp; Reviews" [navItems]="navItems">
      <div class="tabs-bar">
        <button type="button" [class.active]="tab() === 'OPERATORS'" (click)="tab.set('OPERATORS')">Operators ({{ operators().length }})</button>
        <button type="button" [class.active]="tab() === 'COUPONS'" (click)="tab.set('COUPONS')">Coupons ({{ coupons().length }})</button>
        <button type="button" [class.active]="tab() === 'REFUNDS'" (click)="tab.set('REFUNDS')">Refunds ({{ refunds().length }})</button>
        <button type="button" [class.active]="tab() === 'REVIEWS'" (click)="tab.set('REVIEWS')">Reviews ({{ reviews().length }})</button>
      </div>

      @if (tab() === 'OPERATORS') {
        <section class="card pad">
          <h2>Register Travel Operator</h2>
          <form [formGroup]="opForm" (ngSubmit)="createOperator()" class="grid-form">
            <div class="field"><label>Code</label><input formControlName="operatorCode" placeholder="e.g. NEETA" required></div>
            <div class="field"><label>Company Name</label><input formControlName="operatorName" required></div>
            <div class="field"><label>Category</label>
              <select formControlName="operatorCategory"><option value="PRIVATE">Private</option><option value="GOVT_RTC">Govt RTC</option><option value="CITY_BUS">City Bus</option></select>
            </div>
            <div class="field"><label>State</label><input formControlName="stateName"></div>
            <div class="field"><label>Registration #</label><input formControlName="registrationNumber"></div>
            <div class="field"><label>Contact Email</label><input formControlName="contactEmail" type="email"></div>
            <div class="field"><label>Contact Phone</label><input formControlName="contactPhone"></div>
            <div class="field"><label>Office Address</label><input formControlName="officeAddress"></div>
            <div class="field" style="grid-column:1/-1;"><label>Cancellation Policy</label><input formControlName="cancellationPolicy"></div>
            <button type="submit" class="btn btn-primary btn-sm">Add Operator (Pending Verification)</button>
          </form>
        </section>

        <section class="card pad" style="margin-block-start:1rem;">
          <h2>Operator Directory &amp; Verification Status</h2>
          @for (op of operators(); track op.id) {
            <div class="row-item">
              <div>
                <strong>{{ op.operatorCode }}</strong> &mdash; {{ op.operatorName }}
                <small style="display:block;color:var(--bb-slate-500);">{{ op.stateName || 'India' }} &middot; {{ op.verificationStatus || (op.verified ? 'VERIFIED' : 'UNVERIFIED') }}</small>
              </div>
              <div style="display:flex;gap:0.4rem;">
                <button type="button" class="btn btn-secondary btn-sm" (click)="setOpVerification(op.id, 'VERIFIED')">Verify</button>
                <button type="button" class="btn btn-danger btn-sm" (click)="setOpVerification(op.id, 'REJECTED')">Reject</button>
              </div>
            </div>
          }
        </section>
      } @else if (tab() === 'COUPONS') {
        <section class="card pad">
          <h2>Create Promo Coupon</h2>
          <form [formGroup]="couponForm" (ngSubmit)="createCoupon()" class="grid-form">
            <div class="field"><label>Code</label><input formControlName="code" required></div>
            <div class="field"><label>Title</label><input formControlName="title" required></div>
            <div class="field"><label>Discount %</label><input type="number" formControlName="discountPercent" required></div>
            <div class="field"><label>Max Discount (Rs.)</label><input type="number" formControlName="maxDiscount" required></div>
            <div class="field"><label>Min Fare (Rs.)</label><input type="number" formControlName="minOrderAmount" required></div>
            <div class="field"><label>Usage Limit</label><input type="number" formControlName="usageLimit" required></div>
            <button type="submit" class="btn btn-primary btn-sm">Create Coupon</button>
          </form>
        </section>
        <section class="card pad" style="margin-block-start:1rem;">
          @for (c of coupons(); track c.id) {
            <div class="row-item">
              <div><strong>{{ c.code }}</strong> &mdash; {{ c.title }} ({{ c.discountPercent }}% off up to {{ c.maxDiscount | currency:'INR':'symbol':'1.0-0' }})</div>
              <button type="button" class="btn btn-secondary btn-sm" (click)="toggleCoupon(c.id)">{{ c.active ? 'Disable' : 'Enable' }}</button>
            </div>
          }
        </section>
      } @else if (tab() === 'REFUNDS') {
        <section class="card pad">
          <h2>Refund Requests Queue</h2>
          @for (r of refunds(); track r.id) {
            <div class="row-item">
              <div><strong>PNR {{ r.bookingPnr }}</strong> &middot; {{ r.amount | currency:'INR':'symbol':'1.2-2' }} &middot; {{ r.reason }} ({{ r.status }})</div>
              <div style="display:flex;gap:0.4rem;">
                <button type="button" class="btn btn-primary btn-sm" (click)="processRefund(r.id, 'PROCESSED')">Mark Refunded</button>
                <button type="button" class="btn btn-danger btn-sm" (click)="processRefund(r.id, 'REJECTED')">Reject</button>
              </div>
            </div>
          } @empty { <p>No refund requests.</p> }
        </section>
      } @else {
        <section class="card pad">
          <h2>Passenger Reviews Moderation</h2>
          @for (rv of reviews(); track rv.id) {
            <div class="row-item">
              <div><strong>{{ rv.rating }}&#9733; {{ rv.operatorName }}</strong> by {{ rv.reviewerName }}: "{{ rv.comment }}" ({{ rv.status }})</div>
              <div style="display:flex;gap:0.4rem;">
                <button type="button" class="btn btn-secondary btn-sm" (click)="moderateReview(rv.id, 'PUBLISHED')">Publish</button>
                <button type="button" class="btn btn-danger btn-sm" (click)="moderateReview(rv.id, 'HIDDEN')">Hide</button>
              </div>
            </div>
          } @empty { <p>No reviews yet.</p> }
        </section>
      }
    </app-dashboard-shell>
  `,
  styles: [`
    .tabs-bar { display: flex; gap: 0.5rem; margin-block-end: 1rem; flex-wrap: wrap; }
    .tabs-bar button { min-block-size: 40px; padding: 0.45rem 0.95rem; border-radius: 999px; border: 1px solid var(--bb-slate-300); background: #fff; font-weight: 600; cursor: pointer; }
    .tabs-bar button.active { background: var(--bb-coral-600); color: #fff; border-color: var(--bb-coral-600); }
    .pad { padding: 1.35rem; }
    .grid-form { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 0.75rem; align-items: end; }
    .row-item { display: flex; justify-content: space-between; align-items: center; gap: 1rem; padding-block: 0.75rem; border-block-end: 1px solid var(--bb-slate-200); }
  `]
})
export class AdminOperationsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly platformService = inject(PlatformService);
  private readonly toast = inject(ToastService);

  readonly navItems = ADMIN_NAV_ITEMS;
  readonly tab = signal<'OPERATORS' | 'COUPONS' | 'REFUNDS' | 'REVIEWS'>('OPERATORS');
  readonly operators = signal<TransitOperator[]>([]);
  readonly coupons = signal<CouponItem[]>([]);
  readonly refunds = signal<RefundItem[]>([]);
  readonly reviews = signal<ReviewItem[]>([]);

  readonly opForm = this.fb.group({
    operatorCode: ['', Validators.required],
    operatorName: ['', Validators.required],
    operatorCategory: ['PRIVATE', Validators.required],
    stateName: [''],
    registrationNumber: [''],
    contactEmail: [''],
    contactPhone: [''],
    officeAddress: [''],
    cancellationPolicy: ['']
  });

  readonly couponForm = this.fb.group({
    code: ['', Validators.required],
    title: ['', Validators.required],
    discountPercent: [10, Validators.required],
    maxDiscount: [150, Validators.required],
    minOrderAmount: [400, Validators.required],
    usageLimit: [500, Validators.required]
  });

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.platformService.listAdminOperators().subscribe({ next: (res) => this.operators.set(res.data || []), error: () => {} });
    this.platformService.listAdminCoupons().subscribe({ next: (res) => this.coupons.set(res.data || []), error: () => {} });
    this.platformService.listAdminRefunds().subscribe({ next: (res) => this.refunds.set(res.data || []), error: () => {} });
    this.platformService.listAdminReviews().subscribe({ next: (res) => this.reviews.set(res.data || []), error: () => {} });
  }

  createOperator(): void {
    if (this.opForm.invalid) return;
    this.platformService.createOperator(this.opForm.value as Partial<TransitOperator>).subscribe({
      next: () => { this.toast.success('Operator created'); this.opForm.reset({ operatorCategory: 'PRIVATE' }); this.reload(); },
      error: (err) => this.toast.error(err?.error?.message || 'Error creating operator.')
    });
  }

  setOpVerification(id: string, status: string): void {
    this.platformService.verifyOperator(id, status).subscribe({
      next: () => { this.toast.success(`Operator marked ${status}`); this.reload(); }
    });
  }

  createCoupon(): void {
    if (this.couponForm.invalid) return;
    const v = this.couponForm.value;
    this.platformService.createCoupon({
      code: v.code!,
      title: v.title!,
      discountPercent: Number(v.discountPercent),
      maxDiscount: Number(v.maxDiscount),
      minOrderAmount: Number(v.minOrderAmount),
      usageLimit: Number(v.usageLimit),
      active: true
    }).subscribe({
      next: () => { this.toast.success('Coupon created'); this.couponForm.reset({ discountPercent: 10, maxDiscount: 150, minOrderAmount: 400, usageLimit: 500 }); this.reload(); },
      error: (err) => this.toast.error(err?.error?.message || 'Error creating coupon.')
    });
  }

  toggleCoupon(id: string): void {
    this.platformService.toggleCoupon(id).subscribe({ next: () => this.reload() });
  }

  processRefund(id: string, status: string): void {
    this.platformService.processRefund(id, status).subscribe({
      next: () => { this.toast.success(`Refund ${status}`); this.reload(); }
    });
  }

  moderateReview(id: string, status: string): void {
    this.platformService.moderateReview(id, status).subscribe({
      next: () => { this.toast.success(`Review ${status}`); this.reload(); }
    });
  }
}
