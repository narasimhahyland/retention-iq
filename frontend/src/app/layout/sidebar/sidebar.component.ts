import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <nav class="sidebar">
      <div class="sidebar-brand">
        <div class="brand-icon">
          <span class="material-symbols-outlined">verified_user</span>
        </div>
        <div class="brand-text">
          <span class="brand-name">RetentionIQ</span>
          <span class="brand-tag">AI Compliance</span>
        </div>
      </div>

      <div class="nav-section">
        <span class="nav-label">Overview</span>
        @for (item of mainNav; track item.path) {
          <a class="nav-item" [routerLink]="item.path" routerLinkActive="active">
            <span class="material-symbols-outlined">{{ item.icon }}</span>
            <span class="nav-text">{{ item.label }}</span>
            @if (item.badge) {
              <span class="nav-badge">{{ item.badge }}</span>
            }
          </a>
        }
      </div>

      <div class="nav-section">
        <span class="nav-label">Intelligence</span>
        @for (item of aiNav; track item.path) {
          <a class="nav-item" [routerLink]="item.path" routerLinkActive="active">
            <span class="material-symbols-outlined">{{ item.icon }}</span>
            <span class="nav-text">{{ item.label }}</span>
          </a>
        }
      </div>

      <div class="sidebar-footer">
        <div class="compliance-score">
          <div class="score-ring">
            <svg viewBox="0 0 36 36">
              <path class="ring-bg" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
              <path class="ring-fill" [attr.stroke-dasharray]="'86, 100'" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
            </svg>
            <span class="score-value">86%</span>
          </div>
          <div class="score-info">
            <span class="score-label">Health Score</span>
            <span class="score-status">Stable</span>
          </div>
        </div>
      </div>
    </nav>
  `,
  styles: [`
    .sidebar {
      width: 260px;
      min-width: 260px;
      height: 100vh;
      background: var(--surface-lowest);
      display: flex;
      flex-direction: column;
      border-right: 1px solid rgba(198, 198, 205, 0.2);
    }

    .sidebar-brand {
      padding: 20px 20px 24px;
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .brand-icon {
      width: 40px;
      height: 40px;
      background: linear-gradient(135deg, var(--primary), var(--primary-container));
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      .material-symbols-outlined { color: white; font-size: 22px; }
    }

    .brand-name {
      font-family: var(--font-headline);
      font-weight: 800;
      font-size: 18px;
      color: var(--on-surface);
      display: block;
    }

    .brand-tag {
      font-size: 11px;
      color: var(--on-surface-variant);
      font-weight: 500;
      letter-spacing: 0.5px;
    }

    .nav-section {
      padding: 0 12px;
      margin-bottom: 8px;
    }

    .nav-label {
      display: block;
      font-size: 11px;
      font-weight: 600;
      color: var(--outline);
      text-transform: uppercase;
      letter-spacing: 0.8px;
      padding: 12px 12px 8px;
    }

    .nav-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 12px;
      border-radius: 8px;
      color: var(--on-surface-variant);
      text-decoration: none;
      font-size: 13.5px;
      font-weight: 500;
      transition: all 0.15s ease;
      margin-bottom: 2px;

      .material-symbols-outlined { font-size: 20px; }

      &:hover {
        background: var(--surface-low);
        color: var(--on-surface);
      }

      &.active {
        background: var(--primary-container);
        color: white;
        .material-symbols-outlined { color: white; }
        .nav-badge { background: rgba(255,255,255,0.2); color: white; }
      }
    }

    .nav-badge {
      margin-left: auto;
      background: var(--error-container);
      color: var(--error);
      font-size: 11px;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 10px;
    }

    .sidebar-footer {
      margin-top: auto;
      padding: 16px 20px 20px;
      border-top: 1px solid rgba(198, 198, 205, 0.2);
    }

    .compliance-score {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .score-ring {
      position: relative;
      width: 44px;
      height: 44px;

      svg { transform: rotate(-90deg); }

      .ring-bg {
        fill: none;
        stroke: var(--surface-high);
        stroke-width: 3;
      }

      .ring-fill {
        fill: none;
        stroke: #16a34a;
        stroke-width: 3;
        stroke-linecap: round;
      }
    }

    .score-value {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      font-family: var(--font-headline);
      font-size: 12px;
      font-weight: 700;
      color: var(--on-surface);
    }

    .score-label {
      display: block;
      font-size: 12px;
      font-weight: 600;
      color: var(--on-surface);
    }

    .score-status {
      font-size: 11px;
      color: #16a34a;
      font-weight: 500;
    }
  `],
})
export class SidebarComponent {
  mainNav = [
    { path: '/dashboard', icon: 'dashboard', label: 'Dashboard', badge: '' },
    { path: '/retention-review', icon: 'fact_check', label: 'Retention Review', badge: '' },
    { path: '/exceptions', icon: 'warning', label: 'Exceptions', badge: '142' },
    { path: '/policies', icon: 'policy', label: 'Policies', badge: '' },
  ];

  aiNav = [
    { path: '/ai-assistant', icon: 'smart_toy', label: 'AI Assistant', badge: '' },
    { path: '/intake-scan', icon: 'document_scanner', label: 'Intake Scan', badge: '' },
  ];
}
