import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-ai-insight-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="insight-card" [ngClass]="'insight-' + type">
      <div class="insight-icon-wrap">
        <span class="material-symbols-outlined">{{ iconMap[type] || 'smart_toy' }}</span>
      </div>
      <div class="insight-content">
        <span class="insight-title">{{ title }}</span>
        <p class="insight-text">{{ text }}</p>
      </div>
    </div>
  `,
  styles: [`
    .insight-card {
      display: flex;
      gap: 14px;
      padding: 16px 18px;
      background: var(--surface-lowest);
      border-radius: 10px;
      border-left: 3px solid transparent;
    }
    .insight-risk { border-left-color: var(--error); }
    .insight-action { border-left-color: #16a34a; }
    .insight-alert { border-left-color: #d97706; }

    .insight-icon-wrap {
      width: 36px;
      height: 36px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .insight-risk .insight-icon-wrap { background: rgba(186, 26, 26, 0.08); }
    .insight-risk .material-symbols-outlined { color: var(--error); }
    .insight-action .insight-icon-wrap { background: rgba(22, 163, 74, 0.08); }
    .insight-action .material-symbols-outlined { color: #16a34a; }
    .insight-alert .insight-icon-wrap { background: rgba(217, 119, 6, 0.08); }
    .insight-alert .material-symbols-outlined { color: #d97706; }

    .material-symbols-outlined { font-size: 20px; }
    .insight-title {
      font-size: 12px;
      font-weight: 600;
      color: var(--on-surface);
      display: block;
      margin-bottom: 4px;
    }
    .insight-text {
      font-size: 13px;
      color: var(--on-surface-variant);
      line-height: 1.5;
    }
  `],
})
export class AiInsightCardComponent {
  @Input() type: 'risk' | 'action' | 'alert' = 'risk';
  @Input() title = '';
  @Input() text = '';

  iconMap: Record<string, string> = {
    risk: 'warning',
    action: 'lightbulb',
    alert: 'gavel',
  };
}
