import { Component, ElementRef, OnInit, ViewChild, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DashboardShellComponent } from '../../layout/dashboard-shell/dashboard-shell.component';
import { ADMIN_NAV_ITEMS } from './admin-nav';
import { AdminService } from '../../core/services/admin.service';
import { BookingService } from '../../core/services/booking.service';
import { ToastService } from '../../core/services/toast.service';
import { Booking } from '../../core/models/api.model';

@Component({
  selector: 'app-booking-management',
  standalone: true,
  imports: [CommonModule, FormsModule, DashboardShellComponent, CurrencyPipe, DatePipe],
  template: `
    <app-dashboard-shell title="Booking & PNR Operations" [navItems]="navItems">
      <div class="toolbar card">
        <div class="search-row">
          <input type="search" [(ngModel)]="query" placeholder="Search PNR, customer, city..." (keyup.enter)="load()">
          <select [(ngModel)]="statusFilter" (change)="load()">
            <option value="">All Statuses</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="PENDING">Pending</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
          <button type="button" class="btn btn-secondary btn-sm" (click)="load()">Search</button>
        </div>
      </div>

      <div class="table-wrapper" tabindex="0" role="region" aria-label="Bookings table">
        <table class="bb-table responsive-stack">
          <caption>All Reservations ({{ bookings().length }})</caption>
          <thead>
            <tr>
              <th scope="col">PNR</th>
              <th scope="col">Customer</th>
              <th scope="col">Trip &amp; Route</th>
              <th scope="col">Seats</th>
              <th scope="col">Amount</th>
              <th scope="col">Payment</th>
              <th scope="col">Status</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (b of bookings(); track b.id) {
              <tr>
                <th scope="row" class="tabular">{{ b.pnr }}</th>
                <td data-label="Customer">{{ b.customerName }}<br><small>{{ b.customerEmail }}</small></td>
                <td data-label="Route">{{ b.sourceCity }} &rarr; {{ b.destinationCity }}<br><small class="tabular">{{ b.departureTime | date:'dd MMM, hh:mm a' }}</small></td>
                <td data-label="Seats">{{ seatSummary(b) }}</td>
                <td data-label="Amount" class="tabular">{{ b.totalAmount | currency:'INR':'symbol':'1.0-0' }}</td>
                <td data-label="Payment">
                  <span class="badge badge-neutral">{{ b.payment?.paymentStatus || 'N/A' }}</span>
                </td>
                <td data-label="Status">
                  <span class="badge" [class]="b.bookingStatus === 'CANCELLED' ? 'badge-danger' : 'badge-success'">{{ b.bookingStatus }}</span>
                </td>
                <td data-label="Actions" class="act-cell">
                  <button type="button" class="btn btn-secondary btn-sm" (click)="openDetails(b)">Details</button>
                  @if (b.bookingStatus === 'PENDING') {
                    <button type="button" class="btn btn-primary btn-sm" (click)="confirm(b)">Confirm</button>
                  }
                  @if (b.bookingStatus === 'CONFIRMED' || b.bookingStatus === 'PENDING') {
                    <button type="button" class="btn btn-danger btn-sm" (click)="cancel(b)">Cancel</button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <dialog #detailDlg class="bb-dialog" aria-labelledby="bk-dlg-title">
        <div class="dlg-head">
          <h1 id="bk-dlg-title">Booking {{ selected()?.pnr }}</h1>
          <button type="button" class="btn btn-secondary btn-sm" (click)="detailDlg.close()">Close</button>
        </div>
        @if (selected()) {
          <div class="dlg-body">
            <p><strong>Route:</strong> {{ selected()!.sourceCity }} &rarr; {{ selected()!.destinationCity }} ({{ selected()!.tripCode }})</p>
            <p><strong>Payment:</strong> {{ selected()!.payment?.transactionRef }} &middot; {{ selected()!.payment?.paymentMode }} &middot; {{ selected()!.payment?.paymentStatus }}</p>
            <h3>Passengers</h3>
            <ul>
              @for (p of selected()!.passengers; track p.id) {
                <li>Seat <strong>{{ p.seatNumber }}</strong>: {{ p.fullName }} ({{ p.age }}, {{ p.gender }}) &mdash; {{ p.phone }}</li>
              }
            </ul>
          </div>
        }
      </dialog>
    </app-dashboard-shell>
  `,
  styles: [`
    .toolbar { padding: 1rem; margin-block-end: 1.25rem; }
    .search-row { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .search-row input, .search-row select { min-block-size: 38px; padding: 0.35rem 0.7rem; border: 1px solid var(--bb-slate-300); border-radius: 8px; font: inherit; }
    .act-cell { display: flex; flex-wrap: wrap; gap: 0.35rem; }
    .dlg-head { display: flex; justify-content: space-between; align-items: center; padding: 1rem 1.25rem; border-block-end: 1px solid var(--bb-slate-200); }
    .dlg-head h1 { font-size: 1.1rem; }
    .dlg-body { padding: 1.25rem; }
  `]
})
export class BookingManagementComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  private readonly bookingService = inject(BookingService);
  private readonly toast = inject(ToastService);

  @ViewChild('detailDlg') detailDlg!: ElementRef<HTMLDialogElement>;

  readonly navItems = ADMIN_NAV_ITEMS;
  readonly bookings = signal<Booking[]>([]);
  readonly selected = signal<Booking | null>(null);
  query = '';
  statusFilter = '';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.adminService.listBookings(this.query, this.statusFilter).subscribe({
      next: (res) => this.bookings.set(res.data?.content || []),
      error: () => this.toast.error('Failed to load bookings.')
    });
  }

  seatSummary(b: Booking): string {
    return b.passengers.map((p) => p.seatNumber).join(', ');
  }

  openDetails(b: Booking): void {
    this.selected.set(b);
    this.detailDlg.nativeElement.showModal();
  }

  confirm(b: Booking): void {
    this.adminService.updateBookingStatus(b.id, 'CONFIRMED').subscribe({
      next: () => {
        this.toast.success(`PNR ${b.pnr} confirmed.`);
        this.load();
      }
    });
  }

  cancel(b: Booking): void {
    this.bookingService.cancelBooking(b.id, 'Cancelled by administrator').subscribe({
      next: () => {
        this.toast.success(`PNR ${b.pnr} cancelled and seats released.`);
        this.load();
      },
      error: (err) => this.toast.error(err?.error?.message || 'Cancel failed.')
    });
  }
}
