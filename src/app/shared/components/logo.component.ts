import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-logo',
  standalone: true,
  template: `
    <span class="bb-logo" [class.light]="light">
      <svg aria-hidden="true" viewBox="0 0 40 40" width="36" height="36" fill="none">
        <rect width="40" height="40" rx="11" fill="url(#bbGrad)"/>
        <path d="M10 15C10 12.7909 11.7909 11 14 11H26C28.2091 11 30 12.7909 30 15V24.5C30 25.8807 28.8807 27 27.5 27H12.5C11.1193 27 10 25.8807 10 24.5V15Z" fill="#FFFFFF"/>
        <rect x="12.5" y="14" width="15" height="6.5" rx="1.8" fill="#1D6FE8"/>
        <circle cx="14.5" cy="24" r="1.6" fill="#0F294A"/>
        <circle cx="25.5" cy="24" r="1.6" fill="#0F294A"/>
        <path d="M13 27V29.5M27 27V29.5" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
        <defs>
          <linearGradient id="bbGrad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop stop-color="#0F294A"/>
            <stop offset="1" stop-color="#1D6FE8"/>
          </linearGradient>
        </defs>
      </svg>
      <span class="bb-wordmark">
        <strong>BusBuddy</strong>
        @if (showTagline) {
          <small>Travel &amp; Fleet Platform</small>
        }
      </span>
    </span>
  `,
  styles: [`
    .bb-logo {
      display: inline-flex;
      align-items: center;
      gap: 0.65rem;
      color: var(--bb-navy-900);
    }
    .bb-logo.light {
      color: #ffffff;
    }
    .bb-wordmark {
      display: flex;
      flex-direction: column;
      line-height: 1.1;
    }
    .bb-wordmark strong {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 1.2rem;
      font-weight: 800;
      letter-spacing: -0.02em;
    }
    .bb-wordmark small {
      font-size: 0.68rem;
      font-weight: 500;
      opacity: 0.78;
    }
  `]
})
export class LogoComponent {
  @Input() light = false;
  @Input() showTagline = true;
}
