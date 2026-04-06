import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-kpi-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="kpi-card" [class]="'kpi-card accent-' + accent">
      <div class="kpi-status-strip"></div>
      <div class="kpi-content">
        <div class="kpi-header">
          <span class="kpi-title">{{ title }}</span>
          <span class="material-symbols-outlined kpi-icon">{{ icon }}</span>
        </div>
        <span class="kpi-value">{{ value }}</span>
        <span class="kpi-subtext">{{ subtext }}</span>
      </div>
    </div>
  `,
  styles: [`
    .kpi-card {
      background: var(--surface-lowest);
      border-radius: 12px;
      box-shadow: var(--shadow-ambient);
      display: flex;
      overflow: hidden;
      transition: transform 0.15s;
      &:hover { transform: translateY(-2px); }
    }
    .kpi-status-strip {
      width: 4px;
      min-height: 100%;
    }
    .accent-blue .kpi-status-strip { background: var(--primary-container); }
    .accent-green .kpi-status-strip { background: #16a34a; }
    .accent-red .kpi-status-strip { background: var(--error); }
    .accent-amber .kpi-status-strip { background: #d97706; }
    .accent-purple .kpi-status-strip { background: #7c3aed; }
    .accent-teal .kpi-status-strip { background: #0d9488; }

    .kpi-content {
      padding: 18px 20px;
      flex: 1;
    }
    .kpi-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 8px;
    }
    .kpi-title {
      font-size: 12px;
      font-weight: 500;
      color: var(--on-surface-variant);
      letter-spacing: 0.2px;
    }
    .kpi-icon {
      font-size: 20px;
      color: var(--outline-variant);
    }
    .kpi-value {
      display: block;
      font-family: var(--font-headline);
      font-size: 28px;
      font-weight: 800;
      color: var(--on-surface);
      letter-spacing: -0.5px;
    }
    .kpi-subtext {
      font-size: 12px;
      color: var(--on-surface-variant);
      margin-top: 4px;
      display: block;
    }
  `],
})
export class KpiCardComponent {
  @Input() title = '';
  @Input() value: string | number = '';
  @Input() subtext = '';
  @Input() icon = 'analytics';
  @Input() accent: 'blue' | 'green' | 'red' | 'amber' | 'purple' | 'teal' = 'blue';
}
