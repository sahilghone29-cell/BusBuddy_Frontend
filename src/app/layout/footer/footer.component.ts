import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LogoComponent } from '../../shared/components/logo.component';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink, LogoComponent],
  template: `
    <footer class="site-footer no-print">
      <div class="container footer-grid">
        <div>
          <app-logo [light]="true" />
          <p class="footer-desc">
            All-India intercity bus booking, State RTC timetable discovery, and fleet operations powered by Angular, Spring Boot &amp; PostgreSQL.
          </p>
        </div>

        <div>
          <h3>Quick Navigation</h3>
          <ul>
            <li><a routerLink="/">Home</a></li>
            <li><a routerLink="/search">Search Buses</a></li>
            <li><a routerLink="/my-bookings">My Bookings</a></li>
            <li><a routerLink="/about">About BusBuddy</a></li>
            <li><a routerLink="/contact">Contact Us</a></li>
          </ul>
        </div>

        <div>
          <h3>Legal &amp; Portals</h3>
          <ul>
            <li><a routerLink="/privacy-policy">Privacy Policy</a></li>
            <li><a routerLink="/terms">Terms &amp; Conditions</a></li>
            <li><a routerLink="/cancellation-policy">Cancellation Policy</a></li>
            <li><a routerLink="/refund-policy">Refund Policy</a></li>
            <li><a routerLink="/admin">Admin Business Console</a></li>
            <li><a routerLink="/staff">Staff Counter Desk</a></li>
          </ul>
        </div>

        <div>
          <h3>Contact &amp; Operations</h3>
          <p class="contact-item">BusBuddy Travel Systems</p>
          <p class="contact-item">Prepared by: Sahil Ganesh Ghone</p>
          <p class="contact-item">Support: support&#64;busbuddy.app</p>
        </div>
      </div>

      <div class="footer-bottom">
        <div class="container bottom-inner">
          <span>&copy; 2026 BusBuddy Travel &amp; Bus Business Management System.</span>
          <span>Architecture: Angular &rarr; Spring Boot REST API &rarr; PostgreSQL</span>
        </div>
      </div>
    </footer>
  `,
  styles: [`
    .site-footer {
      background: var(--bb-navy-950);
      color: #cbd5e1;
      margin-block-start: 4rem;
      padding-block-start: 3rem;
    }
    .footer-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 2rem;
      padding-block-end: 2.5rem;
    }
    .footer-desc {
      margin-block: 0.85rem 1rem;
      font-size: 0.875rem;
      color: #94a3b8;
    }
    h3 {
      color: #ffffff;
      font-size: 0.95rem;
      margin-block-end: 0.85rem;
    }
    ul {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
      font-size: 0.875rem;
    }
    ul a:hover {
      color: #60a5fa;
      text-decoration: underline;
    }
    .contact-item {
      margin: 0 0 0.4rem;
      font-size: 0.875rem;
      color: #94a3b8;
    }
    .footer-bottom {
      border-block-start: 1px solid rgba(255, 255, 255, 0.1);
      padding-block: 1rem;
      font-size: 0.8rem;
      color: #94a3b8;
    }
    .bottom-inner {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 0.75rem;
    }
  `]
})
export class FooterComponent {}
