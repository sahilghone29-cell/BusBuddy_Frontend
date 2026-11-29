import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NavbarComponent } from '../../layout/navbar/navbar.component';
import { FooterComponent } from '../../layout/footer/footer.component';

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [RouterLink, NavbarComponent, FooterComponent],
  template: `
    <app-navbar />
    <main id="content" class="container page-wrap">
      <div class="card hero-about">
        <span class="badge badge-info">About BusBuddy</span>
        <h1>Commercial-Grade Bus Booking &amp; Fleet Operations</h1>
        <p>
          BusBuddy is a centralized travel and bus business management platform connecting passengers, counter staff, and fleet administrators on a unified Angular + Java Spring Boot + PostgreSQL architecture.
        </p>
      </div>

      <div class="about-grid">
        <article class="card info-card">
          <h2>For Passengers</h2>
          <p>Search verified routes, inspect interactive lower/upper deck seat layouts, review OpenStreetMap corridor stops, and download QR-enabled digital tickets.</p>
        </article>
        <article class="card info-card">
          <h2>For Travel Staff</h2>
          <p>Register walk-in passengers, verify real-time seat availability, book counter tickets, and look up PNR records with role-scoped permissions.</p>
        </article>
        <article class="card info-card">
          <h2>For Business Admins</h2>
          <p>Manage fleet inventory, enforce non-overlapping bus schedules, monitor PostgreSQL-backed KPI dashboards, and export CSV revenue reports.</p>
        </article>
      </div>

      <div class="card cta-box">
        <div>
          <h2>Ready to explore available routes?</h2>
          <p>Browse our seeded Indian intercity network or test the role-based management portals.</p>
        </div>
        <a routerLink="/search" class="btn btn-primary">Search Buses Now</a>
      </div>
    </main>
    <app-footer />
  `,
  styles: [`
    .page-wrap { padding-block: 2.5rem; display: flex; flex-direction: column; gap: 1.5rem; }
    .hero-about { padding: 2rem; }
    .hero-about h1 { margin-block: 0.65rem; font-size: 2rem; }
    .hero-about p { max-inline-size: 70ch; color: var(--bb-slate-700); margin: 0; }
    .about-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 1.25rem; }
    .info-card { padding: 1.5rem; }
    .info-card h2 { font-size: 1.15rem; margin-block-end: 0.5rem; }
    .info-card p { margin: 0; color: var(--bb-slate-700); font-size: 0.925rem; }
    .cta-box { padding: 1.75rem; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; background: var(--bb-blue-50); }
    .cta-box p { margin: 0.25rem 0 0; color: var(--bb-slate-700); }
  `]
})
export class AboutComponent {}
