import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-risk-badge',
  standalone: true,
  imports: [CommonModule],
  template: `<span class="risk-badge" [ngClass]="'risk-' + level.toLowerCase()">{{ level }}</span>`,
  styles: [`
    .risk-badge {
      display: inline-flex;
      align-items: center;
      padding: 3px 10px;
      border-radius: 20px;
      font-size: 11.5px;
      font-weight: 600;
      letter-spacing: 0.3px;
    }
    .risk-low { background: rgba(22, 163, 74, 0.12); color: #15803d; }
    .risk-medium { background: rgba(217, 119, 6, 0.12); color: #b45309; }
    .risk-high { background: rgba(186, 26, 26, 0.12); color: #ba1a1a; }
    .risk-critical { background: rgba(127, 29, 29, 0.15); color: #7f1d1d; }
  `],
})
export class RiskBadgeComponent {
  @Input() level: string = 'Low';
}
