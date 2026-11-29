import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { NavbarComponent } from '../../layout/navbar/navbar.component';
import { FooterComponent } from '../../layout/footer/footer.component';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, NavbarComponent, FooterComponent],
  template: `
    <app-navbar />
    <main id="content" class="container auth-wrap">
      <div class="card auth-card">
        <h1>Reset Password</h1>
        <p class="auth-sub">Step 1: Request a reset token. Step 2: Enter your new password.</p>

        @if (generatedToken()) {
          <div class="token-box" role="status">
            <strong>Demo Reset Token:</strong> <code>{{ generatedToken() }}</code>
            <small>In production, this token is dispatched via email.</small>
          </div>
        }

        @if (!stepTwo()) {
          <form [formGroup]="emailForm" (ngSubmit)="requestToken()">
            <div class="field">
              <label for="fp-email">Registered Email</label>
              <input id="fp-email" type="email" formControlName="email" required autocomplete="email">
            </div>
            <button type="submit" class="btn btn-primary submit-btn" [disabled]="loading()">
              {{ loading() ? 'Requesting...' : 'Generate Reset Token' }}
            </button>
          </form>
        } @else {
          <form [formGroup]="resetForm" (ngSubmit)="resetPassword()">
            <div class="field">
              <label for="rp-token">Reset Token</label>
              <input id="rp-token" type="text" formControlName="token" required>
            </div>
            <div class="field">
              <label for="rp-pw">New Password</label>
              <input id="rp-pw" type="password" formControlName="newPassword" minlength="6" required autocomplete="new-password">
            </div>
            <button type="submit" class="btn btn-primary submit-btn" [disabled]="loading()">
              {{ loading() ? 'Updating...' : 'Update Password' }}
            </button>
          </form>
        }

        <p class="bottom-link"><a routerLink="/login">&larr; Back to Sign In</a></p>
      </div>
    </main>
    <app-footer />
  `,
  styles: [`
    .auth-wrap { padding-block: 3rem; display: grid; place-items: center; }
    .auth-card { inline-size: min(100%, 460px); padding: 2rem; }
    .auth-sub { color: var(--bb-slate-500); margin-block: 0.35rem 1.5rem; font-size: 0.9375rem; }
    .submit-btn { inline-size: 100%; }
    .token-box { padding: 0.85rem 1rem; border-radius: 8px; background: #eef2ff; color: #312e81; margin-block-end: 1.25rem; display: flex; flex-direction: column; gap: 0.25rem; }
    .bottom-link { margin-block: 1.25rem 0 0; text-align: center; font-size: 0.875rem; color: var(--bb-blue-600); font-weight: 600; }
  `]
})
export class ForgotPasswordComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly loading = signal(false);
  readonly stepTwo = signal(false);
  readonly generatedToken = signal('');

  readonly emailForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]]
  });

  readonly resetForm = this.fb.group({
    token: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(6)]]
  });

  requestToken(): void {
    if (this.emailForm.invalid) return;
    this.loading.set(true);
    this.auth.forgotPassword(this.emailForm.value.email!).subscribe({
      next: (res) => {
        this.loading.set(false);
        const token = res.data?.resetToken || '';
        this.generatedToken.set(token);
        this.resetForm.patchValue({ token });
        this.stepTwo.set(true);
        this.toast.info('Reset token generated.');
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.error(err?.error?.message || 'Could not find account.');
      }
    });
  }

  resetPassword(): void {
    if (this.resetForm.invalid) return;
    this.loading.set(true);
    const v = this.resetForm.value;
    this.auth.resetPassword(v.token!, v.newPassword!).subscribe({
      next: () => {
        this.loading.set(false);
        this.toast.success('Password updated! Please sign in.');
        this.router.navigate(['/login']);
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.error(err?.error?.message || 'Password reset failed.');
      }
    });
  }
}
