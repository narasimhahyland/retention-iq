import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <aside class="sidebar">
      <div class="brand">
        <div class="brand-icon">
          <span class="material-symbols-outlined">inventory_2</span>
        </div>
        <div>
          <h1 class="brand-name">RetentionIQ</h1>
          <p class="brand-tag">Enterprise Records</p>
        </div>
      </div>

      <nav class="nav-items">
        @for (item of navItems; track item.path) {
          <a class="nav-item" [routerLink]="item.path" routerLinkActive="active">
            <span class="material-symbols-outlined nav-icon">{{ item.icon }}</span>
            <span class="nav-label">{{ item.label }}</span>
          </a>
        }
      </nav>

      <div class="user-section">
        <div class="user-profile">
          <div class="user-avatar">
            <span class="material-symbols-outlined">person</span>
          </div>
          <div class="user-info">
            <p class="user-name">Compliance Lead</p>
            <p class="user-role">Admin Access</p>
          </div>
        </div>
      </div>
    </aside>
  `,
  styles: [`
    .sidebar {
      width: 256px;
      min-width: 256px;
      height: 100vh;
      position: fixed;
      left: 0;
      top: 0;
      background: #f8fafc;
      display: flex;
      flex-direction: column;
      padding: 24px 16px;
      z-index: 50;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 0 8px;
      margin-bottom: 40px;
    }

    .brand-icon {
      width: 32px;
      height: 32px;
      background: #000000;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;

      .material-symbols-outlined {
        color: #ffffff;
        font-size: 16px;
      }
    }

    .brand-name {
      font-family: 'Manrope', sans-serif;
      font-weight: 700;
      font-size: 20px;
      color: #020617;
      letter-spacing: -0.025em;
      line-height: 1.2;
      margin: 0;
    }

    .brand-tag {
      font-size: 10px;
      color: #64748b;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      margin: 0;
    }

    .nav-items {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .nav-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 12px;
      border-radius: 8px;
      color: #64748b;
      text-decoration: none;
      font-size: 14px;
      font-weight: 400;
      transition: all 0.15s ease;
      border-right: 2px solid transparent;

      .nav-icon {
        font-size: 20px;
      }

      &:hover {
        background: rgba(226, 232, 240, 0.5);
      }

      &.active {
        color: #020617;
        font-weight: 600;
        background: rgba(226, 232, 240, 0.5);
        border-right-color: #020617;
        opacity: 0.8;

        .nav-icon {
          color: #020617;
        }
      }
    }

    .user-section {
      padding-top: 24px;
      border-top: 1px solid #e2e8f0;
    }

    .user-profile {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 8px 12px;
    }

    .user-avatar {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: #e0e3e5;
      display: flex;
      align-items: center;
      justify-content: center;

      .material-symbols-outlined {
        font-size: 18px;
        color: #64748b;
      }
    }

    .user-info {
      overflow: hidden;
    }

    .user-name {
      font-size: 12px;
      font-weight: 700;
      color: #020617;
      margin: 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .user-role {
      font-size: 10px;
      color: #64748b;
      margin: 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  `],
})
export class SidebarComponent {
  constructor(public auth: AuthService) {}

  navItems = [
    { path: '/dashboard', icon: 'dashboard', label: 'Dashboard' },
    { path: '/retention-review', icon: 'inventory_2', label: 'Records Workbench' },
    { path: '/policies', icon: 'policy', label: 'Policy Explorer' },
    { path: '/exceptions', icon: 'warning', label: 'Exceptions' },
    { path: '/ai-assistant', icon: 'smart_toy', label: 'AI Assistant' },
    { path: '/intake-scan', icon: 'document_scanner', label: 'Intake Scan' },
  ];
}
