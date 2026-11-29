import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastContainerComponent } from './shared/components/toast-container.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastContainerComponent],
  template: `
    <a href="#content" class="skip-link visually-hidden">Skip to main content</a>
    <router-outlet />
    <app-toast-container />
  `
})
export class AppComponent {}
