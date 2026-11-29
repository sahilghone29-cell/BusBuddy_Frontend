import { Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  template: `
    <dialog #dlg class="bb-dialog" aria-labelledby="confirm-dlg-title" (close)="onDialogClose()">
      <div class="dlg-body">
        <h1 id="confirm-dlg-title" class="dlg-title">{{ title }}</h1>
        <p class="dlg-msg">{{ message }}</p>
        <div class="dlg-actions">
          <button type="button" class="btn btn-secondary" autofocus (click)="close('cancel')">
            {{ cancelText }}
          </button>
          <button type="button" class="btn" [class.btn-danger]="destructive" [class.btn-primary]="!destructive" (click)="close('confirm')">
            {{ confirmText }}
          </button>
        </div>
      </div>
    </dialog>
  `,
  styles: [`
    .dlg-body { padding: 1.5rem; }
    .dlg-title { font-size: 1.15rem; margin-block-end: 0.5rem; }
    .dlg-msg { color: var(--bb-slate-700); margin-block-end: 1.5rem; font-size: 0.9375rem; }
    .dlg-actions { display: flex; justify-content: flex-end; gap: 0.75rem; flex-wrap: wrap; }
  `]
})
export class ConfirmDialogComponent {
  @ViewChild('dlg') dialogRef!: ElementRef<HTMLDialogElement>;

  @Input() title = 'Confirm Action';
  @Input() message = 'Are you sure you want to proceed?';
  @Input() confirmText = 'Confirm';
  @Input() cancelText = 'Cancel';
  @Input() destructive = true;

  @Output() confirmed = new EventEmitter<void>();

  open(): void {
    const dlg = this.dialogRef.nativeElement;
    dlg.returnValue = '';
    if (!dlg.open) {
      dlg.showModal();
    }
  }

  close(value: string): void {
    this.dialogRef.nativeElement.close(value);
  }

  onDialogClose(): void {
    const val = this.dialogRef.nativeElement.returnValue;
    this.dialogRef.nativeElement.returnValue = '';
    if (val === 'confirm') {
      this.confirmed.emit();
    }
  }
}
