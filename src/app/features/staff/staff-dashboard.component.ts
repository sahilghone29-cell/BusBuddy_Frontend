import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { DashboardShellComponent, NavItem } from '../../layout/dashboard-shell/dashboard-shell.component';
import { AdminService } from '../../core/services/admin.service';
import { TripService } from '../../core/services/trip.service';
import { BookingService } from '../../core/services/booking.service';
import { ToastService } from '../../core/services/toast.service';
import { Booking, Customer, Trip } from '../../core/models/api.model';

@Component({
  selector: 'app-staff-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, DashboardShellComponent, CurrencyPipe, DatePipe],
  template: `
    <app-dashboard-shell title="Staff Counter Desk" [navItems]="navItems">
      <div class="staff-banner card">
        <div>
          <strong>Role-Scoped Staff Operations</strong>
          <p>Register walk-in customers, check trip seat availability, create counter bookings, and update permitted booking statuses.</p>
        </div>
        <span class="badge badge-info">Admin-only analytics &amp; fleet deletion restricted</span>
      </div>

      <div class="staff-grid">
        <!-- Walk-In Customer Registration -->
        <section class="card pad">
          <h2>1. Register Walk-in Customer</h2>
          <form [formGroup]="custForm" (ngSubmit)="registerCustomer()">
            <div class="field"><label for="sc-name">Full Name</label><input id="sc-name" formControlName="fullName" required></div>
            <div class="field"><label for="sc-email">Email</label><input id="sc-email" type="email" formControlName="email" required></div>
            <div class="field"><label for="sc-phone">Phone</label><input id="sc-phone" formControlName="phone" required></div>
            <div class="field"><label for="sc-city">City</label><input id="sc-city" formControlName="city"></div>
            <button type="submit" class="btn btn-primary btn-sm">Register Customer</button>
          </form>
        </section>

        <!-- Search Trips & Book for Customer -->
        <section class="card pad">
          <h2>2. Search Trips &amp; Book Seats</h2>
          <div class="row-gap">
            <input type="text" [(ngModel)]="tripFrom" placeholder="From city">
            <input type="text" [(ngModel)]="tripTo" placeholder="To city">
            <button type="button" class="btn btn-secondary btn-sm" (click)="searchTrips()">Find Trips</button>
          </div>
          <div class="mini-list">
            @for (t of trips(); track t.id) {
              <div class="mini-item">
                <div>
                  <strong>{{ t.route.sourceCity }} &rarr; {{ t.route.destinationCity }}</strong>
                  <br><small class="tabular">{{ t.tripCode }} &middot; {{ t.departureTime | date:'dd MMM, hh:mm a' }} &middot; {{ t.availableSeats }} left</small>
                </div>
                <button type="button" class="btn btn-primary btn-sm" (click)="bookTrip(t)">Select Seats</button>
              </div>
            }
          </div>
        </section>
      </div>

      <!-- Counter Bookings & Permitted Status Update -->
      <section class="card pad" style="margin-block-start: 1.25rem;">
        <div class="row-between">
          <h2>3. Recent Bookings &amp; Status Desk</h2>
          <div class="row-gap">
            <input type="search" [(ngModel)]="pnrSearch" placeholder="Search PNR or customer..." (keyup.enter)="loadBookings()">
            <button type="button" class="btn btn-secondary btn-sm" (click)="loadBookings()">Search</button>
          </div>
        </div>

        <div class="table-wrapper" tabindex="0" role="region" aria-label="Staff bookings table" style="margin-block-start: 0.75rem;">
          <table class="bb-table responsive-stack">
            <caption>Counter Bookings</caption>
            <thead>
              <tr>
                <th scope="col">PNR</th>
                <th scope="col">Customer</th>
                <th scope="col">Route</th>
                <th scope="col">Amount</th>
                <th scope="col">Status</th>
                <th scope="col">Update Status</th>
              </tr>
            </thead>
            <tbody>
              @for (b of bookings(); track b.id) {
                <tr>
                  <th scope="row" class="tabular">{{ b.pnr }}</th>
                  <td data-label="Customer">{{ b.customerName }}</td>
                  <td data-label="Route">{{ b.sourceCity }} &rarr; {{ b.destinationCity }}</td>
                  <td data-label="Amount" class="tabular">{{ b.totalAmount | currency:'INR':'symbol':'1.0-0' }}</td>
                  <td data-label="Status"><span class="badge badge-info">{{ b.bookingStatus }}</span></td>
                  <td data-label="Update" class="act-cell">
                    @if (b.bookingStatus === 'PENDING') {
                      <button type="button" class="btn btn-primary btn-sm" (click)="updateStatus(b, 'CONFIRMED')">Confirm</button>
                    }
                    @if (b.bookingStatus === 'CONFIRMED') {
                      <button type="button" class="btn btn-secondary btn-sm" (click)="updateStatus(b, 'COMPLETED')">Mark Completed</button>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    </app-dashboard-shell>
  `,
  styles: [`
    .staff-banner { padding: 1rem 1.25rem; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.75rem; margin-block-end: 1.25rem; background: var(--bb-blue-50); }
    .staff-banner p { margin: 0.2rem 0 0; font-size: 0.875rem; color: var(--bb-slate-700); }
    .staff-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 1.25rem; }
    .pad { padding: 1.25rem; }
    .pad h2 { font-size: 1.1rem; margin-block-end: 0.85rem; }
    .row-gap { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-block-end: 0.75rem; }
    .row-gap input { min-block-size: 38px; padding: 0.35rem 0.65rem; border: 1px solid var(--bb-slate-300); border-radius: 8px; font: inherit; }
    .row-between { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.75rem; }
    .mini-list { display: flex; flex-direction: column; gap: 0.6rem; max-block-size: 300px; overflow-y: auto; }
    .mini-item { display: flex; justify-content: space-between; align-items: center; padding: 0.65rem; border: 1px solid var(--bb-slate-200); border-radius: 8px; }
    .act-cell { display: flex; gap: 0.4rem; }
  `]
})
export class StaffDashboardComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly adminService = inject(AdminService);
  private readonly tripService = inject(TripService);
  private readonly bookingService = inject(BookingService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly navItems: NavItem[] = [
    { label: 'Counter Desk', route: '/staff', icon: '🧾' },
    { label: 'Search Trips', route: '/search', icon: '🚌' }
  ];

  readonly trips = signal<Trip[]>([]);
  readonly bookings = signal<Booking[]>([]);
  readonly customers = signal<Customer[]>([]);

  tripFrom = '';
  tripTo = '';
  pnrSearch = '';

  readonly custForm = this.fb.group({
    fullName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.pattern(/^[0-9+\-\s]{10,15}$/)]],
    city: ['']
  });

  ngOnInit(): void {
    this.searchTrips();
    this.loadBookings();
  }

  registerCustomer(): void {
    if (this.custForm.invalid) {
      this.toast.error('Please enter valid customer name, email, and phone.');
      return;
    }
    const v = this.custForm.value;
    this.adminService.createCustomer({
      fullName: v.fullName!,
      email: v.email!,
      phone: v.phone!,
      city: v.city || undefined,
      status: 'ACTIVE'
    }).subscribe({
      next: (res) => {
        this.toast.success(`Walk-in customer ${res.data.fullName} registered.`);
        this.custForm.reset();
      },
      error: (err) => this.toast.error(err?.error?.message || 'Registration failed.')
    });
  }

  searchTrips(): void {
    this.tripService.searchTrips({ source: this.tripFrom || undefined, destination: this.tripTo || undefined }).subscribe({
      next: (res) => this.trips.set((res.data || []).slice(0, 8))
    });
  }

  bookTrip(t: Trip): void {
    this.router.navigate(['/trips', t.id, 'seats']);
  }

  loadBookings(): void {
    this.adminService.listBookings(this.pnrSearch, '', 0, 20, true).subscribe({
      next: (res) => this.bookings.set(res.data?.content || [])
    });
  }

  updateStatus(b: Booking, status: string): void {
    this.adminService.updateBookingStatus(b.id, status, true).subscribe({
      next: () => {
        this.toast.success(`PNR ${b.pnr} updated to ${status}.`);
        this.loadBookings();
      },
      error: (err) => this.toast.error(err?.error?.message || 'Update failed.')
    });
  }
}
