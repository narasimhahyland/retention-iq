import { Injectable, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private tokenSignal = signal<string | null>(localStorage.getItem('riq_token'));
  private userSignal = signal<any>(JSON.parse(localStorage.getItem('riq_user') || 'null'));

  isAuthenticated = computed(() => !!this.tokenSignal());
  currentUser = computed(() => this.userSignal());
  token = computed(() => this.tokenSignal());

  constructor(private api: ApiService, private router: Router) {}

  login(email: string, password: string): void {
    this.api.login(email, password).subscribe({
      next: (res) => {
        localStorage.setItem('riq_token', res.token);
        localStorage.setItem('riq_user', JSON.stringify(res.user));
        this.tokenSignal.set(res.token);
        this.userSignal.set(res.user);
        this.router.navigate(['/dashboard']);
      },
      error: () => {
        alert('Invalid credentials. Use admin@retentioniq.com / admin123');
      },
    });
  }

  logout(): void {
    localStorage.removeItem('riq_token');
    localStorage.removeItem('riq_user');
    this.tokenSignal.set(null);
    this.userSignal.set(null);
    this.router.navigate(['/login']);
  }
}
