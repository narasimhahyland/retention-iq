import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { ClassificationResult } from '../../core/models/interfaces';

interface QueueFile {
  name: string;
  progress: number;
  status: 'processing' | 'waiting' | 'done';
}

interface ClassifiedRecord {
  fileName: string;
  scannedAgo: string;
  fileSize: string;
  batchId: string;
  confidence: number;
  riskLevel: 'High' | 'Medium' | 'Low';
  detectedType: string;
  suggestedPolicy: string;
  retentionEnd: string;
  suggestedAction: string;
  alerts: { type: 'error' | 'info' | 'success'; icon: string; text: string }[];
  accepted: boolean;
}

@Component({
  selector: 'app-intake-scan',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="intake">

      <!-- ─── PAGE HEADER ─── -->
      <div class="page-header">
        <div class="page-header__left">
          <h1 class="page-title">AI Intake Scan</h1>
          <p class="page-subtitle">Automatically classify incoming records and assign retention recommendations.</p>
        </div>
        <div class="page-header__actions">
          <button class="btn btn--outline" (click)="viewQueue = !viewQueue">
            <span class="material-symbols-outlined">queue</span> View Processing Queue
          </button>
          <button class="btn btn--outline" (click)="scanNewRecords()">
            <span class="material-symbols-outlined">radar</span> Scan New Records
          </button>
          <button class="btn btn--primary" (click)="fileInput.click()">
            <span class="material-symbols-outlined">cloud_upload</span> Upload File
          </button>
        </div>
      </div>

      <!-- ─── UPLOAD ZONE + FILE QUEUE ─── -->
      <div class="upload-row">
        <!-- Drag & Drop Area -->
        <div class="upload-zone"
             [class.upload-zone--active]="isDragging"
             (dragover)="onDragOver($event)"
             (dragleave)="isDragging = false"
             (drop)="onDrop($event)"
             (click)="fileInput.click()">
          <input type="file" #fileInput multiple hidden (change)="onFilesSelected($event)" />
          <span class="material-symbols-outlined upload-zone__icon">cloud_upload</span>
          <p class="upload-zone__title">Drag and drop records here</p>
          <p class="upload-zone__sub">Support for PDF, DOCX, and JPG batch uploads. Files are automatically processed by the AI classification engine.</p>
          <button class="btn btn--outline upload-zone__btn" (click)="$event.stopPropagation(); fileInput.click()">Select Files to Process</button>
        </div>

        <!-- File Queue -->
        <div class="file-queue">
          <div class="file-queue__header">
            <span class="file-queue__title">File Queue</span>
            <span class="file-queue__badge">{{ queueFiles.length }} Active</span>
          </div>
          <div class="file-queue__list">
            @for (file of queueFiles; track file.name) {
              <div class="queue-item">
                <div class="queue-item__icon">
                  @if (file.status === 'processing') {
                    <span class="material-symbols-outlined spin">progress_activity</span>
                  } @else if (file.status === 'done') {
                    <span class="material-symbols-outlined queue-item__done">check_circle</span>
                  } @else {
                    <span class="material-symbols-outlined queue-item__wait">schedule</span>
                  }
                </div>
                <div class="queue-item__info">
                  <span class="queue-item__name">{{ file.name }}</span>
                  @if (file.status === 'processing') {
                    <span class="queue-item__progress">{{ file.progress }}%</span>
                  } @else {
                    <span class="queue-item__status">{{ file.status === 'done' ? 'Complete' : 'Waiting...' }}</span>
                  }
                </div>
              </div>
            }
            @if (queueFiles.length === 0) {
              <p class="queue-empty">No files in queue</p>
            }
          </div>
          <div class="file-queue__footer">
            <span class="file-queue__label">Scan Status</span>
            <span class="file-queue__engine">
              <span class="engine-dot"></span> AI Engine Online
            </span>
          </div>
        </div>
      </div>

      <!-- ─── CLASSIFICATION RESULTS ─── -->
      <div class="results-section">
        <div class="results-header">
          <h2 class="results-title">Recent Classification Results</h2>
          <div class="results-actions">
            <button class="btn btn--outline btn--sm" (click)="exportLog()">Export Log</button>
            <button class="btn btn--dark btn--sm" (click)="approveAll()">Approve All ({{ classifiedRecords.length }})</button>
          </div>
        </div>

        <div class="results-list">
          @for (record of classifiedRecords; track record.fileName; let i = $index) {
            <div class="result-card" [class.result-card--accepted]="record.accepted">

              <!-- Card Header -->
              <div class="result-card__header">
                <div class="result-card__file">
                  <div class="result-card__icon">
                    <span class="material-symbols-outlined">description</span>
                  </div>
                  <div>
                    <div class="result-card__name-row">
                      <span class="result-card__name">{{ record.fileName }}</span>
                      @if (!record.accepted && record.alerts.length > 0) {
                        <span class="action-badge">Action Required</span>
                      }
                      @if (record.accepted) {
                        <span class="accepted-badge">Accepted</span>
                      }
                    </div>
                    <p class="result-card__meta">Scanned {{ record.scannedAgo }} &bull; {{ record.fileSize }} &bull; Batch #{{ record.batchId }}</p>
                  </div>
                </div>
                <div class="result-card__scores">
                  <div class="result-card__confidence">
                    <span class="confidence-label">CONFIDENCE</span>
                    <span class="confidence-value">{{ record.confidence }}%</span>
                  </div>
                  <div class="result-card__risk">
                    <span class="risk-label">RISK LEVEL</span>
                    <span class="risk-value" [class]="'risk--' + record.riskLevel.toLowerCase()">
                      <span class="material-symbols-outlined risk-arrow">
                        {{ record.riskLevel === 'Low' ? 'arrow_downward' : record.riskLevel === 'High' ? 'arrow_upward' : 'arrow_upward' }}
                      </span>
                      {{ record.riskLevel }}
                    </span>
                  </div>
                </div>
              </div>

              <!-- Detail Grid -->
              <div class="result-card__details">
                <div class="detail-cell">
                  <span class="detail-cell__label">DETECTED TYPE</span>
                  <span class="detail-cell__value">{{ record.detectedType }}</span>
                </div>
                <div class="detail-cell">
                  <span class="detail-cell__label">SUGGESTED POLICY</span>
                  <span class="detail-cell__value">{{ record.suggestedPolicy }}</span>
                </div>
                <div class="detail-cell">
                  <span class="detail-cell__label">RETENTION END</span>
                  <span class="detail-cell__value">{{ record.retentionEnd }}</span>
                </div>
                <div class="detail-cell">
                  <span class="detail-cell__label">SUGGESTED ACTION</span>
                  <span class="detail-cell__value">{{ record.suggestedAction }}</span>
                </div>
              </div>

              <!-- Alerts -->
              @for (alert of record.alerts; track alert.text) {
                <div class="result-alert" [class]="'result-alert--' + alert.type">
                  <span class="material-symbols-outlined result-alert__icon">{{ alert.icon }}</span>
                  <span class="result-alert__text">{{ alert.text }}</span>
                </div>
              }

              <!-- Actions -->
              @if (!record.accepted) {
                <div class="result-card__actions">
                  <div class="result-card__actions-left">
                    <button class="btn btn--outline btn--sm" (click)="editMetadata(record)">
                      <span class="material-symbols-outlined">edit</span> Edit Metadata
                    </button>
                    <button class="btn btn--outline btn--sm" (click)="sendToReview(record)">
                      <span class="material-symbols-outlined">forward_to_inbox</span> Send to Review
                    </button>
                  </div>
                  <div class="result-card__actions-right">
                    <button class="btn btn--outline btn--sm" (click)="applyPolicyOnly(record)">Apply Policy Only</button>
                    <button class="btn btn--dark btn--sm" (click)="acceptClassification(record)">
                      <span class="material-symbols-outlined">check_circle</span> Accept Classification
                    </button>
                  </div>
                </div>
              }
            </div>
          }
        </div>
      </div>

      <!-- ─── BOTTOM BATCH BAR ─── -->
      <div class="batch-bar">
        <div class="batch-bar__left">
          <span class="batch-dot"></span>
          <span class="batch-bar__status">Batch Classification Complete</span>
          <span class="batch-bar__count">{{ acceptedCount }} records ready for final commit</span>
        </div>
        <div class="batch-bar__right">
          <button class="btn btn--ghost" (click)="discardBatch()">Discard Batch</button>
          <button class="btn btn--primary" (click)="commitBatch()">
            <span class="material-symbols-outlined">publish</span> Commit Records to Archive
          </button>
        </div>
      </div>

    </div>
  `,
  styles: [`
    @import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Inter:wght@400;500;600&display=swap');

    :host { display: block; }
    .intake { font-family: 'Inter', sans-serif; color: #191c1e; }

    /* ─── PAGE HEADER ─── */
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 32px; }
    .page-title { font-family: 'Manrope', sans-serif; font-size: 24px; font-weight: 800; margin: 0; }
    .page-subtitle { font-size: 13px; color: #505f76; margin: 4px 0 0; }
    .page-header__actions { display: flex; gap: 8px; }

    /* ─── BUTTONS ─── */
    .btn {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 10px 16px; font-size: 12px; font-weight: 600;
      border-radius: 8px; cursor: pointer; font-family: 'Inter', sans-serif;
      border: none; transition: all 0.15s;
      .material-symbols-outlined { font-size: 18px; }
    }
    .btn--sm { padding: 8px 14px; font-size: 11px; .material-symbols-outlined { font-size: 16px; } }
    .btn--outline { background: #fff; border: 1px solid rgba(198,198,205,0.4); color: #191c1e; &:hover { background: #f2f4f6; } }
    .btn--primary { background: linear-gradient(135deg, #0f172a, #1e293b); color: #fff; &:hover { opacity: 0.9; } }
    .btn--dark { background: #0f172a; color: #fff; &:hover { background: #1e293b; } }
    .btn--ghost { background: transparent; color: #505f76; &:hover { background: #f2f4f6; } }

    /* ─── UPLOAD ROW ─── */
    .upload-row { display: grid; grid-template-columns: 1fr 280px; gap: 24px; margin-bottom: 40px; }

    .upload-zone {
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      padding: 48px 24px; border: 2px dashed rgba(198,198,205,0.4);
      border-radius: 12px; background: #fff; cursor: pointer;
      transition: all 0.2s; min-height: 200px;
      &:hover { border-color: #94a3b8; background: #f7f9fb; }
    }
    .upload-zone--active { border-color: #0f172a; background: #f0f4ff; }
    .upload-zone__icon { font-size: 48px; color: #94a3b8; margin-bottom: 12px; }
    .upload-zone__title { font-size: 15px; font-weight: 700; margin: 0 0 6px; }
    .upload-zone__sub { font-size: 12px; color: #64748b; text-align: center; max-width: 420px; margin: 0 0 20px; line-height: 1.5; }
    .upload-zone__btn { pointer-events: auto; }

    /* ─── FILE QUEUE ─── */
    .file-queue {
      background: #fff; border-radius: 12px;
      border: 1px solid rgba(198,198,205,0.2); box-shadow: 0 1px 3px rgba(0,0,0,0.06);
      display: flex; flex-direction: column;
    }
    .file-queue__header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 16px 20px; border-bottom: 1px solid #eceef0;
    }
    .file-queue__title { font-size: 14px; font-weight: 700; }
    .file-queue__badge {
      font-size: 10px; font-weight: 700; background: #f1f5f9;
      color: #505f76; padding: 3px 10px; border-radius: 20px;
    }
    .file-queue__list { flex: 1; padding: 12px 20px; display: flex; flex-direction: column; gap: 12px; }
    .queue-item { display: flex; align-items: center; gap: 12px; }
    .queue-item__icon {
      .material-symbols-outlined { font-size: 20px; color: #94a3b8; }
    }
    .queue-item__done { color: #16a34a !important; }
    .queue-item__wait { color: #94a3b8 !important; }
    .queue-item__info { display: flex; justify-content: space-between; flex: 1; }
    .queue-item__name { font-size: 13px; font-weight: 500; }
    .queue-item__progress { font-size: 12px; font-weight: 700; color: #0f172a; }
    .queue-item__status { font-size: 12px; color: #94a3b8; }
    .queue-empty { font-size: 12px; color: #94a3b8; text-align: center; padding: 20px 0; }

    .spin { animation: rotate 1s linear infinite; }
    @keyframes rotate { 100% { transform: rotate(360deg); } }

    .file-queue__footer {
      padding: 14px 20px; border-top: 1px solid #eceef0;
      display: flex; justify-content: space-between; align-items: center;
    }
    .file-queue__label { font-size: 11px; color: #94a3b8; }
    .file-queue__engine { font-size: 12px; font-weight: 600; color: #16a34a; display: flex; align-items: center; gap: 6px; }
    .engine-dot { width: 8px; height: 8px; border-radius: 50%; background: #16a34a; }

    /* ─── RESULTS SECTION ─── */
    .results-section { margin-bottom: 80px; }
    .results-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
    .results-title { font-family: 'Manrope', sans-serif; font-size: 20px; font-weight: 800; margin: 0; }
    .results-actions { display: flex; gap: 8px; }
    .results-list { display: flex; flex-direction: column; gap: 16px; }

    /* ─── RESULT CARD ─── */
    .result-card {
      background: #fff; border-radius: 12px;
      border: 1px solid rgba(198,198,205,0.2); box-shadow: 0 1px 3px rgba(0,0,0,0.06);
      overflow: hidden;
    }
    .result-card--accepted { opacity: 0.6; }

    .result-card__header {
      display: flex; justify-content: space-between; align-items: flex-start;
      padding: 24px 24px 16px;
    }
    .result-card__file { display: flex; gap: 16px; align-items: flex-start; }
    .result-card__icon {
      width: 44px; height: 44px; background: #f1f5f9; border-radius: 10px;
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
      .material-symbols-outlined { font-size: 24px; color: #64748b; }
    }
    .result-card__name-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .result-card__name { font-size: 15px; font-weight: 700; color: #0f172a; }
    .action-badge {
      font-size: 10px; font-weight: 700; text-transform: uppercase;
      background: #fef2f2; color: #dc2626; padding: 3px 10px; border-radius: 4px;
    }
    .accepted-badge {
      font-size: 10px; font-weight: 700; text-transform: uppercase;
      background: #dcfce7; color: #16a34a; padding: 3px 10px; border-radius: 4px;
    }
    .result-card__meta { font-size: 12px; color: #64748b; margin: 4px 0 0; }

    .result-card__scores { display: flex; gap: 32px; flex-shrink: 0; }
    .result-card__confidence, .result-card__risk { text-align: right; }
    .confidence-label, .risk-label {
      display: block; font-size: 9px; font-weight: 700; text-transform: uppercase;
      letter-spacing: 0.5px; color: #94a3b8; margin-bottom: 2px;
    }
    .confidence-value { font-family: 'Manrope', sans-serif; font-size: 28px; font-weight: 800; color: #0f172a; }
    .risk-value {
      font-size: 14px; font-weight: 700; display: flex; align-items: center; gap: 2px; justify-content: flex-end;
    }
    .risk-arrow { font-size: 16px; }
    .risk--high { color: #dc2626; }
    .risk--medium { color: #d97706; }
    .risk--low { color: #16a34a; }

    /* ─── DETAIL GRID ─── */
    .result-card__details {
      display: grid; grid-template-columns: repeat(4, 1fr); gap: 24px;
      margin: 0 24px; padding: 16px 20px;
      background: #f7f9fb; border-radius: 8px; border: 1px solid rgba(198,198,205,0.1);
    }
    .detail-cell__label {
      font-size: 10px; font-weight: 700; text-transform: uppercase;
      letter-spacing: 0.3px; color: #505f76; margin-bottom: 4px; display: block;
    }
    .detail-cell__value { font-size: 14px; font-weight: 600; display: block; }

    /* ─── ALERTS ─── */
    .result-alert {
      display: flex; align-items: center; gap: 10px;
      margin: 12px 24px; padding: 12px 16px; border-radius: 8px; font-size: 13px;
    }
    .result-alert__icon { font-size: 18px; flex-shrink: 0; }
    .result-alert--error {
      background: #fef2f2; color: #991b1b;
      .result-alert__icon { color: #dc2626; }
    }
    .result-alert--info {
      background: #eff6ff; color: #1e40af;
      .result-alert__icon { color: #3b82f6; }
    }
    .result-alert--success {
      background: #f0fdf4; color: #166534;
      .result-alert__icon { color: #16a34a; }
    }

    /* ─── CARD ACTIONS ─── */
    .result-card__actions {
      display: flex; justify-content: space-between; align-items: center;
      padding: 16px 24px 20px; gap: 12px;
    }
    .result-card__actions-left, .result-card__actions-right { display: flex; gap: 8px; }

    /* ─── BATCH BAR ─── */
    .batch-bar {
      position: fixed; bottom: 0; left: 0; right: 0;
      background: #fff; border-top: 1px solid #eceef0;
      padding: 16px 32px; display: flex; justify-content: space-between; align-items: center;
      box-shadow: 0 -4px 16px rgba(0,0,0,0.06); z-index: 50;
    }
    .batch-bar__left { display: flex; align-items: center; gap: 12px; }
    .batch-dot { width: 10px; height: 10px; border-radius: 50%; background: #16a34a; }
    .batch-bar__status { font-size: 14px; font-weight: 700; }
    .batch-bar__count { font-size: 13px; color: #64748b; }
    .batch-bar__right { display: flex; gap: 12px; }

    @media (max-width: 900px) {
      .page-header { flex-direction: column; gap: 16px; }
      .upload-row { grid-template-columns: 1fr; }
      .result-card__header { flex-direction: column; gap: 16px; }
      .result-card__details { grid-template-columns: 1fr 1fr; }
      .result-card__actions { flex-direction: column; }
    }
  `],
})
export class IntakeScanComponent {
  isDragging = false;
  viewQueue = true;

  queueFiles: QueueFile[] = [
    { name: 'Contract_Renewal_V2.pdf', progress: 65, status: 'processing' },
    { name: 'Inventory_List_Q4.xlsx', progress: 0, status: 'waiting' },
    { name: 'Tax_Report_2023.pdf', progress: 0, status: 'waiting' },
  ];

  classifiedRecords: ClassifiedRecord[] = [
    {
      fileName: 'Employee_Exit_Form_2026.pdf',
      scannedAgo: '2 minutes ago', fileSize: '1.2 MB', batchId: '9921',
      confidence: 82, riskLevel: 'Medium',
      detectedType: 'Human Resources Record',
      suggestedPolicy: 'POL-HR-EXIT (T+7 Years)',
      retentionEnd: 'Pending Date Calc',
      suggestedAction: 'Manual Review Required',
      alerts: [
        { type: 'error', icon: 'error', text: 'Missing Metadata: Termination Date not found in document. Required for retention calculation.' },
        { type: 'info', icon: 'info', text: 'PII Detected: Employee SSN and Address found. Encryption policy applied to record storage.' },
      ],
      accepted: false,
    },
    {
      fileName: 'Receipt_AMZ_29384.jpg',
      scannedAgo: '5 minutes ago', fileSize: '1.1 MB', batchId: '9921',
      confidence: 99, riskLevel: 'Low',
      detectedType: 'Expense Receipt',
      suggestedPolicy: 'POL-FIN (Tax Compliance)',
      retentionEnd: 'Apr 2033',
      suggestedAction: 'Auto-Archive',
      alerts: [
        { type: 'success', icon: 'check_circle', text: 'All metadata fields populated. Classification confidence exceeds threshold.' },
      ],
      accepted: false,
    },
    {
      fileName: 'FY24_Q3_Vendor_Agreement.pdf',
      scannedAgo: '8 minutes ago', fileSize: '2.4 MB', batchId: '9921',
      confidence: 98, riskLevel: 'Low',
      detectedType: 'Legal Contract',
      suggestedPolicy: 'POL-772 (7yr Ret.)',
      retentionEnd: 'Jun 2031',
      suggestedAction: 'Auto-Archive',
      alerts: [],
      accepted: false,
    },
    {
      fileName: 'Project_Alpha_Memo_Final.docx',
      scannedAgo: '12 minutes ago', fileSize: '842 KB', batchId: '9921',
      confidence: 64, riskLevel: 'Medium',
      detectedType: 'Strategic Communications',
      suggestedPolicy: 'Multiple Matches (POL-03, POL-09)',
      retentionEnd: 'Pending Date Calc',
      suggestedAction: 'Manual Review Required',
      alerts: [
        { type: 'error', icon: 'error', text: 'Missing Metadata: Effective Date not found. Required for policy assignment.' },
      ],
      accepted: false,
    },
  ];

  get acceptedCount(): number {
    return this.classifiedRecords.filter(r => r.accepted).length;
  }

  constructor(private api: ApiService, private router: Router) {}

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging = true;
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging = false;
    const files = event.dataTransfer?.files;
    if (files?.length) {
      this.processFiles(files);
    }
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) {
      this.processFiles(input.files);
      input.value = '';
    }
  }

  private processFiles(files: FileList): void {
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      this.queueFiles.unshift({ name: file.name, progress: 0, status: 'processing' });
      this.classifyFile(file.name, i);
    }
  }

  private classifyFile(fileName: string, queueIndex: number): void {
    const queueItem = this.queueFiles[queueIndex];
    const progressInterval = setInterval(() => {
      if (queueItem.progress < 90) queueItem.progress += Math.floor(Math.random() * 20) + 5;
      else clearInterval(progressInterval);
    }, 300);

    this.api.classifyFile(fileName).subscribe({
      next: (r: ClassificationResult) => {
        clearInterval(progressInterval);
        queueItem.progress = 100;
        queueItem.status = 'done';
        const c = r.classification;
        const alerts: ClassifiedRecord['alerts'] = [];
        if (c.warnings?.length) {
          c.warnings.forEach(w => {
            if (w.toLowerCase().includes('missing')) alerts.push({ type: 'error', icon: 'error', text: w });
            else if (w.toLowerCase().includes('pii')) alerts.push({ type: 'info', icon: 'info', text: w });
            else alerts.push({ type: 'info', icon: 'info', text: w });
          });
        }
        this.classifiedRecords.unshift({
          fileName: r.fileName, scannedAgo: 'Just now', fileSize: '',
          batchId: '9921', confidence: c.confidence,
          riskLevel: c.riskLevel as any || 'Medium',
          detectedType: c.recordType, suggestedPolicy: c.suggestedPolicy,
          retentionEnd: 'Pending Date Calc', suggestedAction: c.suggestedAction,
          alerts, accepted: false,
        });
      },
      error: () => {
        clearInterval(progressInterval);
        queueItem.status = 'waiting';
      },
    });
  }

  scanNewRecords(): void {
    const names = ['Audit_Report_2026.pdf', 'NDA_Client_Alpha.docx', 'Insurance_Claim_Form.pdf'];
    const name = names[Math.floor(Math.random() * names.length)];
    this.queueFiles.unshift({ name, progress: 0, status: 'processing' });
    this.classifyFile(name, 0);
  }

  acceptClassification(record: ClassifiedRecord): void {
    record.accepted = true;
  }

  applyPolicyOnly(record: ClassifiedRecord): void {
    record.accepted = true;
    record.alerts = [{ type: 'success', icon: 'check_circle', text: 'Policy applied. Record queued for archival.' }];
  }

  editMetadata(record: ClassifiedRecord): void {
    record.alerts = record.alerts.filter(a => a.type !== 'error');
    if (record.alerts.length === 0) {
      record.alerts.push({ type: 'success', icon: 'check_circle', text: 'Metadata updated. Ready for classification.' });
    }
    record.retentionEnd = 'Apr 2033';
    record.suggestedAction = 'Auto-Archive';
  }

  sendToReview(record: ClassifiedRecord): void {
    record.accepted = true;
    record.alerts = [{ type: 'info', icon: 'forward_to_inbox', text: 'Sent to compliance review queue.' }];
  }

  approveAll(): void {
    this.classifiedRecords.forEach(r => r.accepted = true);
  }

  exportLog(): void {
    const headers = ['File Name', 'Confidence', 'Risk', 'Type', 'Policy', 'Action'];
    const rows = this.classifiedRecords.map(r => [
      r.fileName, r.confidence.toString(), r.riskLevel, r.detectedType, r.suggestedPolicy, r.suggestedAction,
    ]);
    const csv = [headers, ...rows].map(row => row.map(c => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'intake_scan_log.csv'; a.click();
    URL.revokeObjectURL(url);
  }

  discardBatch(): void {
    if (confirm('Discard all classified records in this batch?')) {
      this.classifiedRecords = [];
      this.queueFiles = [];
    }
  }

  commitBatch(): void {
    const accepted = this.classifiedRecords.filter(r => r.accepted);
    if (accepted.length === 0) {
      alert('No accepted records to commit. Accept classifications first.');
      return;
    }
    this.classifiedRecords = this.classifiedRecords.filter(r => !r.accepted);
    alert(`${accepted.length} records committed to archive.`);
  }
}
