import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <header class="app-header">
      <div class="header-left">
        <div class="search-wrapper">
          <span class="material-symbols-outlined search-icon">search</span>
          <input
            type="text"
            placeholder="AI Search: try 'high risk HR contracts' or 'expiring finance docs'..."
            [(ngModel)]="searchQuery"
            (keydown.enter)="onSearch()"
          />
        </div>
      </div>

      <div class="header-right">
        <div class="icon-group">
          <button class="icon-btn notif-btn" (click)="router.navigate(['/exceptions'])">
            <span class="material-symbols-outlined">notifications</span>
            <span class="notif-dot"></span>
          </button>
          <button class="icon-btn" (click)="router.navigate(['/ai-assistant'])">
            <span class="material-symbols-outlined">settings</span>
          </button>
        </div>
        <button class="compliance-btn" (click)="router.navigate(['/exceptions'])">
          <span class="material-symbols-outlined">verified_user</span>
          Compliance Alerts
        </button>
      </div>
    </header>
  `,
  styles: [`
    .app-header {
      height: 64px;
      min-height: 64px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 32px;
      position: sticky;
      top: 0;
      z-index: 40;
      background: rgba(255, 255, 255, 0.85);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border-bottom: 1px solid #f1f5f9;
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 16px;
      flex: 1;
    }

    .search-wrapper {
      position: relative;
      width: 100%;
      max-width: 448px;

      .search-icon {
        position: absolute;
        left: 12px;
        top: 50%;
        transform: translateY(-50%);
        font-size: 20px;
        color: #94a3b8;
        pointer-events: none;
      }

      input {
        width: 100%;
        background: #f2f4f6;
        border: none;
        border-radius: 9999px;
        padding: 8px 16px 8px 40px;
        font-size: 14px;
        color: #191c1e;
        outline: none;
        font-family: 'Inter', sans-serif;
        transition: box-shadow 0.15s ease;

        &::placeholder {
          color: #94a3b8;
        }

        &:focus {
          box-shadow: 0 0 0 1px #000000;
        }
      }
    }

    .header-right {
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .icon-group {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .icon-btn {
      width: 40px;
      height: 40px;
      border: none;
      background: transparent;
      border-radius: 50%;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      transition: color 0.15s ease;

      .material-symbols-outlined {
        font-size: 22px;
        color: #64748b;
      }

      &:hover .material-symbols-outlined {
        color: #020617;
      }
    }

    .notif-btn .notif-dot {
      position: absolute;
      top: 8px;
      right: 8px;
      width: 8px;
      height: 8px;
      background: #ba1a1a;
      border-radius: 50%;
      border: 2px solid #ffffff;
    }

    .compliance-btn {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      background: #000000;
      color: #ffffff;
      border: none;
      border-radius: 12px;
      font-size: 12px;
      font-weight: 700;
      font-family: 'Inter', sans-serif;
      cursor: pointer;
      transition: all 0.15s ease;

      .material-symbols-outlined {
        font-size: 18px;
      }

      &:hover {
        background: #111c2d;
      }
    }
  `],
})
export class HeaderComponent {
  searchQuery = '';

  constructor(public auth: AuthService, public router: Router, private api: ApiService) {}

  onSearch(): void {
    if (!this.searchQuery.trim()) return;
    this.router.navigate(['/retention-review'], { queryParams: { aiSearch: this.searchQuery } });
    this.searchQuery = '';
  }
}
