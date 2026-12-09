import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="auth-card">
      <h1>Organization Login</h1>
      <p class="muted">Sign in to manage your PDF knowledge base and assistant embed.</p>

      @if (error()) {
        <div class="error-banner">{{ error() }}</div>
      }

      <form (ngSubmit)="onSubmit()">
        <label for="email">Work Email</label>
        <input id="email" type="email" [(ngModel)]="email" name="email" required placeholder="admin@org.com" />

        <label for="password">Password</label>
        <input id="password" type="password" [(ngModel)]="password" name="password" required placeholder="••••••" />

        <button type="submit" [disabled]="loading()">
          {{ loading() ? 'Signing in...' : 'Log In' }}
        </button>
      </form>

      <p class="muted" style="margin-top: 16px;">
        New organization? <a routerLink="/register">Create an account</a>
      </p>
      <div style="margin-top: 14px; padding-top: 12px; border-top: 1px solid #e2e8f0; text-align: center;">
        <a routerLink="/workflow" style="font-weight: 600; font-size: 0.88rem;">
          View System Flowchart &rarr;
        </a>
      </div>
    </div>
  `,
})
export class LoginComponent {
  private api = inject(ApiService);
  private router = inject(Router);

  email = '';
  password = '';
  loading = signal(false);
  error = signal('');

  onSubmit(): void {
    this.error.set('');
    if (!this.email.trim() || !this.password) {
      this.error.set('Please enter both email and password.');
      return;
    }

    this.loading.set(true);
    this.api.login(this.email.trim(), this.password).subscribe({
      next: (res) => {
        this.api.setToken(res.token);
        this.loading.set(false);
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.error || 'Login failed. Please check your credentials.');
      },
    });
  }
}
