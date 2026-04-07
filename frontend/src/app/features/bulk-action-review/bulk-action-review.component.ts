import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RecordItem } from '../../core/models/interfaces';

interface RiskSummary {
  high: number;
  medium: number;
  low: number;
}

@Component({
  selector: 'app-bulk-action-review',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <!-- Full Screen Modal Overlay -->
    <div class="modal-overlay" (click)="onCancel()">
      <div class="modal-container" (click)="$event.stopPropagation()">

        <!-- Modal Header -->
        <div class="modal-header">
          <div>
            <h2>Review Bulk Action</h2>
            <p class="modal-subtitle">Confirm selected records before applying {{ actionLabel }} action.</p>
          </div>
          <button class="close-btn" (click)="onCancel()">
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>

        <!-- Modal Body -->
        <div class="modal-body">
          <div class="modal-grid">

            <!-- Left Column: Summary & Table -->
            <div class="col-main">

              <!-- Action Summary Cards -->
              <section>
                <h3 class="section-title">Action Summary</h3>
                <div class="summary-cards">
                  <div class="summary-card accent">
                    <div class="summary-value">{{ records.length }}</div>
                    <div class="summary-label">Selected Records</div>
                  </div>
                  <div class="summary-card">
                    <div class="summary-value capitalize">{{ actionLabel }}</div>
                    <div class="summary-label">Intended Action</div>
                  </div>
                  <div class="summary-card">
                    <div class="summary-value">{{ departmentsImpacted }}</div>
                    <div class="summary-label">Departments Impacted</div>
                  </div>
                </div>
              </section>

              <!-- Record Details Table -->
              <section>
                <div class="table-header-row">
                  <h3 class="section-title" style="margin-bottom:0">Record Details</h3>
                  <button class="link-btn" (click)="downloadReport()">Download Report</button>
                </div>
                <div class="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Record Name</th>
                        <th>Type</th>
                        <th>Risk</th>
                        <th>Legal Hold</th>
                        <th>AI Confidence</th>
                        <th>Recommended</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (record of records; track record.id) {
                        <tr>
                          <td>
                            <div class="record-name">{{ record.name }}</div>
                            <div class="record-id">{{ record.recordId }}</div>
                          </td>
                          <td class="cell-secondary">{{ record.recordType }}</td>
                          <td>
                            <span class="risk-pill" [class]="'risk-' + record.riskLevel.toLowerCase()">
                              {{ record.riskLevel | uppercase }}
                            </span>
                          </td>
                          <td [class.cell-danger]="record.legalHold" class="cell-secondary">
                            {{ record.legalHold ? 'Yes' : 'No' }}
                          </td>
                          <td>
                            @if (record.recommendations?.[0]?.confidenceScore; as conf) {
                              <div class="confidence-cell">
                                <div class="confidence-bar">
                                  <div class="confidence-fill" [class]="getConfidenceClass(conf)" [style.width.%]="conf"></div>
                                </div>
                                <span class="confidence-text" [class]="getConfidenceClass(conf)">{{ conf }}%</span>
                              </div>
                            } @else {
                              <span class="cell-secondary">—</span>
                            }
                          </td>
                          <td>
                            <span class="recommended-text">
                              {{ record.recommendations?.[0]?.suggestedAction || actionLabel }}
                            </span>
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              </section>
            </div>

            <!-- Right Column: AI Risk & Warnings -->
            <div class="col-side">

              <!-- AI Risk Summary -->
              <div class="side-card">
                <div class="side-card__header">
                  <span class="material-symbols-outlined icon-primary">psychology</span>
                  <h4 class="side-card__title">AI Risk Summary</h4>
                </div>
                <p class="side-card__desc">
                  RetentionIQ AI has scanned all {{ records.length }} records against current policy frameworks.
                </p>
                <div class="risk-bars">
                  <div class="risk-bar-row">
                    <div class="risk-bar-label"><span>High Risk</span><span>{{ riskSummary.high }} records</span></div>
                    <div class="risk-track"><div class="risk-fill high" [style.width.%]="riskPercent('high')"></div></div>
                  </div>
                  <div class="risk-bar-row">
                    <div class="risk-bar-label"><span>Medium Risk</span><span>{{ riskSummary.medium }} records</span></div>
                    <div class="risk-track"><div class="risk-fill medium" [style.width.%]="riskPercent('medium')"></div></div>
                  </div>
                  <div class="risk-bar-row">
                    <div class="risk-bar-label"><span>Low Risk</span><span>{{ riskSummary.low }} records</span></div>
                    <div class="risk-track"><div class="risk-fill low" [style.width.%]="riskPercent('low')"></div></div>
                  </div>
                </div>
              </div>

              <!-- Warning Box -->
              @if (warnings.length > 0) {
                <div class="warning-box">
                  <div class="warning-box__inner">
                    <span class="material-symbols-outlined warning-icon" style="font-variation-settings: 'FILL' 1;">warning</span>
                    <div>
                      <h4 class="warning-box__title">Critical Warnings</h4>
                      @for (w of warnings; track w) {
                        <p class="warning-box__text">{{ w }}</p>
                      }
                    </div>
                  </div>
                </div>
              }

              <!-- System Impact -->
              <div class="impact-card">
                <h4 class="side-card__title" style="margin-bottom:12px">System Impact</h4>
                <ul class="impact-list">
                  <li><span class="material-symbols-outlined">history</span><span>Permanent Audit Log entry</span></li>
                  @if (action === 'archive') {
                    <li><span class="material-symbols-outlined">lock</span><span>Move to Immutable Storage</span></li>
                  }
                  @if (action === 'delete') {
                    <li><span class="material-symbols-outlined">delete_forever</span><span>Permanent data removal (irreversible)</span></li>
                  }
                  @if (action === 'hold') {
                    <li><span class="material-symbols-outlined">gavel</span><span>Legal hold applied to records</span></li>
                  }
                  @if (action === 'review') {
                    <li><span class="material-symbols-outlined">rate_review</span><span>Queued for manual compliance review</span></li>
                  }
                </ul>
              </div>
            </div>
          </div>
        </div>

        <!-- Modal Footer -->
        <div class="modal-footer">
          <div class="confirm-check">
            <input type="checkbox" id="confirm-check" [(ngModel)]="complianceConfirmed" />
            <label for="confirm-check">I confirm this batch meets organizational compliance standards.</label>
          </div>
          <div class="footer-actions">
            <button class="btn-ghost" (click)="onCancel()">Cancel</button>
            <button class="btn-outline" (click)="onSendForReview()">Send for Review Instead</button>
            <button class="btn-primary" [disabled]="!complianceConfirmed" (click)="onConfirm()">
              <span class="material-symbols-outlined">check_circle</span>
              Confirm Action
            </button>
          </div>
        </div>

      </div>
    </div>
  `,
  styles: [`
    .modal-overlay {
      position: fixed; inset: 0; z-index: 200;
      display: flex; align-items: center; justify-content: center; padding: 24px;
      background: rgba(25, 28, 30, 0.2); backdrop-filter: blur(8px);
      animation: fadeIn 0.2s ease-out;
    }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }

    .modal-container {
      width: 100%; max-width: 1100px; max-height: 95vh;
      background: var(--surface-container-lowest, #fff);
      border-radius: 12px; box-shadow: 0 20px 60px rgba(25, 28, 30, 0.12);
      display: flex; flex-direction: column; overflow: hidden;
      animation: scaleIn 0.25s ease-out;
    }
    @keyframes scaleIn { from { transform: scale(0.96); opacity: 0; } to { transform: scale(1); opacity: 1; } }

    /* ─── HEADER ─── */
    .modal-header {
      padding: 24px 32px 20px; display: flex; justify-content: space-between; align-items: flex-start;
      background: var(--surface-container-low, #f2f4f6);
      border-bottom: 1px solid rgba(198, 198, 205, 0.1);
    }
    .modal-header h2 {
      font-family: var(--font-headline, 'Manrope', sans-serif);
      font-size: 22px; font-weight: 800; color: var(--on-surface, #191c1e); margin: 0;
    }
    .modal-subtitle {
      font-size: 13px; color: var(--secondary, #505f76); font-weight: 500; margin-top: 4px;
    }
    .close-btn {
      width: 36px; height: 36px; border: none; background: transparent;
      border-radius: 50%; cursor: pointer; display: flex; align-items: center; justify-content: center;
      &:hover { background: var(--surface-container-high, #e6e8ea); }
      .material-symbols-outlined { font-size: 22px; }
    }

    /* ─── BODY ─── */
    .modal-body { flex: 1; overflow-y: auto; padding: 32px; }
    .modal-grid { display: grid; grid-template-columns: 1fr 340px; gap: 32px; }
    .col-main { display: flex; flex-direction: column; gap: 32px; }
    .col-side { display: flex; flex-direction: column; gap: 20px; }

    /* ─── SECTION TITLE ─── */
    .section-title {
      font-size: 10px; font-weight: 700; text-transform: uppercase;
      letter-spacing: 1.5px; color: var(--secondary, #505f76); margin-bottom: 16px;
    }

    /* ─── SUMMARY CARDS ─── */
    .summary-cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
    .summary-card {
      background: var(--surface-container-low, #f2f4f6);
      padding: 20px; border-radius: 12px;
    }
    .summary-card.accent { border-left: 4px solid var(--on-surface, #191c1e); }
    .summary-value {
      font-family: var(--font-headline, 'Manrope', sans-serif);
      font-size: 24px; font-weight: 900; color: var(--on-surface, #191c1e);
    }
    .summary-label {
      font-size: 10px; font-weight: 700; text-transform: uppercase;
      color: var(--secondary, #505f76); margin-top: 4px;
    }
    .capitalize { text-transform: capitalize; }

    /* ─── TABLE ─── */
    .table-header-row {
      display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;
    }
    .link-btn {
      font-size: 12px; font-weight: 700; color: var(--on-surface, #191c1e);
      background: none; border: none; cursor: pointer;
      &:hover { text-decoration: underline; }
    }
    .table-wrapper {
      background: var(--surface-container-lowest, #fff);
      border-radius: 12px; border: 1px solid rgba(198, 198, 205, 0.2); overflow: hidden;
    }
    table { width: 100%; border-collapse: collapse; text-align: left; }
    thead { background: var(--surface-container-high, #e6e8ea); }
    th {
      padding: 12px 16px; font-size: 10px; font-weight: 700;
      text-transform: uppercase; color: var(--secondary, #505f76);
    }
    tbody tr { border-bottom: 1px solid var(--surface-container, #eceef0); }
    tbody tr:last-child { border-bottom: none; }
    tbody tr:hover { background: var(--surface-container-low, #f2f4f6); }
    td { padding: 14px 16px; }

    .record-name { font-size: 13px; font-weight: 500; color: var(--on-surface, #191c1e); }
    .record-id { font-size: 10px; color: #94a3b8; }
    .cell-secondary { font-size: 12px; color: var(--secondary, #505f76); }
    .cell-danger { color: var(--error, #ba1a1a) !important; font-weight: 700; }

    .risk-pill {
      display: inline-block; padding: 3px 8px; font-size: 10px; font-weight: 700; border-radius: 4px;
    }
    .risk-high, .risk-critical {
      background: rgba(186, 26, 26, 0.1); color: #93000a;
    }
    .risk-medium {
      background: var(--surface-container-highest, #e0e3e5); color: var(--secondary, #505f76);
    }
    .risk-low {
      background: var(--surface-container-highest, #e0e3e5); color: var(--secondary, #505f76);
    }

    .confidence-cell { display: flex; align-items: center; gap: 6px; }
    .confidence-bar {
      width: 32px; height: 4px; background: var(--surface-container-high, #e6e8ea);
      border-radius: 4px; overflow: hidden;
    }
    .confidence-fill { height: 100%; border-radius: 4px; }
    .confidence-fill.conf-high { background: #16a34a; }
    .confidence-fill.conf-med { background: #f59e0b; }
    .confidence-fill.conf-low { background: var(--error, #ba1a1a); }
    .confidence-text { font-size: 10px; font-weight: 700; }
    .confidence-text.conf-high { color: #16a34a; }
    .confidence-text.conf-med { color: #d97706; }
    .confidence-text.conf-low { color: var(--error, #ba1a1a); }

    .recommended-text { font-size: 10px; font-weight: 700; color: var(--on-surface, #191c1e); }

    /* ─── SIDE CARDS ─── */
    .side-card {
      padding: 24px; background: var(--surface-container-low, #f2f4f6);
      border-radius: 12px; border: 1px solid rgba(198, 198, 205, 0.1);
    }
    .side-card__header { display: flex; align-items: center; gap: 8px; margin-bottom: 16px; }
    .icon-primary { font-size: 20px; color: var(--on-surface, #191c1e); }
    .side-card__title {
      font-size: 10px; font-weight: 700; text-transform: uppercase;
      letter-spacing: 1.5px; color: var(--secondary, #505f76); margin: 0;
    }
    .side-card__desc {
      font-size: 13px; color: var(--on-surface, #191c1e); line-height: 1.6; margin-bottom: 24px;
    }

    .risk-bars { display: flex; flex-direction: column; gap: 16px; }
    .risk-bar-row {}
    .risk-bar-label {
      display: flex; justify-content: space-between; font-size: 12px; font-weight: 700;
      color: var(--on-surface, #191c1e); margin-bottom: 6px;
    }
    .risk-track {
      height: 8px; width: 100%; background: var(--surface-container-high, #e6e8ea);
      border-radius: 8px; overflow: hidden;
    }
    .risk-fill { height: 100%; border-radius: 8px; transition: width 0.5s ease; }
    .risk-fill.high { background: var(--error, #ba1a1a); }
    .risk-fill.medium { background: #f59e0b; }
    .risk-fill.low { background: #16a34a; }

    /* ─── WARNING BOX ─── */
    .warning-box {
      padding: 24px; background: rgba(186, 26, 26, 0.06);
      border-radius: 12px; border-left: 4px solid var(--error, #ba1a1a);
    }
    .warning-box__inner { display: flex; align-items: flex-start; gap: 12px; }
    .warning-icon { color: var(--error, #ba1a1a); font-size: 22px; flex-shrink: 0; margin-top: 2px; }
    .warning-box__title { font-size: 14px; font-weight: 700; color: #93000a; margin: 0 0 4px; }
    .warning-box__text { font-size: 12px; color: rgba(147, 0, 10, 0.8); line-height: 1.5; margin: 4px 0 0; }

    /* ─── IMPACT CARD ─── */
    .impact-card {
      padding: 24px; background: var(--surface-container-lowest, #fff);
      border: 1px solid rgba(198, 198, 205, 0.1); border-radius: 12px;
    }
    .impact-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
    .impact-list li {
      display: flex; align-items: center; gap: 12px; font-size: 12px; font-weight: 500;
      color: var(--on-surface, #191c1e);
      .material-symbols-outlined { font-size: 18px; color: #94a3b8; }
    }

    /* ─── FOOTER ─── */
    .modal-footer {
      padding: 20px 32px; background: var(--surface-container-low, #f2f4f6);
      border-top: 1px solid rgba(198, 198, 205, 0.1);
      display: flex; justify-content: space-between; align-items: center; gap: 16px;
      flex-wrap: wrap;
    }
    .confirm-check {
      display: flex; align-items: center; gap: 8px;
      input { width: 16px; height: 16px; border-radius: 4px; cursor: pointer; accent-color: var(--on-surface, #191c1e); }
      label { font-size: 12px; font-weight: 500; color: var(--secondary, #505f76); cursor: pointer; }
    }
    .footer-actions { display: flex; gap: 12px; }
    .btn-ghost {
      padding: 10px 16px; font-size: 12px; font-weight: 700;
      color: #64748b; background: transparent;
      border: 1px solid rgba(198, 198, 205, 0.3); border-radius: 6px; cursor: pointer;
      &:hover { background: var(--surface-container-high, #e6e8ea); }
    }
    .btn-outline {
      padding: 10px 16px; font-size: 12px; font-weight: 700;
      color: var(--on-surface, #191c1e); background: transparent;
      border: 1px solid rgba(25, 28, 30, 0.2); border-radius: 6px; cursor: pointer;
      &:hover { background: var(--surface-container-high, #e6e8ea); }
    }
    .btn-primary {
      padding: 10px 32px; font-size: 12px; font-weight: 700;
      color: white; background: linear-gradient(135deg, var(--primary, #000), var(--primary-container, #111c2d));
      border: none; border-radius: 6px; cursor: pointer;
      display: flex; align-items: center; gap: 8px;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
      transition: opacity 0.15s;
      &:hover { opacity: 0.9; }
      &:disabled { opacity: 0.4; cursor: not-allowed; }
      .material-symbols-outlined { font-size: 16px; }
    }
  `],
})
export class BulkActionReviewComponent implements OnInit {
  @Input() records: RecordItem[] = [];
  @Input() action = '';
  @Output() confirmed = new EventEmitter<{ action: string; ids: string[] }>();
  @Output() cancelled = new EventEmitter<void>();
  @Output() sendForReview = new EventEmitter<string[]>();

  complianceConfirmed = false;
  riskSummary: RiskSummary = { high: 0, medium: 0, low: 0 };
  departmentsImpacted = 0;
  warnings: string[] = [];

  get actionLabel(): string {
    const labels: Record<string, string> = {
      archive: 'Archive', delete: 'Delete', hold: 'Apply Hold',
      review: 'Mark for Review', assign: 'Assign',
    };
    return labels[this.action] || this.action;
  }

  ngOnInit(): void {
    this.computeRiskSummary();
    this.computeDepartments();
    this.computeWarnings();
  }

  private computeRiskSummary(): void {
    this.riskSummary = { high: 0, medium: 0, low: 0 };
    for (const r of this.records) {
      const level = r.riskLevel?.toLowerCase();
      if (level === 'high' || level === 'critical') this.riskSummary.high++;
      else if (level === 'medium') this.riskSummary.medium++;
      else this.riskSummary.low++;
    }
  }

  private computeDepartments(): void {
    const depts = new Set(this.records.map(r => r.department));
    this.departmentsImpacted = depts.size;
  }

  private computeWarnings(): void {
    const legalHolds = this.records.filter(r => r.legalHold).length;
    const missingMeta = this.records.filter(r => !r.metadata || Object.keys(r.metadata).length === 0).length;
    const highRisk = this.riskSummary.high;

    if (missingMeta > 0) {
      this.warnings.push(`${missingMeta} record${missingMeta > 1 ? 's' : ''} have incomplete metadata.`);
    }
    if (legalHolds > 0 && (this.action === 'archive' || this.action === 'delete')) {
      this.warnings.push(
        `Legal holds detected on ${legalHolds} record${legalHolds > 1 ? 's' : ''}. ${this.actionLabel} may violate retention policies.`
      );
    }
    if (highRisk > 0 && this.action === 'delete') {
      this.warnings.push(`${highRisk} high-risk record${highRisk > 1 ? 's' : ''} flagged — deletion requires elevated review.`);
    }
  }

  riskPercent(level: 'high' | 'medium' | 'low'): number {
    const total = this.records.length || 1;
    return Math.round((this.riskSummary[level] / total) * 100);
  }

  getConfidenceClass(score: number): string {
    if (score >= 80) return 'conf-high';
    if (score >= 50) return 'conf-med';
    return 'conf-low';
  }

  onCancel(): void { this.cancelled.emit(); }

  onConfirm(): void {
    if (!this.complianceConfirmed) return;
    this.confirmed.emit({ action: this.action, ids: this.records.map(r => r.id) });
  }

  onSendForReview(): void {
    this.sendForReview.emit(this.records.map(r => r.id));
  }

  downloadReport(): void {
    const headers = ['Record Name', 'Record ID', 'Type', 'Department', 'Risk', 'Legal Hold', 'AI Confidence', 'Recommended'];
    const rows = this.records.map(r => [
      r.name, r.recordId, r.recordType, r.department, r.riskLevel,
      r.legalHold ? 'Yes' : 'No',
      r.recommendations?.[0]?.confidenceScore?.toString() ?? '',
      r.recommendations?.[0]?.suggestedAction ?? '',
    ]);
    const csv = [headers, ...rows].map(row => row.map(c => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bulk_${this.action}_review_${this.records.length}_records.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
