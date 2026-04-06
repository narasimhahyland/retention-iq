import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { RiskBadgeComponent } from '../../shared/components/risk-badge/risk-badge.component';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';
import { ApiService } from '../../core/services/api.service';
import { RecordItem, ExceptionData } from '../../core/models/interfaces';

@Component({
  selector: 'app-exceptions',
  standalone: true,
  imports: [CommonModule, RiskBadgeComponent, KpiCardComponent],
  template: `
    <div class="exceptions-page">
      <div class="page-header">
        <div>
          <h1>Compliance Exceptions</h1>
          <p class="page-subtitle">Monitor policy mismatches, legal hold conflicts, and retention issues requiring review.</p>
        </div>
        <div class="header-actions">
          <button class="btn-secondary" (click)="loadExceptions()"><span class="material-symbols-outlined">refresh</span> Refresh</button>
          <button class="btn-secondary"><span class="material-symbols-outlined">download</span> Export Exceptions</button>
        </div>
      </div>

      <!-- Summary Cards -->
      <div class="summary-grid">
        <app-kpi-card title="Policy Mismatches" [value]="summary.policyMismatches" icon="sync_problem" accent="amber" />
        <app-kpi-card title="Missing Metadata" [value]="summary.missingMetadata" icon="edit_note" accent="blue" />
        <app-kpi-card title="Legal Hold Conflicts" [value]="summary.legalHoldConflicts" icon="gavel" accent="purple" />
        <app-kpi-card title="Expiring Soon" [value]="summary.expiringSoon" icon="schedule" accent="red" />
        <app-kpi-card title="Critical Risk" [value]="summary.criticalRisk" icon="dangerous" accent="red" />
      </div>

      <!-- Severity Tabs -->
      <div class="severity-tabs">
        @for (tab of severityTabs; track tab.key) {
          <button class="sev-tab" [class.active]="activeSeverity === tab.key" (click)="filterBySeverity(tab.key)">
            {{ tab.label }}
            @if (tab.count) { <span class="sev-count">{{ tab.count }}</span> }
          </button>
        }
      </div>

      <!-- Exceptions Table -->
      <div class="table-card">
        <table>
          <thead>
            <tr>
              <th>Alert Type</th>
              <th>Record Name</th>
              <th>Department</th>
              <th>Severity</th>
              <th>Issue Summary</th>
              <th>Recommended Action</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (exc of filteredExceptions; track exc.id) {
              <tr>
                <td><span class="alert-type-badge" [ngClass]="'alert-' + getAlertType(exc).toLowerCase().replace(' ', '-')">{{ getAlertType(exc) }}</span></td>
                <td class="record-name">{{ exc.name }}</td>
                <td>{{ exc.department }}</td>
                <td><app-risk-badge [level]="exc.riskLevel" /></td>
                <td class="issue-summary">{{ getIssueSummary(exc) }}</td>
                <td class="recommended-action">{{ exc.recommendations?.[0]?.suggestedAction || 'Review' }}</td>
                <td>
                  <button class="table-action-btn" (click)="openRecord(exc)">Open</button>
                  <button class="table-action-btn" (click)="resolve(exc)">Resolve</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: [`
    .exceptions-page { max-width: 1400px; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; h1 { font-size: 28px; font-weight: 800; } }
    .page-subtitle { color: var(--on-surface-variant); font-size: 14px; margin-top: 4px; }
    .header-actions { display: flex; gap: 10px; }
    .btn-secondary { display: flex; align-items: center; gap: 6px; padding: 9px 18px; background: var(--surface-lowest); color: var(--on-surface-variant); border: 1px solid var(--outline-variant); border-radius: 8px; font-size: 13px; font-weight: 500; font-family: var(--font-body); cursor: pointer; .material-symbols-outlined { font-size: 18px; } &:hover { background: var(--surface-low); } }

    .summary-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 14px; margin-bottom: 24px; }

    .severity-tabs { display: flex; gap: 4px; margin-bottom: 16px; }
    .sev-tab { padding: 8px 16px; border: 1px solid var(--outline-variant); background: transparent; border-radius: 20px; font-size: 12.5px; font-weight: 500; color: var(--on-surface-variant); cursor: pointer; font-family: var(--font-body); display: flex; align-items: center; gap: 6px; &.active { background: var(--primary-container); color: white; border-color: var(--primary-container); } &:hover:not(.active) { background: var(--surface-low); } }
    .sev-count { font-size: 11px; background: rgba(255,255,255,0.2); padding: 1px 6px; border-radius: 8px; }

    .table-card { background: var(--surface-lowest); border-radius: 12px; box-shadow: var(--shadow-ambient); overflow: hidden; }
    table { width: 100%; border-collapse: collapse; }
    th { text-align: left; padding: 10px 14px; font-size: 11px; font-weight: 600; color: var(--on-surface-variant); text-transform: uppercase; letter-spacing: 0.5px; background: var(--surface-high); }
    td { padding: 12px 14px; font-size: 13px; color: var(--on-surface); }
    tbody tr { transition: background 0.12s; &:hover { background: var(--surface-low); } }
    .record-name { font-weight: 500; max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .issue-summary { color: var(--on-surface-variant); font-size: 12.5px; max-width: 240px; }
    .recommended-action { font-weight: 500; color: var(--secondary); }

    .alert-type-badge { font-size: 11px; font-weight: 600; padding: 3px 10px; border-radius: 20px; white-space: nowrap; }
    .alert-legal-hold { background: rgba(124, 58, 237, 0.1); color: #6d28d9; }
    .alert-policy-mismatch { background: rgba(217, 119, 6, 0.1); color: #b45309; }
    .alert-missing-metadata { background: rgba(80, 95, 118, 0.1); color: #505f76; }
    .alert-expiring { background: rgba(186, 26, 26, 0.1); color: #ba1a1a; }

    .table-action-btn { padding: 4px 10px; background: transparent; border: 1px solid var(--outline-variant); border-radius: 4px; font-size: 11.5px; cursor: pointer; color: var(--on-surface-variant); font-family: var(--font-body); margin-right: 4px; &:hover { background: var(--surface-low); } }
  `],
})
export class ExceptionsComponent implements OnInit {
  exceptions: RecordItem[] = [];
  filteredExceptions: RecordItem[] = [];
  summary = { policyMismatches: 0, missingMetadata: 0, legalHoldConflicts: 0, expiringSoon: 0, criticalRisk: 0 };
  activeSeverity = 'all';
  severityTabs = [
    { key: 'all', label: 'All', count: 0 },
    { key: 'Critical', label: 'Critical', count: 0 },
    { key: 'High', label: 'High', count: 0 },
    { key: 'Medium', label: 'Medium', count: 0 },
  ];

  constructor(private api: ApiService, private router: Router) {}

  ngOnInit(): void { this.loadExceptions(); }

  loadExceptions(): void {
    this.api.getExceptions().subscribe((data) => {
      this.exceptions = data.exceptions;
      this.filteredExceptions = data.exceptions;
      this.summary = data.summary;
      this.severityTabs[0].count = data.exceptions.length;
      this.severityTabs[1].count = data.exceptions.filter((e) => e.riskLevel === 'Critical').length;
      this.severityTabs[2].count = data.exceptions.filter((e) => e.riskLevel === 'High').length;
      this.severityTabs[3].count = data.exceptions.filter((e) => e.riskLevel === 'Medium').length;
    });
  }

  filterBySeverity(severity: string): void {
    this.activeSeverity = severity;
    this.filteredExceptions = severity === 'all' ? this.exceptions : this.exceptions.filter((e) => e.riskLevel === severity);
  }

  getAlertType(exc: RecordItem): string {
    if (exc.legalHold) return 'Legal Hold';
    if (exc.recommendations?.[0]?.policyMismatches?.length) return 'Policy Mismatch';
    if (!exc.metadata) return 'Missing Metadata';
    if (exc.status === 'Expiring Soon') return 'Expiring';
    return 'Policy Mismatch';
  }

  getIssueSummary(exc: RecordItem): string {
    if (exc.legalHold && exc.status === 'Delete Eligible') return 'Marked for deletion while legal hold may apply';
    if (exc.recommendations?.[0]?.policyMismatches?.length) return exc.recommendations[0].policyMismatches![0];
    if (!exc.metadata) return 'Missing or incomplete metadata fields';
    return 'Requires compliance review';
  }

  openRecord(exc: RecordItem): void {
    this.router.navigate(['/retention-review'], { queryParams: { search: exc.name } });
  }

  resolve(exc: RecordItem): void {
    this.api.updateRecord(exc.id, { status: 'Active' } as any).subscribe(() => this.loadExceptions());
  }
}
