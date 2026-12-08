import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="auth-card">
      <h1>Create Organization</h1>
      <p class="muted">Set up an isolated knowledge base and public AI assistant.</p>

      @if (error()) {
        <div class="error-banner">{{ error() }}</div>
      }

      <form (ngSubmit)="onSubmit()">
        <label for="name">Organization Name</label>
        <input id="name" type="text" [(ngModel)]="name" name="name" required placeholder="Northstar University" />

        <label for="email">Admin Email</label>
        <input id="email" type="email" [(ngModel)]="email" name="email" required placeholder="admin@northstar.edu" />

        <label for="password">Password (min 6 characters)</label>
        <input id="password" type="password" [(ngModel)]="password" name="password" required placeholder="••••••" />

        <button type="submit" [disabled]="loading()">
          {{ loading() ? 'Creating account...' : 'Register Organization' }}
        </button>
      </form>

      <p class="muted" style="margin-top: 16px;">
        Already registered? <a routerLink="/login">Log in</a>
      </p>
    </div>
  `,
})
export class RegisterComponent {
  private api = inject(ApiService);
  private router = inject(Router);

  name = '';
  email = '';
  password = '';
  loading = signal(false);
  error = signal('');

  onSubmit(): void {
    this.error.set('');
    if (this.name.trim().length < 2) {
      this.error.set('Organization name must be at least 2 characters.');
      return;
    }
    if (!this.email.trim().includes('@')) {
      this.error.set('Please enter a valid email address.');
      return;
    }
    if (this.password.length < 6) {
      this.error.set('Password must be at least 6 characters.');
      return;
    }

    this.loading.set(true);
    this.api.register(this.name.trim(), this.email.trim(), this.password).subscribe({
      next: (res) => {
        this.api.setToken(res.token);
        this.loading.set(false);
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.error || 'Registration failed. Please try again.');
      },
    });
  }
}
