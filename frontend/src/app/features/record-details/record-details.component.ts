import { Component, Input, Output, EventEmitter, OnInit, OnChanges } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { RiskBadgeComponent } from '../../shared/components/risk-badge/risk-badge.component';
import { StatusPillComponent } from '../../shared/components/status-pill/status-pill.component';
import { ApiService } from '../../core/services/api.service';
import { RecordItem, AiRecommendation, AuditLog } from '../../core/models/interfaces';

@Component({
  selector: 'app-record-details',
  standalone: true,
  imports: [CommonModule, RiskBadgeComponent, StatusPillComponent],
  template: `
    @if (loading) {
      <div class="loading-state">
        <span class="material-symbols-outlined spin">progress_activity</span>
        <p>Loading record details...</p>
      </div>
    } @else if (!record) {
      <div class="error-state">
        <span class="material-symbols-outlined">error</span>
        <p>Record not found</p>
        <button class="action-btn primary" (click)="goBack()">Go Back</button>
      </div>
    } @else {
    @if (!isStandalone) {
      <div class="drawer-overlay" (click)="goBack()"></div>
    }
    <div class="drawer-panel" [class.standalone]="isStandalone">
      <!-- Header -->
      <div class="drawer-header">
        <div class="drawer-title-area">
          <h2>{{ record.name }}</h2>
          <div class="drawer-badges">
            <span class="type-badge">{{ record.recordType }}</span>
            <app-risk-badge [level]="record.riskLevel" />
            @if (recommendation) {
              <span class="action-badge">{{ recommendation.suggestedAction }}</span>
            }
          </div>
        </div>
        <button class="close-btn" (click)="goBack()">
          <span class="material-symbols-outlined">close</span>
        </button>
      </div>

      <!-- Action Buttons -->
      <div class="drawer-actions">
        <button class="action-btn primary" (click)="acceptRecommendation()">
          <span class="material-symbols-outlined">check_circle</span> Accept
        </button>
        <button class="action-btn" (click)="performAction('archive')">
          <span class="material-symbols-outlined">archive</span> Archive
        </button>
        <button class="action-btn" (click)="performAction('delete')">
          <span class="material-symbols-outlined">delete</span> Delete
        </button>
        <button class="action-btn" (click)="performAction('hold')">
          <span class="material-symbols-outlined">gavel</span> Apply Hold
        </button>
        <button class="action-btn" (click)="performAction('review')">
          <span class="material-symbols-outlined">rate_review</span> Review
        </button>
      </div>

      <!-- Tabs -->
      <div class="drawer-tabs">
        @for (tab of tabs; track tab.id) {
          <button class="tab-btn" [class.active]="activeTab === tab.id" (click)="activeTab = tab.id">
            <span class="material-symbols-outlined">{{ tab.icon }}</span> {{ tab.label }}
          </button>
        }
      </div>

      <!-- Tab Content -->
      <div class="drawer-content">
        @if (activeTab === 'overview') {
          <div class="detail-grid">
            <div class="detail-item"><span class="detail-label">Record ID</span><span class="detail-value">{{ record.recordId }}</span></div>
            <div class="detail-item"><span class="detail-label">Owner</span><span class="detail-value">{{ record.owner }}</span></div>
            <div class="detail-item"><span class="detail-label">Department</span><span class="detail-value">{{ record.department }}</span></div>
            <div class="detail-item"><span class="detail-label">Created Date</span><span class="detail-value">{{ record.createdDate | date:'mediumDate' }}</span></div>
            <div class="detail-item"><span class="detail-label">Last Accessed</span><span class="detail-value">{{ record.lastAccessed | date:'mediumDate' }}</span></div>
            <div class="detail-item"><span class="detail-label">File Size</span><span class="detail-value">{{ record.fileSize }}</span></div>
            <div class="detail-item"><span class="detail-label">Status</span><span class="detail-value"><app-status-pill [status]="record.status" /></span></div>
            <div class="detail-item"><span class="detail-label">Policy</span><span class="detail-value">{{ record.policy?.name || 'Unassigned' }}</span></div>
            <div class="detail-item"><span class="detail-label">Expiry Date</span><span class="detail-value">{{ record.expiryDate | date:'mediumDate' }}</span></div>
          </div>
        }

        @if (activeTab === 'metadata') {
          <div class="detail-grid">
            <div class="detail-item"><span class="detail-label">Record Type</span><span class="detail-value">{{ record.recordType }}</span></div>
            <div class="detail-item"><span class="detail-label">Sensitivity</span><span class="detail-value">{{ record.sensitivity }}</span></div>
            <div class="detail-item"><span class="detail-label">Source System</span><span class="detail-value">{{ record.sourceSystem }}</span></div>
            <div class="detail-item"><span class="detail-label">Region</span><span class="detail-value">{{ record.region }}</span></div>
            <div class="detail-item"><span class="detail-label">Legal Hold</span><span class="detail-value">{{ record.legalHold ? 'Active - ' + record.legalHoldReason : 'None' }}</span></div>
            <div class="detail-item"><span class="detail-label">Language</span><span class="detail-value">{{ record.language }}</span></div>
            <div class="detail-item"><span class="detail-label">Tags</span><span class="detail-value tags">@for (tag of record.tags; track tag) { <span class="tag">{{ tag }}</span> }</span></div>
          </div>
        }

        @if (activeTab === 'ai') {
          <!-- Suggested Action Card -->
          @if (recommendation) {
            <div class="ai-action-card">
              <div class="ai-action-header">
                <div>
                  <span class="ai-label">Suggested Action</span>
                  <span class="ai-action-value">{{ recommendation.suggestedAction }}</span>
                </div>
                <div class="ai-scores">
                  <div class="score-item">
                    <span class="score-label">Confidence</span>
                    <span class="score-value">{{ recommendation.confidenceScore }}%</span>
                  </div>
                  <div class="score-item">
                    <span class="score-label">Risk Score</span>
                    <span class="score-value">{{ recommendation.riskScore }} / 100</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Explanation -->
            <div class="ai-section">
              <h4><span class="material-symbols-outlined">smart_toy</span> Why AI recommended this action</h4>
              <div class="explanation-list">
                @for (reason of explanation?.reasons || recommendation.explanation; track reason) {
                  <div class="explanation-item">
                    <span class="material-symbols-outlined">check_circle</span>
                    <span>{{ reason }}</span>
                  </div>
                }
              </div>
            </div>

            <!-- Warnings -->
            @if (explanation?.warnings?.length || recommendation.policyMismatches?.length) {
              <div class="ai-section warnings">
                <h4><span class="material-symbols-outlined">warning</span> Compliance Findings</h4>
                @for (w of explanation?.warnings || recommendation.policyMismatches || []; track w) {
                  <div class="warning-card">
                    <span class="material-symbols-outlined">report</span>
                    <span>{{ w }}</span>
                  </div>
                }
              </div>
            }

            <!-- Next Steps -->
            @if (explanation?.nextSteps?.length) {
              <div class="ai-section">
                <h4><span class="material-symbols-outlined">lightbulb</span> Suggested Next Steps</h4>
                @for (step of explanation.nextSteps; track step) {
                  <div class="step-item">
                    <span class="material-symbols-outlined">arrow_right</span>
                    <span>{{ step }}</span>
                  </div>
                }
              </div>
            }
          } @else {
            <div class="empty-ai">
              <span class="material-symbols-outlined">smart_toy</span>
              <p>AI analysis unavailable</p>
              <button class="action-btn primary" (click)="runAiAnalysis()">Run AI Analysis</button>
            </div>
          }
        }

        @if (activeTab === 'audit') {
          <div class="audit-timeline">
            @for (log of auditLogs; track log.id) {
              <div class="timeline-item">
                <div class="timeline-dot"></div>
                <div class="timeline-content">
                  <span class="timeline-date">{{ log.createdAt | date:'medium' }}</span>
                  <span class="timeline-action">{{ log.action }}</span>
                  <span class="timeline-actor">{{ log.performedBy }}</span>
                  @if (log.notes) { <span class="timeline-notes">{{ log.notes }}</span> }
                </div>
              </div>
            }
            @if (auditLogs.length === 0) {
              <p class="no-logs">No audit history available</p>
            }
          </div>
        }
      </div>
    </div>
    }
  `,
  styles: [`
    :host { display: block; height: 100%; }
    .loading-state, .error-state {
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      height: 100%; color: #64748b; font-family: 'Inter', sans-serif;
      .material-symbols-outlined { font-size: 48px; margin-bottom: 12px; }
      p { font-size: 16px; font-weight: 600; margin-bottom: 16px; }
    }
    .spin { animation: rotate 1s linear infinite; }
    @keyframes rotate { 100% { transform: rotate(360deg); } }

    .drawer-overlay { position: fixed; inset: 0; background: rgba(25, 28, 30, 0.2); z-index: 100; backdrop-filter: blur(2px); }
    .drawer-panel { position: fixed; top: 0; right: 0; width: 520px; height: 100vh; background: rgba(255,255,255,0.92); backdrop-filter: blur(20px); z-index: 101; box-shadow: var(--shadow-drawer); display: flex; flex-direction: column; animation: slideIn 0.25s ease-out; overflow-y: auto; }
    .drawer-panel.standalone { position: relative; width: 100%; max-width: 720px; height: 100%; margin: 0 auto; background: #fff; box-shadow: none; animation: none; }
    @keyframes slideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }

    .drawer-header { padding: 20px 24px 16px; display: flex; justify-content: space-between; align-items: flex-start; }
    h2 { font-size: 18px; font-weight: 700; margin-bottom: 8px; max-width: 380px; word-break: break-word; }
    .drawer-badges { display: flex; gap: 6px; flex-wrap: wrap; }
    .type-badge { background: var(--secondary-container); color: var(--secondary); font-size: 11px; font-weight: 600; padding: 3px 10px; border-radius: 20px; }
    .action-badge { background: var(--primary-container); color: white; font-size: 11px; font-weight: 600; padding: 3px 10px; border-radius: 20px; }
    .close-btn { width: 32px; height: 32px; border: none; background: transparent; border-radius: 8px; cursor: pointer; display: flex; align-items: center; justify-content: center; &:hover { background: var(--surface-low); } .material-symbols-outlined { font-size: 20px; } }

    .drawer-actions { display: flex; gap: 6px; padding: 0 24px 16px; flex-wrap: wrap; }
    .action-btn { display: flex; align-items: center; gap: 4px; padding: 7px 12px; border: 1px solid var(--outline-variant); background: transparent; border-radius: 6px; font-size: 12px; font-weight: 500; cursor: pointer; font-family: var(--font-body); color: var(--on-surface-variant); .material-symbols-outlined { font-size: 16px; } &:hover { background: var(--surface-low); } &.primary { background: linear-gradient(135deg, var(--primary), var(--primary-container)); color: white; border-color: transparent; &:hover { opacity: 0.9; } } }

    .drawer-tabs { display: flex; gap: 2px; padding: 0 24px; border-bottom: 1px solid rgba(198, 198, 205, 0.2); }
    .tab-btn { display: flex; align-items: center; gap: 6px; padding: 10px 14px; border: none; background: transparent; font-size: 12.5px; font-weight: 500; color: var(--on-surface-variant); cursor: pointer; font-family: var(--font-body); border-bottom: 2px solid transparent; .material-symbols-outlined { font-size: 16px; } &.active { color: var(--on-surface); border-bottom-color: var(--primary); font-weight: 600; } &:hover { color: var(--on-surface); } }

    .drawer-content { padding: 20px 24px; flex: 1; }

    .detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .detail-item { display: flex; flex-direction: column; gap: 4px; }
    .detail-label { font-size: 11px; font-weight: 600; color: var(--outline); text-transform: uppercase; letter-spacing: 0.5px; }
    .detail-value { font-size: 13.5px; color: var(--on-surface); font-weight: 500; }
    .tags { display: flex; flex-wrap: wrap; gap: 4px; }
    .tag { background: var(--surface-high); color: var(--on-surface-variant); font-size: 11px; padding: 2px 8px; border-radius: 10px; }

    .ai-action-card { background: var(--surface-low); border-radius: 10px; padding: 16px 18px; margin-bottom: 20px; }
    .ai-action-header { display: flex; justify-content: space-between; align-items: flex-start; }
    .ai-label { font-size: 11px; color: var(--outline); font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; display: block; margin-bottom: 4px; }
    .ai-action-value { font-family: var(--font-headline); font-size: 22px; font-weight: 800; color: var(--on-surface); }
    .ai-scores { display: flex; gap: 20px; }
    .score-item { text-align: center; }
    .score-label { font-size: 10px; color: var(--outline); display: block; margin-bottom: 2px; text-transform: uppercase; }
    .score-value { font-family: var(--font-headline); font-size: 16px; font-weight: 700; color: var(--on-surface); }

    .ai-section { margin-bottom: 20px; h4 { font-size: 13px; font-weight: 600; display: flex; align-items: center; gap: 6px; margin-bottom: 12px; .material-symbols-outlined { font-size: 18px; color: var(--surface-tint); } } }
    .ai-section.warnings h4 .material-symbols-outlined { color: var(--error); }

    .explanation-list { display: flex; flex-direction: column; gap: 8px; }
    .explanation-item { display: flex; align-items: flex-start; gap: 8px; font-size: 13px; color: var(--on-surface); .material-symbols-outlined { font-size: 16px; color: #16a34a; flex-shrink: 0; margin-top: 2px; } }

    .warning-card { display: flex; align-items: flex-start; gap: 8px; padding: 10px 14px; background: rgba(186, 26, 26, 0.05); border-radius: 8px; margin-bottom: 6px; font-size: 13px; color: var(--on-surface); .material-symbols-outlined { font-size: 16px; color: var(--error); flex-shrink: 0; margin-top: 2px; } }

    .step-item { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--on-surface-variant); padding: 4px 0; .material-symbols-outlined { font-size: 16px; color: var(--surface-tint); } }

    .empty-ai { text-align: center; padding: 40px; color: var(--outline); .material-symbols-outlined { font-size: 48px; margin-bottom: 12px; } p { margin-bottom: 16px; } }

    .audit-timeline { position: relative; padding-left: 24px; }
    .timeline-item { position: relative; padding-bottom: 20px; padding-left: 16px; border-left: 2px solid var(--surface-high); }
    .timeline-dot { position: absolute; left: -6px; top: 4px; width: 10px; height: 10px; background: var(--primary-container); border-radius: 50%; border: 2px solid var(--surface-lowest); }
    .timeline-content { display: flex; flex-direction: column; gap: 2px; }
    .timeline-date { font-size: 11px; color: var(--outline); }
    .timeline-action { font-size: 13px; font-weight: 500; color: var(--on-surface); }
    .timeline-actor { font-size: 12px; color: var(--on-surface-variant); }
    .timeline-notes { font-size: 11.5px; color: var(--outline); font-style: italic; }
    .no-logs { color: var(--outline); font-size: 13px; text-align: center; padding: 20px; }
  `],
})
export class RecordDetailsComponent implements OnInit, OnChanges {
  @Input() record!: RecordItem;
  @Output() close = new EventEmitter<void>();
  @Output() actionTaken = new EventEmitter<void>();

