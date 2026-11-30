import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { NavbarComponent } from '../../layout/navbar/navbar.component';
import { FooterComponent } from '../../layout/footer/footer.component';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, NavbarComponent, FooterComponent],
  template: `
    <app-navbar />
    <main id="content" class="container auth-wrap">
      <div class="card auth-card">
        <h1>Create Customer Account</h1>
        <p class="auth-sub">Register once for instant seat booking, PNR tracking, and ticket downloads.</p>

        @if (errorMsg()) {
          <div class="error-banner" role="alert">{{ errorMsg() }}</div>
        }

        <form [formGroup]="form" (ngSubmit)="onSubmit()">
          <div class="field">
            <label for="reg-name">Full Name</label>
            <input id="reg-name" type="text" formControlName="fullName" required autocomplete="name">
          </div>
          <div class="field">
            <label for="reg-email">Email Address</label>
            <span class="hint">Format: you&#64;example.com</span>
            <input id="reg-email" type="email" formControlName="email" required autocomplete="email">
          </div>
          <div class="field">
            <label for="reg-phone">Phone Number</label>
            <span class="hint">10 to 15 digits (e.g. +919820011223)</span>
            <input id="reg-phone" type="tel" formControlName="phone" required autocomplete="tel">
          </div>
          <div class="field">
            <label for="reg-city">City (Optional)</label>
            <input id="reg-city" type="text" formControlName="city" autocomplete="address-level2">
          </div>
          <div class="field">
            <label for="reg-pw">Password</label>
            <span class="hint">Minimum 6 characters</span>
            <input id="reg-pw" type="password" formControlName="password" minlength="6" required autocomplete="new-password">
          </div>
          <button type="submit" class="btn btn-primary submit-btn" [disabled]="loading()">
            {{ loading() ? 'Creating account...' : 'Register & Continue' }}
          </button>
        </form>

        <p class="bottom-link">Already registered? <a routerLink="/login">Sign in here</a></p>
      </div>
    </main>
    <app-footer />
  `,
  styles: [`
    .auth-wrap { padding-block: 3rem; display: grid; place-items: center; }
    .auth-card { inline-size: min(100%, 480px); padding: 2rem; }
    .auth-sub { color: var(--bb-slate-500); margin-block: 0.35rem 1.5rem; font-size: 0.9375rem; }
    .submit-btn { inline-size: 100%; margin-block-start: 0.5rem; }
    .error-banner { padding: 0.75rem 1rem; border-radius: 8px; background: var(--bb-danger-bg); color: var(--bb-danger); font-size: 0.875rem; font-weight: 600; margin-block-end: 1rem; }
    .bottom-link { margin-block: 1.25rem 0 0; text-align: center; font-size: 0.875rem; color: var(--bb-slate-700); }
    .bottom-link a { color: var(--bb-blue-600); font-weight: 600; }
  `]
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly loading = signal(false);
  readonly errorMsg = signal('');

  readonly form = this.fb.group({
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.pattern(/^[0-9+\-\s]{10,15}$/)]],
    city: [''],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  onSubmit(): void {
    const trimmedEmail = (this.form.value.email || '').trim().toLowerCase();
    const trimmedName = (this.form.value.fullName || '').trim();
    const trimmedPhone = (this.form.value.phone || '').trim();
    this.form.patchValue({ email: trimmedEmail, fullName: trimmedName, phone: trimmedPhone });

    if (this.form.invalid) {
      this.errorMsg.set('Please verify all fields (valid email, 10-15 digit phone, min 6-char password).');
      return;
    }
    this.loading.set(true);
    this.errorMsg.set('');
    const v = this.form.value;
    this.auth.register({
      fullName: trimmedName,
      email: trimmedEmail,
      phone: trimmedPhone,
      city: v.city?.trim() || undefined,
      password: v.password!
    }).subscribe({
      next: () => {
        this.loading.set(false);
        this.toast.success('Account created successfully!');
        this.router.navigate(['/search']);
      },
      error: (err) => {
        this.loading.set(false);
        if (err?.status === 0 || err?.status === 404 || err?.status >= 500) {
          this.errorMsg.set('Unable to reach the BusBuddy backend API. Please verify backend deployment and CORS settings.');
        } else {
          this.errorMsg.set(err?.error?.message || 'Registration failed.');
        }
      }
    });
  }
}
