import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NavbarComponent } from '../../layout/navbar/navbar.component';
import { FooterComponent } from '../../layout/footer/footer.component';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [ReactiveFormsModule, NavbarComponent, FooterComponent],
  template: `
    <app-navbar />
    <main id="content" class="container page-wrap">
      <div class="contact-grid">
        <div class="card panel">
          <h1>Contact BusBuddy Support</h1>
          <p class="sub">Have questions about routes, bookings, or business onboarding? Reach out to our team.</p>
          <div class="details-list">
            <div><strong>Project Author:</strong> Sahil Ganesh Ghone (Roll No. 150096725002)</div>
            <div><strong>Email:</strong> support&#64;busbuddy.demo</div>
            <div><strong>Helpline:</strong> +91 22 4000 8899 (Demo)</div>
            <div><strong>Headquarters:</strong> Mumbai, Maharashtra, India</div>
          </div>
        </div>

        <div class="card panel">
          <h2>Send a Message</h2>
          @if (submitted()) {
            <div class="badge badge-success" role="status" style="padding: 0.75rem 1rem; border-radius: 8px; display: block;">
              Thank you! Your inquiry has been logged for our support team (Demo confirmation).
            </div>
          } @else {
            <form [formGroup]="contactForm" (ngSubmit)="submit()">
              <div class="field">
                <label for="c-name">Full Name</label>
                <input id="c-name" type="text" formControlName="name" required autocomplete="name">
              </div>
              <div class="field">
                <label for="c-email">Email Address</label>
                <input id="c-email" type="email" formControlName="email" required autocomplete="email">
              </div>
              <div class="field">
                <label for="c-msg">Message</label>
                <textarea id="c-msg" rows="4" formControlName="message" required></textarea>
              </div>
              <button type="submit" class="btn btn-primary">Send Message</button>
            </form>
          }
        </div>
      </div>
    </main>
    <app-footer />
  `,
  styles: [`
    .page-wrap { padding-block: 2.5rem; }
    .contact-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1.5rem; }
    .panel { padding: 1.75rem; }
    .sub { color: var(--bb-slate-500); margin-block: 0.5rem 1.25rem; }
    .details-list { display: flex; flex-direction: column; gap: 0.75rem; font-size: 0.9375rem; color: var(--bb-slate-700); }
  `]
})
export class ContactComponent {
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  readonly submitted = signal(false);

  readonly contactForm = this.fb.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    message: ['', [Validators.required, Validators.minLength(10)]]
  });

  submit(): void {
    if (this.contactForm.invalid) {
      this.contactForm.markAllAsTouched();
      this.toast.error('Please fill in all fields (message min 10 characters).');
      return;
    }
    this.submitted.set(true);
    this.toast.success('Inquiry submitted successfully.');
  }
}
