import { Component, Input, Output, EventEmitter, OnInit, OnChanges } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { RecordItem, AiRecommendation, AuditLog } from '../../core/models/interfaces';

@Component({
  selector: 'app-record-details',
  standalone: true,
  imports: [CommonModule],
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
        <button class="footer-btn primary" (click)="goBack()">Go Back</button>
      </div>
    } @else {
    @if (!isStandalone) {
      <div class="drawer-overlay" (click)="goBack()"></div>
    }
    <aside class="drawer-panel" [class.standalone]="isStandalone">

      <!-- Header -->
      <div class="drawer-header">
        <div>
          <h2 class="drawer-title">Record Details</h2>
          <p class="drawer-subtitle">Viewing: {{ record.name }}</p>
        </div>
        <button class="close-btn" (click)="goBack()">
          <span class="material-symbols-outlined">close</span>
        </button>
      </div>

      <!-- Scrollable Content -->
      <div class="drawer-scroll">

        <!-- Document Preview -->
        <div class="preview-section">
          <div class="doc-preview group">
            <div class="doc-hover-overlay">
              <button class="preview-zoom-btn">
                <span class="material-symbols-outlined">zoom_in</span> Fullscreen Preview
              </button>
            </div>
            <div class="doc-center">
              <span class="material-symbols-outlined doc-icon">{{ getFileTypeIcon() }}</span>
              <p class="doc-filename">{{ record.name }}</p>
              <p class="doc-scanning">Scanning for PII &amp; Legal Obligations...</p>
            </div>
            <div class="doc-faux-texture">
              <div class="faux-line w75"></div>
              <div class="faux-line w100"></div>
              <div class="faux-line w85"></div>
              <div class="faux-line w100"></div>
              <div class="faux-line w60"></div>
            </div>
          </div>
        </div>

        <!-- AI Intelligence Section -->
        <div class="ai-section-wrap">

          <!-- AI Recommendation Card (Dark) -->
          @if (recommendation) {
            <div class="ai-card">
              <span class="ai-card-sparkle material-symbols-outlined">auto_awesome</span>
              <div class="ai-card-top">
                <div class="ai-card-label-row">
                  <span class="material-symbols-outlined ai-bot-icon">smart_toy</span>
                  <h3 class="ai-card-heading">AI Recommendation</h3>
                </div>
                <span class="ai-match-badge">{{ recommendation.confidenceScore }}% Match</span>
              </div>
              <div class="ai-card-action">
                <div class="ai-card-action-label">Suggested Action</div>
                <div class="ai-card-action-row">
                  <span class="ai-card-action-value">{{ recommendation.suggestedAction }} Record</span>
                  <span class="ai-card-policy">via Policy {{ record.policy?.name || 'Unassigned' }}</span>
                </div>
              </div>
              <div class="ai-card-scores">
                <div class="ai-score-box">
                  <div class="ai-score-label">Risk Score</div>
                  <div class="ai-score-value gold">{{ recommendation.riskScore }} <span class="ai-score-max">/ 100</span></div>
                </div>
                <div class="ai-score-box">
                  <div class="ai-score-label">Compliance</div>
                  <div class="ai-score-value white">{{ getComplianceLabel() }}</div>
                </div>
              </div>
            </div>
          } @else {
            <div class="empty-ai">
              <span class="material-symbols-outlined">smart_toy</span>
              <p>AI analysis unavailable</p>
              <button class="footer-btn primary" (click)="runAiAnalysis()">Run AI Analysis</button>
            </div>
          }

          <!-- Explainer List -->
          @if (recommendation) {
            <div class="explainer-section">
              <h4 class="section-heading">Why AI recommended it</h4>
              <ul class="explainer-list">
                @for (reason of explanation?.reasons || recommendation.explanation || []; track reason) {
                  <li class="explainer-item">
                    <span class="material-symbols-outlined explainer-check">check_circle</span>
                    <div>
                      <p class="explainer-text">{{ reason }}</p>
                    </div>
                  </li>
                }
                @if (!(explanation?.reasons?.length || recommendation.explanation?.length)) {
                  <li class="explainer-item">
                    <span class="material-symbols-outlined explainer-check">check_circle</span>
                    <div>
                      <p class="explainer-text">Retention period and policy alignment verified</p>
                    </div>
                  </li>
                }
              </ul>
            </div>

            <!-- Warnings -->
            @if (explanation?.warnings?.length || recommendation.policyMismatches?.length) {
              <div class="warnings-section">
                <h4 class="section-heading warning-heading">
                  <span class="material-symbols-outlined">warning</span> Compliance Findings
                </h4>
                @for (w of explanation?.warnings || recommendation.policyMismatches || []; track w) {
                  <div class="warning-card">
                    <span class="material-symbols-outlined">report</span>
                    <span>{{ w }}</span>
                  </div>
                }
              </div>
            }
          }

          <!-- Record Metadata -->
          <div class="metadata-section">
            <h4 class="section-heading">Record Metadata</h4>
            <div class="meta-rows">
              <div class="meta-row"><span class="meta-key">Creation Date</span><span class="meta-val">{{ record.createdDate | date:'mediumDate' }}</span></div>
              <div class="meta-row"><span class="meta-key">Owner Department</span><span class="meta-val">{{ record.department }}</span></div>
              <div class="meta-row"><span class="meta-key">Record Type</span><span class="meta-val">{{ record.recordType }}</span></div>
              <div class="meta-row"><span class="meta-key">Owner</span><span class="meta-val">{{ record.owner }}</span></div>
              <div class="meta-row"><span class="meta-key">Source System</span><span class="meta-val">{{ record.sourceSystem }}</span></div>
              <div class="meta-row"><span class="meta-key">Sensitivity</span><span class="meta-val"><span class="sensitivity-badge">{{ (record.sensitivity || 'Internal') | uppercase }}</span></span></div>
              <div class="meta-row"><span class="meta-key">Status</span><span class="meta-val">{{ record.status }}</span></div>
              <div class="meta-row"><span class="meta-key">Legal Hold</span><span class="meta-val">{{ record.legalHold ? 'Active' : 'None' }}</span></div>
              <div class="meta-row"><span class="meta-key">Expiry Date</span><span class="meta-val">{{ record.expiryDate | date:'mediumDate' }}</span></div>
              <div class="meta-row"><span class="meta-key">Region</span><span class="meta-val">{{ record.region }}</span></div>
            </div>
          </div>

          <!-- Audit History (Expandable) -->
          <div class="audit-section">
            <button class="audit-toggle" (click)="showAudit = !showAudit">
              <h4 class="section-heading">
                <span class="material-symbols-outlined">history</span> Audit History
                <span class="audit-count" *ngIf="auditLogs.length">({{ auditLogs.length }})</span>
              </h4>
              <span class="material-symbols-outlined audit-chevron" [class.open]="showAudit">expand_more</span>
            </button>
            @if (showAudit) {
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
      </div>

      <!-- Pinned Footer Actions -->
      <div class="drawer-footer">
        <div class="footer-grid">
          <button class="footer-btn primary" (click)="performAction('archive')">
            <span class="material-symbols-outlined">inventory_2</span> Archive
          </button>
          <button class="footer-btn ghost" (click)="acceptRecommendation()">
            <span class="material-symbols-outlined">done_all</span> Accept
          </button>
          <button class="footer-btn ghost" (click)="performAction('hold')">
            <span class="material-symbols-outlined">lock</span> Apply Hold
          </button>
          <button class="footer-btn danger" (click)="performAction('delete')">
            <span class="material-symbols-outlined">delete</span> Delete
          </button>
        </div>
      </div>

    </aside>
    }
  `,
  styles: [`
    :host { display: block; height: 100%; font-family: 'Inter', sans-serif; }

    /* ─── Loading / Error ─── */
    .loading-state, .error-state {
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      height: 100%; color: #64748b;
      .material-symbols-outlined { font-size: 48px; margin-bottom: 12px; }
      p { font-size: 16px; font-weight: 600; margin-bottom: 16px; }
    }
    .spin { animation: rotate 1s linear infinite; }
    @keyframes rotate { 100% { transform: rotate(360deg); } }

    /* ─── Overlay ─── */
    .drawer-overlay {
      position: fixed; inset: 0;
      background: rgba(25, 28, 30, 0.25);
      z-index: 100;
      backdrop-filter: blur(3px);
    }

    /* ─── Drawer Panel (Glass) ─── */
    .drawer-panel {
      position: fixed; top: 0; right: 0;
      width: 450px; height: 100vh;
      backdrop-filter: blur(16px);
      background: rgba(255, 255, 255, 0.85);
      z-index: 101;
      border-radius: 16px 0 0 16px;
      box-shadow: 0 25px 50px rgba(0, 0, 0, 0.15);
      display: flex; flex-direction: column;
      animation: slideIn 0.25s ease-out;
      overflow: hidden;
      border-left: 1px solid rgba(198, 198, 205, 0.1);
    }
    .drawer-panel.standalone {
      position: relative; width: 100%; max-width: 720px;
      height: 100%; margin: 0 auto;
      background: #fff; box-shadow: none; animation: none;
      border-radius: 0;
    }
    @keyframes slideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }

    /* ─── Header ─── */
    .drawer-header {
      padding: 24px 24px 16px;
      background: rgba(242, 244, 246, 0.5);
      border-bottom: 1px solid rgba(198, 198, 205, 0.1);
      display: flex; justify-content: space-between; align-items: center;
      flex-shrink: 0;
    }
    .drawer-title {
      font-family: 'Manrope', sans-serif;
      font-size: 20px; font-weight: 700;
      color: #191c1e; margin: 0 0 2px;
    }
    .drawer-subtitle {
      font-size: 11px; color: #505f76;
      font-weight: 500; text-transform: uppercase;
      letter-spacing: 0.02em; margin: 0;
    }
    .close-btn {
      width: 32px; height: 32px;
      border: none; background: transparent;
      border-radius: 50%; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      transition: background 0.15s;
      .material-symbols-outlined { font-size: 20px; color: #191c1e; }
      &:hover { background: #e6e8ea; }
    }

    /* ─── Scrollable Content ─── */
    .drawer-scroll {
      flex: 1; overflow-y: auto;
      &::-webkit-scrollbar { width: 5px; }
      &::-webkit-scrollbar-track { background: transparent; }
      &::-webkit-scrollbar-thumb { background: #e0e3e5; border-radius: 10px; }
    }

    /* ─── Document Preview ─── */
    .preview-section { padding: 16px 24px; }
    .doc-preview {
      aspect-ratio: 16 / 7;
      background: #e0e3e5;
      border-radius: 12px;
      border: 1px solid rgba(198, 198, 205, 0.2);
      display: flex; align-items: center; justify-content: center;
      position: relative; overflow: hidden;
      cursor: pointer;
    }
    .doc-hover-overlay {
      position: absolute; inset: 0;
      background: linear-gradient(to top, rgba(15, 23, 42, 0.6), transparent);
      z-index: 2; opacity: 0;
      transition: opacity 0.2s;
      display: flex; align-items: flex-end; padding: 16px;
    }
    .doc-preview:hover .doc-hover-overlay { opacity: 1; }
    .preview-zoom-btn {
      background: #fff; color: #191c1e;
      padding: 6px 12px; border-radius: 4px;
      font-size: 11px; font-weight: 700;
      border: none; cursor: pointer;
      display: flex; align-items: center; gap: 6px;
      font-family: inherit;
      .material-symbols-outlined { font-size: 14px; }
    }
    .doc-center {
      text-align: center; padding: 12px; z-index: 1;
    }
    .doc-icon {
      font-size: 32px; color: #94a3b8; margin-bottom: 4px;
      display: block;
      font-variation-settings: 'FILL' 0;
    }
    .doc-filename {
      font-size: 10px; font-weight: 700;
      color: #64748b; text-transform: uppercase;
      margin: 0 0 2px;
    }
    .doc-scanning {
      font-size: 9px; color: #94a3b8; margin: 0;
    }
    .doc-faux-texture {
      position: absolute;
      inset: 16px;
      background: #fff;
      box-shadow: 0 4px 12px rgba(0,0,0,0.08);
      pointer-events: none;
      padding: 10px;
      opacity: 0.5;
    }
    .faux-line {
      height: 4px; background: #f1f5f9;
      border-radius: 3px; margin-bottom: 6px;
    }
    .w100 { width: 100%; }
    .w85  { width: 83%; }
    .w75  { width: 75%; }
    .w60  { width: 60%; }

    /* ─── AI Section Wrapper ─── */
    .ai-section-wrap { padding: 0 24px 24px; }

    /* ─── AI Recommendation Card (Dark) ─── */
    .ai-card {
      background: #111c2d; color: #fff;
      padding: 24px; border-radius: 16px;
      position: relative; overflow: hidden;
      margin-bottom: 24px;
    }
    .ai-card-sparkle {
      position: absolute; right: -16px; top: -16px;
      font-size: 120px; opacity: 0.08;
      pointer-events: none;
      font-variation-settings: 'FILL' 1;
    }
    .ai-card-top {
      display: flex; justify-content: space-between;
      align-items: center; margin-bottom: 16px;
    }
    .ai-card-label-row {
      display: flex; align-items: center; gap: 8px;
    }
    .ai-bot-icon {
      font-size: 18px; color: #fcdeb5;
      font-variation-settings: 'FILL' 1;
    }
    .ai-card-heading {
      font-size: 11px; font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      margin: 0;
    }
    .ai-match-badge {
      padding: 4px 10px;
      background: #fcdeb5; color: #271901;
      font-size: 10px; font-weight: 800;
      border-radius: 4px; text-transform: uppercase;
    }
    .ai-card-action { margin-bottom: 16px; }
    .ai-card-action-label {
      font-size: 10px; color: #79849a;
      font-weight: 700; text-transform: uppercase;
      letter-spacing: 0.1em; margin-bottom: 4px;
    }
    .ai-card-action-row {
      display: flex; align-items: baseline; gap: 8px;
    }
    .ai-card-action-value {
      font-family: 'Manrope', sans-serif;
      font-size: 24px; font-weight: 800;
    }
    .ai-card-policy {
      font-size: 12px; color: #79849a;
    }
    .ai-card-scores {
      display: grid; grid-template-columns: 1fr 1fr; gap: 16px;
    }
    .ai-score-box {
      background: rgba(255, 255, 255, 0.1);
      padding: 12px; border-radius: 12px;
      border: 1px solid rgba(255, 255, 255, 0.05);
    }
    .ai-score-label {
      font-size: 10px; color: #79849a;
      font-weight: 700; text-transform: uppercase;
      letter-spacing: 0.1em;
    }
    .ai-score-value {
      font-family: 'Manrope', sans-serif;
      font-size: 20px; font-weight: 700;
      margin-top: 4px;
    }
    .ai-score-value.gold { color: #fcdeb5; }
    .ai-score-value.white { color: #fff; }
    .ai-score-max {
      font-size: 10px; color: rgba(255,255,255,0.5);
      font-weight: 400;
    }

    .empty-ai {
      text-align: center; padding: 40px; color: #76777d;
      .material-symbols-outlined { font-size: 48px; margin-bottom: 12px; }
      p { margin-bottom: 16px; font-size: 14px; }
    }

    /* ─── Explainer Section ─── */
    .section-heading {
      font-size: 11px; font-weight: 700;
      color: #505f76; text-transform: uppercase;
      letter-spacing: 0.1em; margin: 0 0 16px;
      display: flex; align-items: center; gap: 6px;
      .material-symbols-outlined { font-size: 16px; }
    }
    .warning-heading .material-symbols-outlined { color: #ba1a1a; }

    .explainer-section { margin-bottom: 24px; }
    .explainer-list {
      list-style: none; padding: 0; margin: 0;
      display: flex; flex-direction: column; gap: 12px;
    }
    .explainer-item {
      display: flex; gap: 12px;
    }
    .explainer-check {
      font-size: 16px; color: #000;
      flex-shrink: 0; margin-top: 2px;
    }
    .explainer-text {
      font-size: 13px; font-weight: 600;
      color: #191c1e; line-height: 1.4;
      margin: 0;
    }

    /* ─── Warnings ─── */
    .warnings-section { margin-bottom: 24px; }
    .warning-card {
      display: flex; align-items: flex-start; gap: 8px;
      padding: 10px 14px;
      background: rgba(186, 26, 26, 0.05);
      border-radius: 8px; margin-bottom: 6px;
      font-size: 13px; color: #191c1e;
      .material-symbols-outlined { font-size: 16px; color: #ba1a1a; flex-shrink: 0; margin-top: 2px; }
    }

    /* ─── Metadata ─── */
    .metadata-section {
      padding-top: 24px;
      border-top: 1px solid rgba(198, 198, 205, 0.15);
      margin-bottom: 24px;
    }
    .meta-rows {
      display: flex; flex-direction: column; gap: 8px;
    }
    .meta-row {
      display: flex; justify-content: space-between;
      font-size: 12px; padding: 2px 0;
    }
    .meta-key { color: #505f76; }
    .meta-val { font-weight: 500; color: #191c1e; text-align: right; }
    .sensitivity-badge {
      padding: 2px 8px;
      background: #e6e8ea;
      border-radius: 4px;
      font-size: 10px; font-weight: 700;
    }

    /* ─── Audit (Expandable) ─── */
    .audit-section {
      border-top: 1px solid rgba(198, 198, 205, 0.15);
      padding-top: 16px;
    }
    .audit-toggle {
      display: flex; justify-content: space-between;
      align-items: center; width: 100%;
      background: none; border: none;
      cursor: pointer; padding: 0 0 12px;
      font-family: inherit;
    }
    .audit-toggle .section-heading { margin: 0; }
    .audit-count { color: #76777d; font-weight: 500; }
    .audit-chevron {
      font-size: 20px; color: #76777d;
      transition: transform 0.2s;
    }
    .audit-chevron.open { transform: rotate(180deg); }

    .audit-timeline { position: relative; padding-left: 24px; padding-bottom: 8px; }
    .timeline-item {
      position: relative; padding-bottom: 16px;
      padding-left: 16px;
      border-left: 2px solid #e6e8ea;
    }
    .timeline-dot {
      position: absolute; left: -6px; top: 4px;
      width: 10px; height: 10px;
      background: #111c2d; border-radius: 50%;
      border: 2px solid #fff;
    }
    .timeline-content { display: flex; flex-direction: column; gap: 2px; }
    .timeline-date { font-size: 11px; color: #76777d; }
    .timeline-action { font-size: 13px; font-weight: 500; color: #191c1e; }
    .timeline-actor { font-size: 12px; color: #45464d; }
    .timeline-notes { font-size: 11px; color: #76777d; font-style: italic; }
    .no-logs { color: #76777d; font-size: 13px; text-align: center; padding: 16px; }

    /* ─── Pinned Footer ─── */
    .drawer-footer {
      padding: 24px;
      background: #fff;
      border-top: 1px solid rgba(198, 198, 205, 0.1);
      flex-shrink: 0;
    }
    .footer-grid {
      display: grid; grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .footer-btn {
      padding: 12px 16px;
      border-radius: 12px;
      font-size: 12px; font-weight: 700;
      font-family: inherit;
      display: flex; align-items: center;
      justify-content: center; gap: 8px;
      cursor: pointer; transition: all 0.15s;
      border: none;
      .material-symbols-outlined { font-size: 16px; }
    }
    .footer-btn.primary {
      background: #000; color: #fff;
      &:hover { opacity: 0.9; }
    }
    .footer-btn.ghost {
      background: #fff; color: #191c1e;
      border: 1px solid rgba(198, 198, 205, 0.3);
      &:hover { background: #f2f4f6; }
    }
    .footer-btn.danger {
      background: #ffdad6; color: #93000a;
      &:hover { opacity: 0.8; }
    }

    /* ─── Responsive ─── */
    @media (max-width: 520px) {
      .drawer-panel { width: 100%; border-radius: 0; }
    }
  `],
})
export class RecordDetailsComponent implements OnInit, OnChanges {
  @Input() record!: RecordItem;
  @Output() close = new EventEmitter<void>();
  @Output() actionTaken = new EventEmitter<void>();

  isStandalone = false;
  loading = false;
  showAudit = false;
  recommendation: AiRecommendation | null = null;
  explanation: any = null;
  auditLogs: AuditLog[] = [];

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

  getFileTypeIcon(): string {
    const ext = (this.record?.name || '').split('.').pop()?.toLowerCase();
    if (ext === 'pdf') return 'picture_as_pdf';
    if (ext === 'xlsx' || ext === 'xls' || ext === 'csv') return 'receipt_long';
    if (ext === 'zip') return 'folder_shared';
    if (ext === 'log') return 'terminal';
    return 'contract';
  }

  getComplianceLabel(): string {
    if (!this.recommendation) return 'N/A';
    const score = this.recommendation.riskScore || 0;
    if (score <= 30) return 'Nominal';
    if (score <= 60) return 'Moderate';
    if (score <= 80) return 'Elevated';
    return 'Critical';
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