  isStandalone = false;
  loading = false;
  activeTab = 'overview';
  recommendation: AiRecommendation | null = null;
  explanation: any = null;
  auditLogs: AuditLog[] = [];

  tabs = [
    { id: 'overview', label: 'Overview', icon: 'info' },
    { id: 'metadata', label: 'Metadata', icon: 'label' },
    { id: 'ai', label: 'AI Recommendation', icon: 'smart_toy' },
    { id: 'audit', label: 'Audit History', icon: 'history' },
  ];

  constructor(
    private api: ApiService,
    private route: ActivatedRoute,
    private router: Router,
    private location: Location,
  ) {}

  ngOnInit(): void {
    const routeId = this.route.snapshot.paramMap.get('id');
    if (routeId && !this.record) {
      this.isStandalone = true;
      this.loading = true;
      this.api.getRecord(routeId).subscribe({
        next: (full: any) => {
          this.record = full;
          this.recommendation = full.recommendations?.[0] || null;
          this.auditLogs = full.auditLogs || [];
          this.loading = false;
          this.loadExplanation(routeId);
        },
        error: () => { this.loading = false; },
      });
    } else {
      this.loadDetails();
    }
  }

  ngOnChanges(): void { this.loadDetails(); }

  loadDetails(): void {
    if (!this.record?.id) return;

    this.api.getRecord(this.record.id).subscribe((full: any) => {
      this.record = full;
      this.recommendation = full.recommendations?.[0] || null;
      this.auditLogs = full.auditLogs || [];
    });
    this.loadExplanation(this.record.id);
  }

  private loadExplanation(id: string): void {
    this.api.explainRecord(id).subscribe({
      next: (exp) => { this.explanation = exp; },
      error: () => {},
    });
  }

  goBack(): void {
    if (this.isStandalone) {
      this.location.back();
    } else {
      this.close.emit();
    }
  }

  acceptRecommendation(): void {
    if (!this.recommendation) return;
    const statusMap: Record<string, string> = { Archive: 'Archived', Delete: 'Deleted', Review: 'Under Review', Retain: 'Active' };
    const newStatus = statusMap[this.recommendation.suggestedAction] || 'Active';
    this.api.updateRecord(this.record.id, { status: newStatus } as any).subscribe(() => {
      this.actionTaken.emit();
      if (this.isStandalone) this.loadDetails();
    });
  }

  performAction(action: string): void {
    this.api.bulkAction([this.record.id], action).subscribe(() => {
      this.actionTaken.emit();
      if (this.isStandalone) this.loadDetails();
    });
  }

  runAiAnalysis(): void {
    this.api.runScan([this.record.id]).subscribe(() => this.loadDetails());
  }
}
