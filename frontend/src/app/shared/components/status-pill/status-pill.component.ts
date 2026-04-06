import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-status-pill',
  standalone: true,
  imports: [CommonModule],
  template: `<span class="status-pill" [ngClass]="'status-' + normalized">{{ status }}</span>`,
  styles: [`
    .status-pill {
      display: inline-flex;
      align-items: center;
      padding: 3px 10px;
      border-radius: 20px;
      font-size: 11.5px;
      font-weight: 600;
    }
    .status-active { background: rgba(22, 163, 74, 0.1); color: #15803d; }
    .status-archived { background: rgba(107, 114, 128, 0.1); color: #4b5563; }
    .status-deleted { background: rgba(186, 26, 26, 0.1); color: #ba1a1a; }
    .status-under-review { background: rgba(217, 119, 6, 0.1); color: #b45309; }
    .status-expiring-soon { background: rgba(217, 119, 6, 0.15); color: #92400e; }
    .status-delete-eligible { background: rgba(186, 26, 26, 0.08); color: #991b1b; }
    .status-legal-hold { background: rgba(124, 58, 237, 0.1); color: #6d28d9; }
  `],
})
export class StatusPillComponent {
  @Input() status = 'Active';
  get normalized(): string {
    return this.status.toLowerCase().replace(/\s+/g, '-');
  }
}
