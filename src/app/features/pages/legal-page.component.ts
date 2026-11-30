import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { NavbarComponent } from '../../layout/navbar/navbar.component';
import { FooterComponent } from '../../layout/footer/footer.component';

@Component({
  selector: 'app-legal-page',
  standalone: true,
  imports: [NavbarComponent, FooterComponent],
  template: `
    <app-navbar />
    <main id="content" class="container legal-wrap">
      <article class="card legal-card">
        @switch (pageType) {
          @case ('privacy') {
            <h1>Privacy Policy</h1>
            <p class="updated">Last updated: November 2026</p>
            <p>BusBuddy collects only the customer account and passenger fields required to reserve seats, issue PNR tickets, process gateway payments, and send transactional journey notifications.</p>
            <h2>Data Protection &amp; Credentials</h2>
            <ul>
              <li>Passwords are stored strictly using BCrypt hashing and never logged or exposed in plain text.</li>
              <li>Payment card numbers, CVVs, banking passwords, and UPI PINs are never collected or stored by BusBuddy servers.</li>
              <li>Database credentials, SMTP passwords, and gateway secrets stay isolated in backend environment variables.</li>
            </ul>
          }
          @case ('terms') {
            <h1>Terms &amp; Conditions</h1>
            <p class="updated">Last updated: November 2026</p>
            <p>BusBuddy operates as an intercity travel booking and fleet operations platform connecting passengers with State RTC timetables, partner listings, and registered bus operators.</p>
            <ul>
              <li>Tickets booked on operator-hosted partners are governed by the respective operator's boarding and cancellation terms.</li>
              <li>Seat reservations are protected via atomic PostgreSQL row-level locking to prevent duplicate bookings.</li>
              <li>Manual UPI submissions remain in Pending Verification status until confirmed by an authorized operator or staff reviewer.</li>
            </ul>
          }
          @case ('cancellation') {
            <h1>Cancellation Policy</h1>
            <p class="updated">Last updated: November 2026</p>
            <ul>
              <li>Upcoming <strong>CONFIRMED</strong>, <strong>PENDING</strong>, or <strong>PENDING_VERIFICATION</strong> bookings may be cancelled directly from <em>My Bookings</em> before trip completion.</li>
              <li>Seats are immediately released back into live inventory upon cancellation.</li>
              <li>Operator-specific cut-off windows (typically 2–6 hours before departure) apply for commercial partner schedules.</li>
            </ul>
          }
          @default {
            <h1>Refund Policy</h1>
            <p class="updated">Last updated: November 2026</p>
            <ul>
              <li>Eligible cancellations on paid bookings create a traceable refund request in PostgreSQL and notify the passenger via email/in-app status updates.</li>
              <li>Gateway refunds (Razorpay) revert to the original payment source within 5–7 working days after approval.</li>
              <li>Verified manual UPI refunds are processed by the operator finance team with a visible status tracker under your Customer Dashboard.</li>
            </ul>
          }
        }
      </article>
    </main>
    <app-footer />
  `,
  styles: [`
    .legal-wrap { padding-block: 2.5rem; }
    .legal-card { padding: 2rem; max-inline-size: 860px; margin-inline: auto; }
    .updated { color: var(--bb-slate-500); font-size: 0.875rem; margin-block: 0.35rem 1.25rem; }
    h2 { font-size: 1.15rem; margin-block: 1.35rem 0.5rem; }
    ul { padding-inline-start: 1.25rem; display: flex; flex-direction: column; gap: 0.5rem; color: var(--bb-slate-700); }
  `]
})
export class LegalPageComponent {
  private readonly route = inject(ActivatedRoute);
  readonly pageType = this.route.snapshot.data['page'] || 'privacy';
}
