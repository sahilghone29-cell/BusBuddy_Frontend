import { Component, OnInit, ViewChild, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { DashboardShellComponent } from '../../layout/dashboard-shell/dashboard-shell.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { ADMIN_NAV_ITEMS } from './admin-nav';
import { AdminService } from '../../core/services/admin.service';
import { ToastService } from '../../core/services/toast.service';
import { Bus } from '../../core/models/api.model';

@Component({
  selector: 'app-bus-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, DashboardShellComponent, ConfirmDialogComponent],
  template: `
    <app-dashboard-shell title="Bus Fleet Management" [navItems]="navItems">
      <div class="toolbar card">
        <div class="search-row">
          <input type="search" [(ngModel)]="query" placeholder="Search code, bus name, reg no..." (keyup.enter)="load()">
          <select [(ngModel)]="statusFilter" (change)="load()">
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="MAINTENANCE">Maintenance</option>
            <option value="INACTIVE">Inactive</option>
          </select>
          <button type="button" class="btn btn-secondary btn-sm" (click)="load()">Filter</button>
        </div>
        <button type="button" class="btn btn-primary btn-sm" (click)="openNewForm()">+ Add Bus</button>
      </div>

      @if (showForm()) {
        <section class="card form-card">
          <h2>{{ editingId() ? 'Edit Bus' : 'Register New Bus' }}</h2>
          <form [formGroup]="form" (ngSubmit)="save()">
            <div class="form-grid">
              <div class="field"><label for="b-code">Bus Code</label><input id="b-code" formControlName="busCode" required></div>
              <div class="field"><label for="b-reg">Registration No.</label><input id="b-reg" formControlName="registrationNumber" required></div>
              <div class="field"><label for="b-op">Operator Name</label><input id="b-op" formControlName="operatorName" required></div>
              <div class="field"><label for="b-name">Bus Name</label><input id="b-name" formControlName="busName" required></div>
              <div class="field"><label for="b-type">Bus Type</label><input id="b-type" formControlName="busType" placeholder="e.g. AC Sleeper 2+1" required></div>
              <div class="field">
                <label for="b-ac">AC / Non-AC</label>
                <select id="b-ac" formControlName="acType"><option value="AC">AC</option><option value="NON_AC">Non-AC</option></select>
              </div>
              <div class="field">
                <label for="b-layout">Layout Type</label>
                <select id="b-layout" formControlName="seatLayoutType">
                  <option value="SLEEPER">Sleeper</option>
                  <option value="SEATER">Seater</option>
                  <option value="SEATER_SLEEPER">Seater + Sleeper</option>
                </select>
              </div>
              <div class="field"><label for="b-cap">Capacity</label><input id="b-cap" type="number" formControlName="seatingCapacity" min="10" max="80" required></div>
              <div class="field">
                <label for="b-status">Status</label>
                <select id="b-status" formControlName="operationalStatus">
                  <option value="ACTIVE">Active</option>
                  <option value="MAINTENANCE">Maintenance</option>
                  <option value="INACTIVE">Inactive</option>
                </select>
              </div>
              <div class="field"><label for="b-amen">Amenities (comma-separated)</label><input id="b-amen" formControlName="amenitiesText" placeholder="WiFi,Charging Port,Water Bottle"></div>
            </div>
            <div class="form-actions">
              <button type="button" class="btn btn-secondary btn-sm" (click)="showForm.set(false)">Cancel</button>
              <button type="submit" class="btn btn-primary btn-sm">{{ editingId() ? 'Update Bus' : 'Save Bus' }}</button>
            </div>
          </form>
        </section>
      }

      <div class="table-wrapper" tabindex="0" role="region" aria-label="Buses table">
        <table class="bb-table responsive-stack">
          <caption>Fleet Registry ({{ buses().length }})</caption>
          <thead>
            <tr>
              <th scope="col">Code</th>
              <th scope="col">Reg. No.</th>
              <th scope="col">Operator &amp; Bus</th>
              <th scope="col">Type</th>
              <th scope="col">Capacity</th>
              <th scope="col">Status</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (b of buses(); track b.id) {
              <tr>
                <th scope="row" class="tabular">{{ b.busCode }}</th>
                <td data-label="Reg. No." class="tabular">{{ b.registrationNumber }}</td>
                <td data-label="Bus"><strong>{{ b.busName }}</strong><br><small>{{ b.operatorName }}</small></td>
                <td data-label="Type">{{ b.acType }} &middot; {{ b.seatLayoutType }}</td>
                <td data-label="Capacity" class="tabular">{{ b.seatingCapacity }}</td>
                <td data-label="Status">
                  <span class="badge" [class]="b.operationalStatus === 'ACTIVE' ? 'badge-success' : (b.operationalStatus === 'MAINTENANCE' ? 'badge-warning' : 'badge-danger')">
                    {{ b.operationalStatus }}
                  </span>
                </td>
                <td data-label="Actions" class="act-cell">
                  <button type="button" class="btn btn-secondary btn-sm" (click)="editBus(b)">Edit</button>
                  @if (b.operationalStatus !== 'INACTIVE') {
                    <button type="button" class="btn btn-secondary btn-sm" (click)="deactivate(b)">Deactivate</button>
                  }
                  <button type="button" class="btn btn-danger btn-sm" (click)="askDelete(b)">Delete</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <app-confirm-dialog
        #delDlg
        title="Delete Bus?"
        [message]="'Attempt to permanently delete bus ' + (pendingDelete()?.busCode || '') + '. Buses with scheduled trips cannot be deleted and should be deactivated.'"
        confirmText="Delete Bus"
        (confirmed)="confirmDelete()"
      />
    </app-dashboard-shell>
  `,
  styles: [`
    .toolbar { padding: 1rem; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.75rem; margin-block-end: 1.25rem; align-items: center; }
    .search-row { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .search-row input, .search-row select { min-block-size: 38px; padding: 0.35rem 0.7rem; border: 1px solid var(--bb-slate-300); border-radius: 8px; font: inherit; }
    .form-card { padding: 1.25rem; margin-block-end: 1.25rem; }
    .form-card h2 { font-size: 1.1rem; margin-block-end: 1rem; }
    .form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 0.75rem; }
    .form-actions { display: flex; justify-content: flex-end; gap: 0.65rem; }
    .act-cell { display: flex; flex-wrap: wrap; gap: 0.4rem; }
  `]
})
export class BusManagementComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly adminService = inject(AdminService);
  private readonly toast = inject(ToastService);

  @ViewChild('delDlg') delDlg!: ConfirmDialogComponent;

  readonly navItems = ADMIN_NAV_ITEMS;
  readonly buses = signal<Bus[]>([]);
  readonly showForm = signal(false);
  readonly editingId = signal<string | null>(null);
  readonly pendingDelete = signal<Bus | null>(null);

  query = '';
  statusFilter = '';

  readonly form = this.fb.group({
    busCode: ['', Validators.required],
    registrationNumber: ['', Validators.required],
    operatorName: ['', Validators.required],
    busName: ['', Validators.required],
    busType: ['AC Sleeper 2+1', Validators.required],
    acType: ['AC', Validators.required],
    seatLayoutType: ['SLEEPER', Validators.required],
    seatingCapacity: [30, [Validators.required, Validators.min(10), Validators.max(80)]],
    operationalStatus: ['ACTIVE', Validators.required],
    amenitiesText: ['WiFi,USB Charging,Water Bottle']
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.adminService.listBuses(this.query, this.statusFilter).subscribe({
      next: (res) => this.buses.set(res.data?.content || []),
      error: () => this.toast.error('Failed to load buses.')
    });
  }

  openNewForm(): void {
    this.editingId.set(null);
    this.form.reset({
      busCode: '',
      registrationNumber: '',
      operatorName: 'Sahyadri Express',
      busName: '',
      busType: 'AC Sleeper 2+1',
      acType: 'AC',
      seatLayoutType: 'SLEEPER',
      seatingCapacity: 30,
      operationalStatus: 'ACTIVE',
      amenitiesText: 'WiFi,USB Charging,Water Bottle'
    });
    this.showForm.set(true);
  }

  editBus(b: Bus): void {
    this.editingId.set(b.id);
    this.form.patchValue({
      busCode: b.busCode,
      registrationNumber: b.registrationNumber,
      operatorName: b.operatorName,
      busName: b.busName,
      busType: b.busType,
      acType: b.acType,
      seatLayoutType: b.seatLayoutType,
      seatingCapacity: b.seatingCapacity,
      operationalStatus: b.operationalStatus,
      amenitiesText: b.amenities.join(', ')
    });
    this.showForm.set(true);
  }

  save(): void {
    if (this.form.invalid) {
      this.toast.error('Please fill all required bus fields.');
      return;
    }
    const v = this.form.value;
    const payload = {
      busCode: v.busCode!,
      registrationNumber: v.registrationNumber!,
      operatorName: v.operatorName!,
      busName: v.busName!,
      busType: v.busType!,
      acType: v.acType as 'AC' | 'NON_AC',
      seatLayoutType: v.seatLayoutType as 'SLEEPER' | 'SEATER' | 'SEATER_SLEEPER',
      seatingCapacity: Number(v.seatingCapacity),
      operationalStatus: v.operationalStatus as 'ACTIVE' | 'MAINTENANCE' | 'INACTIVE',
      amenities: (v.amenitiesText || '').split(',').map((s) => s.trim()).filter(Boolean)
    };

    const req = this.editingId()
      ? this.adminService.updateBus(this.editingId()!, payload)
      : this.adminService.createBus(payload);

    req.subscribe({
      next: () => {
        this.toast.success(this.editingId() ? 'Bus updated.' : 'Bus registered.');
        this.showForm.set(false);
        this.load();
      },
      error: (err) => this.toast.error(err?.error?.message || 'Could not save bus.')
    });
  }

  deactivate(b: Bus): void {
    this.adminService.deactivateBus(b.id).subscribe({
      next: () => {
        this.toast.info(`${b.busCode} deactivated.`);
        this.load();
      },
      error: (err) => this.toast.error(err?.error?.message || 'Deactivation failed.')
    });
  }

  askDelete(b: Bus): void {
    this.pendingDelete.set(b);
    this.delDlg.open();
  }

  confirmDelete(): void {
    const b = this.pendingDelete();
    if (!b) return;
    this.adminService.deleteBus(b.id).subscribe({
      next: () => {
        this.toast.success(`${b.busCode} deleted.`);
        this.load();
      },
      error: (err) => this.toast.error(err?.error?.message || 'Cannot delete bus.')
    });
  }
}
