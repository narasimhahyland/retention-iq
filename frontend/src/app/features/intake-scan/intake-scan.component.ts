import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RiskBadgeComponent } from '../../shared/components/risk-badge/risk-badge.component';
import { ApiService } from '../../core/services/api.service';
import { ClassificationResult } from '../../core/models/interfaces';

@Component({
  selector: 'app-intake-scan',
  standalone: true,
  imports: [CommonModule, FormsModule, RiskBadgeComponent],
  template: `
    <div class="intake-page">
      <div class="page-header">
        <div>
          <h1>AI Intake Scan</h1>
          <p class="page-subtitle">Automatically classify incoming records and assign retention recommendations.</p>
        </div>
      </div>

      <!-- Upload Area -->
      <div class="upload-area" (dragover)="$event.preventDefault()" (drop)="onDrop($event)">
        <span class="material-symbols-outlined upload-icon">cloud_upload</span>
        <p class="upload-text">Drop files here or browse to upload enterprise content for AI classification</p>
        <div class="upload-input-row">
          <input type="text" [(ngModel)]="fileName" placeholder="Enter filename (e.g. Employee_Exit_Form_2026.pdf)" class="filename-input" (keyup.enter)="classifyFile()" />
          <button class="scan-btn" (click)="classifyFile()" [disabled]="!fileName.trim() || scanning">
            {{ scanning ? 'Scanning...' : 'Scan File' }}
          </button>
        </div>
        <div class="quick-files">
          <span class="quick-label">Quick demo:</span>
          @for (file of quickFiles; track file) {
            <button class="quick-btn" (click)="fileName = file; classifyFile()">{{ file }}</button>
          }
        </div>
      </div>

      <!-- Scan Results -->
      @if (results.length > 0) {
        <div class="results-section">
          <h3>Scan Results</h3>
          <div class="results-grid">
            @for (result of results; track result.fileName) {
              <div class="result-card">
                <div class="result-header">
                  <span class="material-symbols-outlined file-icon">description</span>
                  <div>
                    <span class="result-filename">{{ result.fileName }}</span>
                    <span class="result-type">{{ result.classification.recordType }}</span>
                  </div>
                  <app-risk-badge [level]="result.classification.riskLevel" />
                </div>

                <div class="result-details">
                  <div class="result-row"><span class="label">Detected Type</span><span class="value">{{ result.classification.recordType }}</span></div>
                  <div class="result-row"><span class="label">Department</span><span class="value">{{ result.classification.department }}</span></div>
                  <div class="result-row"><span class="label">Suggested Policy</span><span class="value highlight">{{ result.classification.suggestedPolicy }}</span></div>
                  <div class="result-row"><span class="label">Sensitivity</span><span class="value">{{ result.classification.sensitivity }}</span></div>
                  <div class="result-row">
                    <span class="label">Confidence</span>
                    <div class="confidence-display">
                      <div class="conf-bar"><div class="conf-fill" [style.width.%]="result.classification.confidence"></div></div>
                      <span class="conf-value">{{ result.classification.confidence }}%</span>
                    </div>
                  </div>
                  <div class="result-row"><span class="label">Suggested Action</span><span class="value action-value">{{ result.classification.suggestedAction }}</span></div>
                </div>

                @if (result.classification.warnings.length > 0) {
                  <div class="warnings-section">
                    @for (w of result.classification.warnings; track w) {
                      <div class="warning-item">
                        <span class="material-symbols-outlined">warning</span>
                        <span>{{ w }}</span>
                      </div>
                    }
                  </div>
                }

                <div class="result-actions">
                  <button class="res-btn primary" (click)="acceptClassification(result)">Accept Classification</button>
                  <button class="res-btn">Edit Metadata</button>
                  <button class="res-btn">Send to Review</button>
                </div>
              </div>
            }
          </div>
        </div>
      }

      <!-- Empty State -->
      @if (results.length === 0 && !scanning) {
        <div class="empty-state">
          <span class="material-symbols-outlined">document_scanner</span>
          <p>No files scanned yet</p>
          <span class="empty-hint">Upload a file to generate AI-powered retention and compliance recommendations.</span>
        </div>
      }
    </div>
  `,
  styles: [`
    .intake-page { max-width: 1000px; }
    .page-header { margin-bottom: 24px; h1 { font-size: 28px; font-weight: 800; } }
    .page-subtitle { color: var(--on-surface-variant); font-size: 14px; margin-top: 4px; }

    .upload-area { background: var(--surface-lowest); border: 2px dashed var(--outline-variant); border-radius: 12px; padding: 40px; text-align: center; margin-bottom: 24px; transition: border-color 0.15s; &:hover { border-color: var(--primary-container); } }
    .upload-icon { font-size: 48px; color: var(--outline-variant); display: block; margin-bottom: 12px; }
    .upload-text { color: var(--on-surface-variant); font-size: 14px; margin-bottom: 20px; }
    .upload-input-row { display: flex; gap: 10px; max-width: 600px; margin: 0 auto 16px; }
    .filename-input { flex: 1; height: 42px; border: 1px solid var(--outline-variant); border-radius: 8px; padding: 0 14px; font-size: 13.5px; font-family: var(--font-body); outline: none; &:focus { border-color: var(--primary-container); } }
    .scan-btn { padding: 0 20px; height: 42px; background: linear-gradient(135deg, var(--primary), var(--primary-container)); color: white; border: none; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; font-family: var(--font-body); &:disabled { opacity: 0.5; } &:hover:not(:disabled) { opacity: 0.9; } }

    .quick-files { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
    .quick-label { font-size: 12px; color: var(--outline); margin-right: 4px; align-self: center; }
    .quick-btn { padding: 4px 12px; background: var(--surface-low); border: none; border-radius: 20px; font-size: 11.5px; color: var(--on-surface-variant); cursor: pointer; font-family: var(--font-body); &:hover { background: var(--surface-high); } }

    .results-section { h3 { font-size: 16px; font-weight: 700; margin-bottom: 16px; } }
    .results-grid { display: flex; flex-direction: column; gap: 16px; }
    .result-card { background: var(--surface-lowest); border-radius: 12px; padding: 20px; box-shadow: var(--shadow-ambient); }
    .result-header { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; padding-bottom: 14px; border-bottom: 1px solid rgba(198, 198, 205, 0.2); .file-icon { font-size: 24px; color: var(--surface-tint); } .result-filename { display: block; font-weight: 600; font-size: 14px; } .result-type { font-size: 12px; color: var(--on-surface-variant); } }

    .result-details { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 16px; }
    .result-row { display: flex; flex-direction: column; gap: 3px; .label { font-size: 10.5px; font-weight: 600; color: var(--outline); text-transform: uppercase; letter-spacing: 0.5px; } .value { font-size: 13px; color: var(--on-surface); font-weight: 500; } .highlight { color: var(--secondary); } .action-value { color: #16a34a; font-weight: 600; } }

    .confidence-display { display: flex; align-items: center; gap: 8px; }
    .conf-bar { flex: 1; height: 6px; background: var(--surface-high); border-radius: 3px; max-width: 100px; }
    .conf-fill { height: 100%; background: var(--primary-container); border-radius: 3px; }
    .conf-value { font-family: var(--font-headline); font-size: 14px; font-weight: 700; }

    .warnings-section { margin-bottom: 16px; }
    .warning-item { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: #b45309; padding: 6px 0; .material-symbols-outlined { font-size: 16px; } }

    .result-actions { display: flex; gap: 8px; }
    .res-btn { padding: 8px 16px; border: 1px solid var(--outline-variant); background: transparent; border-radius: 6px; font-size: 12.5px; font-weight: 500; cursor: pointer; font-family: var(--font-body); color: var(--on-surface-variant); &.primary { background: linear-gradient(135deg, var(--primary), var(--primary-container)); color: white; border-color: transparent; } &:hover { opacity: 0.85; } }

    .empty-state { text-align: center; padding: 60px; color: var(--outline); .material-symbols-outlined { font-size: 56px; display: block; margin-bottom: 16px; } p { font-size: 16px; font-weight: 600; margin-bottom: 6px; color: var(--on-surface-variant); } .empty-hint { font-size: 13px; } }
  `],
})
export class IntakeScanComponent {
  fileName = '';
  scanning = false;
  results: ClassificationResult[] = [];

  quickFiles = [
    'Employee_Exit_Form_2026.pdf',
    'Invoice_Q1_2026.pdf',
    'Vendor_Agreement_2025.pdf',
    'Customer_Complaint_2026.pdf',
    'NDA_Client_XYZ.pdf',
  ];

  constructor(private api: ApiService) {}

  classifyFile(): void {
    if (!this.fileName.trim()) return;
    this.scanning = true;
    this.api.classifyFile(this.fileName).subscribe({
      next: (result) => {
        this.results.unshift(result);
        this.fileName = '';
        this.scanning = false;
      },
      error: () => { this.scanning = false; },
    });
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    const files = event.dataTransfer?.files;
    if (files?.length) {
      this.fileName = files[0].name;
      this.classifyFile();
    }
  }

  acceptClassification(result: ClassificationResult): void {
    alert(`Classification accepted for ${result.fileName}:\n${result.classification.recordType} → ${result.classification.suggestedPolicy}`);
  }
}
