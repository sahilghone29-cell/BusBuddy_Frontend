import { Component, ElementRef, OnInit, ViewChild, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DashboardShellComponent } from '../../layout/dashboard-shell/dashboard-shell.component';
import { ADMIN_NAV_ITEMS } from './admin-nav';
import { AdminService } from '../../core/services/admin.service';
import { ToastService } from '../../core/services/toast.service';
import { Booking, Customer } from '../../core/models/api.model';

@Component({
  selector: 'app-customer-management',
  standalone: true,
  imports: [CommonModule, FormsModule, DashboardShellComponent, CurrencyPipe, DatePipe],
  template: `
    <app-dashboard-shell title="Customer Directory" [navItems]="navItems">
      <div class="toolbar card">
        <div class="search-row">
          <input type="search" [(ngModel)]="query" placeholder="Search name, email, phone, city..." (keyup.enter)="load()">
          <button type="button" class="btn btn-secondary btn-sm" (click)="load()">Search</button>
        </div>
      </div>

      <div class="table-wrapper" tabindex="0" role="region" aria-label="Customers table">
        <table class="bb-table responsive-stack">
          <caption>Registered Customers ({{ customers().length }})</caption>
          <thead>
            <tr>
              <th scope="col">Customer</th>
              <th scope="col">Contact</th>
              <th scope="col">City</th>
              <th scope="col">Bookings</th>
              <th scope="col">Status</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (c of customers(); track c.id) {
              <tr>
                <th scope="row">{{ c.fullName }}</th>
                <td data-label="Contact">{{ c.email }}<br><small class="tabular">{{ c.phone }}</small></td>
                <td data-label="City">{{ c.city || '—' }}</td>
                <td data-label="Bookings" class="tabular">{{ c.totalBookings }}</td>
                <td data-label="Status">
                  <span class="badge" [class]="c.status === 'ACTIVE' ? 'badge-success' : 'badge-danger'">{{ c.status }}</span>
                </td>
                <td data-label="Actions" class="act-cell">
                  <button type="button" class="btn btn-secondary btn-sm" (click)="viewHistory(c)">History</button>
                  <button type="button" class="btn btn-secondary btn-sm" (click)="toggleStatus(c)">
                    {{ c.status === 'ACTIVE' ? 'Deactivate' : 'Activate' }}
                  </button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <dialog #histDlg class="bb-dialog" aria-labelledby="hist-title">
        <div class="dlg-head">
          <h1 id="hist-title">{{ selectedCustomer()?.fullName }} &mdash; Booking History</h1>
          <button type="button" class="btn btn-secondary btn-sm" (click)="histDlg.close()">Close</button>
        </div>
        <div class="dlg-body">
          @if (history().length === 0) {
            <p>No bookings recorded for this customer yet.</p>
          } @else {
            <ul class="hist-list">
              @for (b of history(); track b.id) {
                <li>
                  <div>
                    <strong class="tabular">{{ b.pnr }}</strong> &middot; {{ b.sourceCity }} &rarr; {{ b.destinationCity }}
                    <br><small>{{ b.bookingDate | date:'dd MMM yyyy' }}</small>
                  </div>
                  <div>
                    <span class="badge" [class]="b.bookingStatus === 'CANCELLED' ? 'badge-danger' : 'badge-success'">{{ b.bookingStatus }}</span>
                    <strong class="tabular" style="margin-inline-start: 0.5rem;">{{ b.totalAmount | currency:'INR':'symbol':'1.0-0' }}</strong>
                  </div>
                </li>
              }
            </ul>
          }
        </div>
      </dialog>
    </app-dashboard-shell>
  `,
  styles: [`
    .toolbar { padding: 1rem; display: flex; justify-content: space-between; margin-block-end: 1.25rem; }
    .search-row { display: flex; gap: 0.5rem; }
    .search-row input { min-block-size: 38px; padding: 0.35rem 0.7rem; border: 1px solid var(--bb-slate-300); border-radius: 8px; font: inherit; min-inline-size: 260px; }
    .act-cell { display: flex; gap: 0.4rem; }
    .dlg-head { display: flex; justify-content: space-between; align-items: center; padding: 1rem 1.25rem; border-block-end: 1px solid var(--bb-slate-200); }
    .dlg-head h1 { font-size: 1.05rem; }
    .dlg-body { padding: 1.25rem; }
    .hist-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 0.75rem; }
    .hist-list li { display: flex; justify-content: space-between; align-items: center; padding-block-end: 0.6rem; border-block-end: 1px solid var(--bb-slate-100); }
  `]
})
export class CustomerManagementComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  private readonly toast = inject(ToastService);

  @ViewChild('histDlg') histDlg!: ElementRef<HTMLDialogElement>;

  readonly navItems = ADMIN_NAV_ITEMS;
  readonly customers = signal<Customer[]>([]);
  readonly selectedCustomer = signal<Customer | null>(null);
  readonly history = signal<Booking[]>([]);
  query = '';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.adminService.listCustomers(this.query).subscribe({
      next: (res) => this.customers.set(res.data?.content || []),
      error: () => this.toast.error('Failed to load customers.')
    });
  }

  viewHistory(c: Customer): void {
    this.selectedCustomer.set(c);
    this.adminService.getCustomerBookings(c.id).subscribe({
      next: (res) => {
        this.history.set(res.data || []);
        this.histDlg.nativeElement.showModal();
      }
    });
  }

  toggleStatus(c: Customer): void {
    const next = c.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    this.adminService.updateCustomerStatus(c.id, next).subscribe({
      next: () => {
        this.toast.success(`Customer marked ${next}.`);
        this.load();
      },
      error: () => this.toast.error('Status update failed.')
    });
  }
}
