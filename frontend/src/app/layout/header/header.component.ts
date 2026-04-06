import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule],
  template: `
    <header class="app-header">
      <div class="header-left">
        <span class="material-symbols-outlined search-icon">search</span>
        <input type="text" class="global-search" placeholder="Search records, policies, or ask AI..." />
      </div>
      <div class="header-right">
        <button class="header-btn" title="Notifications">
          <span class="material-symbols-outlined">notifications</span>
          <span class="notif-dot"></span>
        </button>
        <button class="header-btn" title="Settings">
          <span class="material-symbols-outlined">settings</span>
        </button>
        <div class="user-avatar" (click)="auth.logout()">
          <span>{{ initials }}</span>
        </div>
      </div>
    </header>
  `,
  styles: [`
    .app-header {
      height: 56px;
      min-height: 56px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 32px;
      background: var(--surface-lowest);
      border-bottom: 1px solid rgba(198, 198, 205, 0.2);
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 8px;
      flex: 1;
      max-width: 480px;
    }

    .search-icon {
      color: var(--outline);
      font-size: 20px;
    }

    .global-search {
      border: none;
      background: transparent;
      font-size: 13.5px;
      color: var(--on-surface);
      outline: none;
      width: 100%;
      font-family: var(--font-body);
      &::placeholder { color: var(--outline-variant); }
    }

    .header-right {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .header-btn {
      width: 36px;
      height: 36px;
      border: none;
      background: transparent;
      border-radius: 8px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      transition: background 0.15s;
      .material-symbols-outlined { font-size: 20px; color: var(--on-surface-variant); }
      &:hover { background: var(--surface-low); }
    }

    .notif-dot {
      position: absolute;
      top: 8px;
      right: 8px;
      width: 7px;
      height: 7px;
      background: var(--error);
      border-radius: 50%;
      border: 1.5px solid var(--surface-lowest);
    }

    .user-avatar {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      background: linear-gradient(135deg, var(--primary), var(--primary-container));
      color: white;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
      font-weight: 700;
      font-family: var(--font-headline);
      cursor: pointer;
      margin-left: 8px;
      transition: opacity 0.15s;
      &:hover { opacity: 0.85; }
    }
  `],
})
export class HeaderComponent {
  constructor(public auth: AuthService) {}

  get initials(): string {
    const user = this.auth.currentUser();
    if (!user?.name) return 'CA';
    return user.name.split(' ').map((n: string) => n[0]).join('').toUpperCase();
  }
}
