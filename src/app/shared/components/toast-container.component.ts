import { Component, inject } from '@angular/core';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  template: `
    <div class="toast-stack no-print" aria-live="polite" aria-atomic="true">
      @for (toast of toastService.toasts(); track toast.id) {
        <div class="toast" [class]="'toast toast-' + toast.type" role="status">
          <span>{{ toast.text }}</span>
          <button type="button" class="toast-close" (click)="toastService.dismiss(toast.id)" aria-label="Dismiss notification">
            &times;
          </button>
        </div>
      }
    </div>
  `,
  styles: [`
    .toast-stack {
      position: fixed;
      inset-block-end: 1.25rem;
      inset-inline-end: 1.25rem;
      z-index: 9000;
      display: flex;
      flex-direction: column;
      gap: 0.6rem;
      max-inline-size: min(92dvw, 380px);
    }
    .toast {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      padding: 0.85rem 1rem;
      border-radius: 10px;
      font-size: 0.875rem;
      font-weight: 500;
      box-shadow: var(--bb-shadow-lg);
      color: #ffffff;
    }
    .toast-success { background: #14532d; border-inline-start: 4px solid #22c55e; }
    .toast-error   { background: #7f1d1d; border-inline-start: 4px solid #ef4444; }
    .toast-info    { background: var(--bb-navy-900); border-inline-start: 4px solid #38bdf8; }
    .toast-close {
      background: transparent;
      border: 0;
      color: #ffffff;
      font-size: 1.25rem;
      line-height: 1;
      cursor: pointer;
      min-inline-size: 28px;
      min-block-size: 28px;
    }
  `]
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);
}
