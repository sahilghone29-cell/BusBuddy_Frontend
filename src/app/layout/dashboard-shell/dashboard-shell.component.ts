import { Component, Input, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { LogoComponent } from '../../shared/components/logo.component';

export interface NavItem {
  label: string;
  route: string;
  icon: string;
}

@Component({
  selector: 'app-dashboard-shell',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, LogoComponent],
  template: `
    <div class="dash-layout">
      <aside class="dash-sidebar no-print" [class.open]="sidebarOpen()">
        <div class="sidebar-head">
          <a routerLink="/" aria-label="Return to BusBuddy public site">
            <app-logo [light]="true" />
          </a>
        </div>

        <nav class="sidebar-nav" aria-label="Workspace">
          @for (item of navItems; track item.route) {
            <a [routerLink]="item.route" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: item.route === '/admin' || item.route === '/staff' }" (click)="sidebarOpen.set(false)">
              <span class="nav-icon">{{ item.icon }}</span>
              <span>{{ item.label }}</span>
            </a>
          }
        </nav>

        <div class="sidebar-foot">
          <a routerLink="/" class="public-link">&larr; Public Booking Site</a>
          <button type="button" class="logout-btn" (click)="auth.logout()">Sign Out</button>
        </div>
      </aside>

      <div class="dash-main-wrap">
        <header class="dash-topbar no-print">
          <div class="topbar-left">
            <button type="button" class="sidebar-toggle" (click)="sidebarOpen.set(!sidebarOpen())" aria-label="Toggle sidebar">
              &#9776;
            </button>
            <h1>{{ title }}</h1>
          </div>
          <div class="topbar-right">
            <span class="badge badge-info">{{ auth.role() }}</span>
            <span class="user-name">{{ auth.currentUser()?.fullName }}</span>
          </div>
        </header>

        <main id="content" class="dash-content">
          <ng-content />
        </main>
      </div>
    </div>
  `,
  styles: [`
    .dash-layout {
      display: grid;
      grid-template-columns: 260px minmax(0, 1fr);
      min-block-size: 100dvh;
      background: var(--bb-bg);
    }
    .dash-sidebar {
      background: var(--bb-navy-950);
      color: #e2e8f0;
      display: flex;
      flex-direction: column;
      padding: 1.25rem 1rem;
      position: sticky;
      inset-block-start: 0;
      block-size: 100dvh;
    }
    .sidebar-head {
      padding-block-end: 1.25rem;
      border-block-end: 1px solid rgba(255, 255, 255, 0.1);
      margin-block-end: 1rem;
    }
    .sidebar-nav {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      flex: 1;
      overflow-y: auto;
    }
    .sidebar-nav a {
      display: flex;
      align-items: center;
      gap: 0.7rem;
      padding: 0.7rem 0.85rem;
      border-radius: 10px;
      font-size: 0.9rem;
      font-weight: 500;
      color: #cbd5e1;
      transition: background-color 0.15s ease, color 0.15s ease;
    }
    .sidebar-nav a:hover {
      background: rgba(255, 255, 255, 0.08);
      color: #ffffff;
    }
    .sidebar-nav a.active {
      background: linear-gradient(135deg, #1d6fe8, #2563eb);
      color: #ffffff;
      font-weight: 600;
    }
    .sidebar-foot {
      padding-block-start: 1rem;
      border-block-start: 1px solid rgba(255, 255, 255, 0.1);
      display: flex;
      flex-direction: column;
      gap: 0.6rem;
    }
    .public-link {
      font-size: 0.85rem;
      color: #93c5fd;
      padding: 0.35rem 0.5rem;
    }
    .logout-btn {
      min-block-size: 40px;
      border-radius: 8px;
      border: 1px solid rgba(255, 255, 255, 0.2);
      background: transparent;
      color: #fca5a5;
      font-weight: 600;
      cursor: pointer;
    }
    .dash-topbar {
      background: #ffffff;
      border-block-end: 1px solid var(--bb-slate-200);
      padding: 0.85rem 1.5rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      position: sticky;
      inset-block-start: 0;
      z-index: 40;
    }
    .topbar-left { display: flex; align-items: center; gap: 0.75rem; }
    .topbar-left h1 { font-size: 1.2rem; }
    .topbar-right { display: flex; align-items: center; gap: 0.65rem; }
    .user-name { font-size: 0.875rem; font-weight: 600; color: var(--bb-slate-700); }
    .sidebar-toggle {
      display: none;
      min-block-size: 40px;
      min-inline-size: 40px;
      border-radius: 8px;
      border: 1px solid var(--bb-slate-300);
      background: #fff;
      font-size: 1.1rem;
      cursor: pointer;
    }
    .dash-content {
      padding: 1.5rem;
      max-inline-size: 1400px;
    }
    @media (max-width: 960px) {
      .dash-layout { grid-template-columns: 1fr; }
      .sidebar-toggle { display: inline-flex; align-items: center; justify-content: center; }
      .dash-sidebar {
        display: none;
        position: fixed;
        inset-block: 0;
        inset-inline-start: 0;
        z-index: 200;
        inline-size: 260px;
      }
      .dash-sidebar.open { display: flex; }
      .dash-content { padding: 1rem; }
    }
  `]
})
export class DashboardShellComponent {
  readonly auth = inject(AuthService);
  @Input() title = 'Dashboard';
  @Input() navItems: NavItem[] = [];
  readonly sidebarOpen = signal(false);
}
