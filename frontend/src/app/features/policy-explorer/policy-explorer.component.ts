import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../core/services/api.service';
import { RetentionPolicy } from '../../core/models/interfaces';

@Component({
  selector: 'app-policy-explorer',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="policy-page">
      <div class="page-header">
        <div>
          <h1>Retention Policies</h1>
          <p class="page-subtitle">Review retention schedules, legal hold rules, and AI policy mappings.</p>
        </div>
      </div>

      <div class="policy-layout">
        <!-- Left: Policy List -->
        <div class="policy-list-panel">
          @for (policy of policies; track policy.id) {
            <div class="policy-card" [class.active]="selectedPolicy?.id === policy.id" (click)="selectPolicy(policy)">
              <div class="policy-card-header">
                <span class="policy-name">{{ policy.name }}</span>
                @if ((policy.mismatchCount || 0) > 0) {
                  <span class="mismatch-badge">{{ policy.mismatchCount }} mismatches</span>
                }
              </div>
              <div class="policy-card-meta">
                <span>{{ policy.recordCount || 0 }} records</span>
                <span>{{ policy.retentionYears }} years</span>
              </div>
            </div>
          }
        </div>

        <!-- Right: Policy Detail -->
        <div class="policy-detail-panel">
          @if (selectedPolicy) {
            <div class="detail-header">
              <h2>{{ selectedPolicy.name }}</h2>
              <p class="detail-desc">{{ selectedPolicy.description }}</p>
            </div>

            <div class="detail-grid">
              <div class="detail-item"><span class="label">Applies To</span><span class="value">{{ selectedPolicy.applicableTypes?.join(', ') }}</span></div>
              <div class="detail-item"><span class="label">Retention Duration</span><span class="value">{{ selectedPolicy.retentionYears }} Years</span></div>
              <div class="detail-item"><span class="label">Archive Rule</span><span class="value">{{ selectedPolicy.archiveRule }}</span></div>
              <div class="detail-item"><span class="label">Delete Rule</span><span class="value">{{ selectedPolicy.deleteRule }}</span></div>
              <div class="detail-item"><span class="label">Legal Hold Required</span><span class="value">{{ selectedPolicy.legalHoldRequired ? 'Yes' : 'No' }}</span></div>
              <div class="detail-item"><span class="label">Category</span><span class="value">{{ selectedPolicy.category }}</span></div>
            </div>

            @if (selectedPolicy.stats) {
              <div class="ai-mapping-section">
                <h3><span class="material-symbols-outlined">smart_toy</span> AI Mapping Summary</h3>
                <p class="mapping-alert">AI found {{ selectedPolicy.stats.needsReview }} records that may not align with this policy.</p>
                <div class="mapping-stats">
                  <div class="mapping-stat"><span class="stat-value">{{ selectedPolicy.stats.strongMatch }}</span><span class="stat-label">Strong Match</span></div>
                  <div class="mapping-stat"><span class="stat-value">{{ selectedPolicy.stats.needsReview }}</span><span class="stat-label">Needs Review</span></div>
                  <div class="mapping-stat"><span class="stat-value">{{ selectedPolicy.stats.missingMetadata }}</span><span class="stat-label">Missing Metadata</span></div>
                </div>
              </div>
            }
          } @else {
            <div class="empty-detail">
              <span class="material-symbols-outlined">policy</span>
              <p>No policy selected</p>
              <span class="empty-hint">Choose a retention policy to view rules and mapped records.</span>
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .policy-page { max-width: 1400px; }
    .page-header { margin-bottom: 24px; h1 { font-size: 28px; font-weight: 800; } }
    .page-subtitle { color: var(--on-surface-variant); font-size: 14px; margin-top: 4px; }

    .policy-layout { display: grid; grid-template-columns: 320px 1fr; gap: 20px; min-height: 600px; }

    .policy-list-panel { display: flex; flex-direction: column; gap: 8px; }
    .policy-card { background: var(--surface-lowest); border-radius: 10px; padding: 16px 18px; cursor: pointer; transition: all 0.15s; border: 1px solid transparent; &:hover { background: var(--surface-low); } &.active { border-color: var(--primary-container); background: rgba(17, 28, 45, 0.03); } }
    .policy-card-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 6px; }
    .policy-name { font-weight: 600; font-size: 13.5px; color: var(--on-surface); }
    .mismatch-badge { font-size: 10.5px; font-weight: 600; background: rgba(217, 119, 6, 0.1); color: #b45309; padding: 2px 8px; border-radius: 10px; }
    .policy-card-meta { display: flex; gap: 12px; font-size: 12px; color: var(--outline); }

    .policy-detail-panel { background: var(--surface-lowest); border-radius: 12px; padding: 28px; box-shadow: var(--shadow-ambient); }
    .detail-header { margin-bottom: 24px; h2 { font-size: 20px; font-weight: 700; margin-bottom: 8px; } .detail-desc { color: var(--on-surface-variant); font-size: 14px; line-height: 1.5; } }

    .detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-bottom: 28px; }
    .detail-item { display: flex; flex-direction: column; gap: 4px; .label { font-size: 11px; font-weight: 600; color: var(--outline); text-transform: uppercase; letter-spacing: 0.5px; } .value { font-size: 13.5px; color: var(--on-surface); } }

    .ai-mapping-section { background: var(--surface-low); border-radius: 10px; padding: 20px; h3 { font-size: 14px; font-weight: 600; display: flex; align-items: center; gap: 8px; margin-bottom: 12px; .material-symbols-outlined { font-size: 18px; color: var(--surface-tint); } } }
    .mapping-alert { font-size: 13px; color: #b45309; background: rgba(217, 119, 6, 0.06); padding: 10px 14px; border-radius: 8px; margin-bottom: 16px; font-weight: 500; }
    .mapping-stats { display: flex; gap: 24px; }
    .mapping-stat { text-align: center; .stat-value { display: block; font-family: var(--font-headline); font-size: 22px; font-weight: 800; color: var(--on-surface); } .stat-label { font-size: 11px; color: var(--outline); margin-top: 4px; } }

    .empty-detail { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; text-align: center; color: var(--outline); .material-symbols-outlined { font-size: 56px; margin-bottom: 16px; } p { font-size: 16px; font-weight: 600; margin-bottom: 6px; } .empty-hint { font-size: 13px; } }
  `],
})
export class PolicyExplorerComponent implements OnInit {
  policies: RetentionPolicy[] = [];
  selectedPolicy: RetentionPolicy | null = null;

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.api.getPolicies().subscribe((data) => { this.policies = data; });
  }

  selectPolicy(policy: RetentionPolicy): void {
    this.api.getPolicy(policy.id).subscribe((full) => { this.selectedPolicy = full; });
  }
}
