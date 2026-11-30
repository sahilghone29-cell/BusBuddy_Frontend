import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { NavbarComponent } from '../../layout/navbar/navbar.component';
import { FooterComponent } from '../../layout/footer/footer.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, NavbarComponent, FooterComponent],
  template: `
    <app-navbar />
    <main id="content" class="container auth-wrap">
      <div class="card auth-card">
        <h1>Sign In to BusBuddy</h1>
        <p class="auth-sub">Access your bookings, staff counter desk, or admin console.</p>

        @if (errorMsg()) {
          <div class="error-banner" role="alert">{{ errorMsg() }}</div>
        }

        <form [formGroup]="form" (ngSubmit)="onSubmit()">
          <div class="field">
            <label for="login-email">Email Address</label>
            <input id="login-email" type="email" formControlName="email" required autocomplete="username" autocorrect="off" autocapitalize="none">
          </div>

          <div class="field">
            <label for="login-password">Password</label>
            <div class="pw-row">
              <input id="login-password" [type]="showPw() ? 'text' : 'password'" formControlName="password" required autocomplete="current-password">
              <button type="button" class="btn btn-secondary btn-sm" [attr.aria-pressed]="showPw()" (click)="showPw.set(!showPw())">
                {{ showPw() ? 'Hide' : 'Show' }}
              </button>
            </div>
          </div>

          <div class="auth-links">
            <a routerLink="/forgot-password">Forgot password?</a>
            <a routerLink="/register">Create customer account</a>
          </div>

          <button type="submit" class="btn btn-primary submit-btn" [disabled]="loading()">
            {{ loading() ? 'Signing in...' : 'Sign In' }}
          </button>
        </form>

        <div class="demo-box">
          <div class="demo-title">
            <span class="badge badge-demo">Demo Accounts</span>
            <small>One-click fill for project evaluation</small>
          </div>
          <div class="demo-btns">
            <button type="button" class="btn btn-secondary btn-sm" (click)="fillDemo('sahil@busbuddy.demo', 'Customer@123')">Customer Demo</button>
            <button type="button" class="btn btn-secondary btn-sm" (click)="fillDemo('staff@busbuddy.demo', 'Staff@123')">Staff Demo</button>
            <button type="button" class="btn btn-secondary btn-sm" (click)="fillDemo('admin@busbuddy.demo', 'Admin@123')">Admin Demo</button>
          </div>
        </div>
      </div>
    </main>
    <app-footer />
  `,
  styles: [`
    .auth-wrap { padding-block: 3rem; display: grid; place-items: center; }
    .auth-card { inline-size: min(100%, 460px); padding: 2rem; }
    .auth-sub { color: var(--bb-slate-500); margin-block: 0.35rem 1.5rem; font-size: 0.9375rem; }
    .pw-row { display: flex; gap: 0.5rem; align-items: center; }
    .auth-links { display: flex; justify-content: space-between; font-size: 0.85rem; color: var(--bb-blue-600); font-weight: 600; margin-block-end: 1.25rem; }
    .submit-btn { inline-size: 100%; }
    .error-banner { padding: 0.75rem 1rem; border-radius: 8px; background: var(--bb-danger-bg); color: var(--bb-danger); font-size: 0.875rem; font-weight: 600; margin-block-end: 1rem; }
    .demo-box { margin-block-start: 1.5rem; padding-block-start: 1.25rem; border-block-start: 1px solid var(--bb-slate-200); }
    .demo-title { display: flex; align-items: center; gap: 0.5rem; margin-block-end: 0.75rem; color: var(--bb-slate-500); }
    .demo-btns { display: flex; flex-wrap: wrap; gap: 0.5rem; }
  `]
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);

  readonly loading = signal(false);
  readonly showPw = signal(false);
  readonly errorMsg = signal('');

  readonly form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });

  fillDemo(email: string, password: string): void {
    this.form.patchValue({ email, password });
  }

  onSubmit(): void {
    const trimmedEmail = (this.form.value.email || '').trim().toLowerCase();
    if (trimmedEmail !== this.form.value.email) {
      this.form.patchValue({ email: trimmedEmail });
    }
    if (this.form.invalid) {
      this.errorMsg.set('Please enter a valid email and password.');
      return;
    }
    this.loading.set(true);
    this.errorMsg.set('');
    const { password } = this.form.value;
    this.auth.login(trimmedEmail, password!).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.toast.success(`Welcome back, ${res.data.user.fullName}`);
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        if (returnUrl) {
          this.router.navigateByUrl(returnUrl);
        } else if (res.data.user.role === 'ADMIN') {
          this.router.navigate(['/admin']);
        } else if (res.data.user.role === 'STAFF') {
          this.router.navigate(['/staff']);
        } else {
          this.router.navigate(['/my-bookings']);
        }
      },
      error: (err) => {
        this.loading.set(false);
        if (err?.status === 0 || err?.status === 404 || err?.status >= 500) {
          this.errorMsg.set('Unable to reach the BusBuddy backend API. Please verify the backend deployment URL and CORS configuration.');
        } else {
          this.errorMsg.set(err?.error?.message || 'Invalid email or password.');
        }
      }
    });
  }
}
