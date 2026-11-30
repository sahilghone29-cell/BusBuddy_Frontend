import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { LogoComponent } from '../../shared/components/logo.component';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, LogoComponent],
  template: `
    <header class="site-header no-print">
      <div class="container header-inner">
        <a routerLink="/" class="brand-link" aria-label="BusBuddy Home">
          <app-logo />
        </a>

        <nav class="site-nav" aria-label="Primary">
          <button
            type="button"
            class="menu-toggle"
            [attr.aria-expanded]="mobileOpen()"
            aria-controls="primary-nav-list"
            (click)="mobileOpen.set(!mobileOpen())"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M4 6h16M4 12h16M4 18h16"/>
            </svg>
            <span>Menu</span>
          </button>

          <ul id="primary-nav-list" class="nav-list" [class.open]="mobileOpen()" (click)="mobileOpen.set(false)">
            <li><a routerLink="/" routerLinkActive="is-current" [routerLinkActiveOptions]="{ exact: true }">Home</a></li>
            <li><a routerLink="/search" routerLinkActive="is-current">Search Buses</a></li>
            <li><a routerLink="/my-bookings" routerLinkActive="is-current">My Bookings</a></li>
            <li><a routerLink="/about" routerLinkActive="is-current">About Us</a></li>
            <li><a routerLink="/contact" routerLinkActive="is-current">Contact Us</a></li>

            @if (!auth.isLoggedIn()) {
              <li class="nav-divider"></li>
              <li><a routerLink="/login" routerLinkActive="is-current" class="nav-btn-outline">Login</a></li>
              <li><a routerLink="/register" routerLinkActive="is-current" class="nav-btn-solid">Register</a></li>
            } @else {
              <li class="nav-divider"></li>
              @if (auth.isAdmin()) {
                <li><a routerLink="/admin" routerLinkActive="is-current" class="nav-role-pill">Admin Console</a></li>
              } @else if (auth.isStaff()) {
                <li><a routerLink="/staff" routerLinkActive="is-current" class="nav-role-pill">Staff Desk</a></li>
              }
              <li class="user-chip">
                <span>{{ auth.currentUser()?.fullName?.split(' ')?.[0] }} ({{ auth.role() }})</span>
              </li>
              <li>
                <button type="button" class="nav-logout-btn" (click)="auth.logout()">Logout</button>
              </li>
            }
          </ul>
        </nav>
      </div>
    </header>
  `,
  styles: [`
    .site-header {
      position: sticky;
      inset-block-start: 0.75rem;
      z-index: 100;
      margin-inline: auto;
      inline-size: min(1240px, 100% - 1.5rem);
      background: rgba(255, 255, 255, 0.76);
      backdrop-filter: blur(20px) saturate(165%);
      border: 1px solid rgba(255, 255, 255, 0.85);
      border-radius: 999px;
      box-shadow: 0 10px 30px rgba(15, 41, 74, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.9);
      margin-block-start: 0.65rem;
    }
    .header-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      min-block-size: 64px;
      padding-inline: 1.25rem;
      gap: 1rem;
    }
    .menu-toggle {
      display: none;
      align-items: center;
      gap: 0.4rem;
      min-block-size: 44px;
      padding: 0.5rem 0.85rem;
      border-radius: 8px;
      border: 1px solid var(--bb-slate-300);
      background: #fff;
      color: var(--bb-navy-900);
      font-weight: 600;
      cursor: pointer;
    }
    .nav-list {
      display: flex;
      align-items: center;
      gap: 0.35rem;
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .nav-list a {
      display: inline-flex;
      align-items: center;
      min-block-size: 38px;
      padding: 0.4rem 0.85rem;
      border-radius: 999px;
      font-size: 0.885rem;
      font-weight: 500;
      color: var(--bb-slate-700);
      border: 1px solid transparent;
      transition: color 0.15s ease, background-color 0.15s ease, scale 150ms ease-out;
    }
    .nav-list a:active {
      scale: 0.97;
    }
    .nav-list a:hover {
      background: rgba(255, 255, 255, 0.85);
      color: var(--bb-navy-900);
    }
    .nav-list a.is-current {
      color: var(--bb-navy-900);
      font-weight: 700;
      background: rgba(232, 241, 254, 0.9);
      border-color: rgba(43, 130, 246, 0.25);
    }
    .nav-divider {
      inline-size: 1px;
      block-size: 24px;
      background: var(--bb-slate-200);
      margin-inline: 0.35rem;
    }
    .nav-btn-outline {
      border: 1px solid var(--bb-slate-300) !important;
      color: var(--bb-navy-900) !important;
    }
    .nav-btn-solid {
      background: linear-gradient(135deg, var(--bb-navy-900), var(--bb-blue-600)) !important;
      color: #ffffff !important;
      font-weight: 600 !important;
    }
    .nav-role-pill {
      background: var(--bb-blue-100) !important;
      color: var(--bb-navy-900) !important;
      font-weight: 700 !important;
    }
    .user-chip {
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--bb-slate-500);
      padding-inline: 0.4rem;
    }
    .nav-logout-btn {
      min-block-size: 38px;
      padding: 0.35rem 0.8rem;
      border-radius: 8px;
      border: 1px solid var(--bb-slate-300);
      background: #fff;
      color: var(--bb-danger);
      font-weight: 600;
      font-size: 0.85rem;
      cursor: pointer;
    }
    @media (max-width: 960px) {
      .site-header {
        inset-block-start: 0;
        inline-size: 100%;
        border-radius: 0;
        margin-block-start: 0;
      }
      .header-inner { padding-inline: 1rem; }
      .menu-toggle { display: inline-flex; }
      .nav-list {
        display: none;
        position: absolute;
        inset-block-start: 66px;
        inset-inline: 0.75rem;
        border-radius: 16px;
        flex-direction: column;
        align-items: stretch;
        background: rgba(255, 255, 255, 0.96);
        backdrop-filter: blur(18px);
        padding: 1rem;
        border: 1px solid var(--bb-slate-200);
        box-shadow: var(--bb-shadow-md);
      }
      .nav-list.open { display: flex; }
      .nav-divider { display: none; }
    }
  `]
})
export class NavbarComponent {
  readonly auth = inject(AuthService);
  readonly mobileOpen = signal(false);
}
