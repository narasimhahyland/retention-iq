import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { RiskBadgeComponent } from '../../shared/components/risk-badge/risk-badge.component';
import { StatusPillComponent } from '../../shared/components/status-pill/status-pill.component';
import { RecordDetailsComponent } from '../record-details/record-details.component';
import { ApiService } from '../../core/services/api.service';
import { RecordItem } from '../../core/models/interfaces';

@Component({
  selector: 'app-retention-review',
  standalone: true,
  imports: [CommonModule, FormsModule, RiskBadgeComponent, StatusPillComponent, RecordDetailsComponent],
  template: `
    <div class="review-page">
      <div class="page-header">
        <div>
          <h1>Retention Review</h1>
          <p class="page-subtitle">Review flagged records, validate AI recommendations, and take action safely.</p>
        </div>
        <div class="header-actions">
          <button class="btn-secondary" (click)="exportCsv()"><span class="material-symbols-outlined">download</span> Export CSV</button>
          <button class="btn-secondary" (click)="loadRecords()"><span class="material-symbols-outlined">refresh</span> Refresh</button>
        </div>
      </div>

      <!-- Search & Filters -->
      <div class="filter-bar">
        <div class="search-wrapper">
          <span class="material-symbols-outlined">search</span>
          <input type="text" [(ngModel)]="searchTerm" placeholder="Search by record name, type, policy, or department" (input)="onSearch()" />
        </div>
        <div class="filter-chips">
          @for (filter of filters; track filter.key) {
            <button class="chip" [class.active]="activeFilters[filter.key]" (click)="toggleFilter(filter.key, filter.value)">
              {{ filter.label }}
            </button>
          }
        </div>
      </div>

      <!-- Bulk Action Bar -->
      @if (selectedIds.size > 0) {
        <div class="bulk-bar">
          <span class="bulk-count">{{ selectedIds.size }} selected</span>
          <button class="bulk-btn" (click)="bulkAction('archive')"><span class="material-symbols-outlined">archive</span> Archive</button>
          <button class="bulk-btn" (click)="bulkAction('delete')"><span class="material-symbols-outlined">delete</span> Delete</button>
          <button class="bulk-btn" (click)="bulkAction('hold')"><span class="material-symbols-outlined">gavel</span> Apply Hold</button>
          <button class="bulk-btn" (click)="bulkAction('review')"><span class="material-symbols-outlined">rate_review</span> Mark for Review</button>
          <button class="bulk-btn-clear" (click)="selectedIds.clear()">Clear Selection</button>
        </div>
      }

      <!-- Records Table -->
      <div class="table-card">
        <table>
          <thead>
            <tr>
              <th class="check-col"><input type="checkbox" (change)="toggleAll($event)" /></th>
              <th>Record Name</th>
              <th>Type</th>
              <th>Department</th>
              <th>Policy</th>
              <th>Expiry Date</th>
              <th>Legal Hold</th>
              <th>Risk</th>
              <th>Action</th>
              <th>Confidence</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            @for (record of records; track record.id) {
              <tr [class.selected]="selectedIds.has(record.id)" (click)="openDrawer(record)">
                <td class="check-col" (click)="$event.stopPropagation()">
                  <input type="checkbox" [checked]="selectedIds.has(record.id)" (change)="toggleSelect(record.id)" />
                </td>
                <td class="record-name">{{ record.name }}</td>
                <td>{{ record.recordType }}</td>
                <td>{{ record.department }}</td>
                <td class="policy-name">{{ record.policy?.name || 'Unassigned' }}</td>
                <td>{{ record.expiryDate | date:'mediumDate' }}</td>
                <td>
                  @if (record.legalHold) {
                    <span class="hold-badge">Hold</span>
                  } @else {
                    <span class="no-hold">—</span>
                  }
                </td>
                <td><app-risk-badge [level]="record.riskLevel" /></td>
                <td class="action-cell">{{ record.recommendations?.[0]?.suggestedAction || 'Review' }}</td>
                <td>
                  <div class="confidence-bar">
                    <div class="confidence-fill" [style.width.%]="record.recommendations?.[0]?.confidenceScore || 0"></div>
                    <span>{{ record.recommendations?.[0]?.confidenceScore || 0 }}%</span>
                  </div>
                </td>
                <td><app-status-pill [status]="record.status" /></td>
              </tr>
            }
          </tbody>
        </table>

        <!-- Pagination -->
        <div class="pagination">
          <span class="page-info">Showing {{ records.length }} of {{ total }} records</span>
          <div class="page-buttons">
            <button [disabled]="currentPage <= 1" (click)="goToPage(currentPage - 1)">Previous</button>
            <span class="page-num">Page {{ currentPage }} of {{ totalPages }}</span>
            <button [disabled]="currentPage >= totalPages" (click)="goToPage(currentPage + 1)">Next</button>
          </div>
        </div>
      </div>

      <!-- Record Details Drawer -->
      @if (selectedRecord) {
        <app-record-details [record]="selectedRecord" (close)="selectedRecord = null" (actionTaken)="onActionTaken()" />
      }
    </div>
  `,
  styles: [`
    .review-page { max-width: 1400px; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; h1 { font-size: 28px; font-weight: 800; } }
    .page-subtitle { color: var(--on-surface-variant); font-size: 14px; margin-top: 4px; }
    .header-actions { display: flex; gap: 10px; }
    .btn-secondary { display: flex; align-items: center; gap: 6px; padding: 9px 18px; background: var(--surface-lowest); color: var(--on-surface-variant); border: 1px solid var(--outline-variant); border-radius: 8px; font-size: 13px; font-weight: 500; font-family: var(--font-body); cursor: pointer; .material-symbols-outlined { font-size: 18px; } &:hover { background: var(--surface-low); } }

    .filter-bar { margin-bottom: 16px; }
    .search-wrapper { display: flex; align-items: center; gap: 10px; background: var(--surface-lowest); border-radius: 8px; padding: 0 14px; height: 42px; border: 1px solid var(--outline-variant); margin-bottom: 12px; .material-symbols-outlined { font-size: 20px; color: var(--outline); } input { flex: 1; border: none; background: transparent; outline: none; font-size: 13.5px; font-family: var(--font-body); color: var(--on-surface); &::placeholder { color: var(--outline-variant); } } }
    .filter-chips { display: flex; flex-wrap: wrap; gap: 8px; }
    .chip { padding: 6px 14px; border-radius: 20px; border: 1px solid var(--outline-variant); background: transparent; font-size: 12.5px; font-weight: 500; color: var(--on-surface-variant); cursor: pointer; font-family: var(--font-body); transition: all 0.15s; &:hover { background: var(--surface-low); } &.active { background: var(--primary-container); color: white; border-color: var(--primary-container); } }

    .bulk-bar { display: flex; align-items: center; gap: 10px; padding: 10px 16px; background: var(--primary-container); border-radius: 10px; margin-bottom: 16px; }
    .bulk-count { color: white; font-size: 13px; font-weight: 600; margin-right: 8px; }
    .bulk-btn { display: flex; align-items: center; gap: 4px; padding: 6px 12px; background: rgba(255,255,255,0.15); color: white; border: none; border-radius: 6px; font-size: 12px; font-weight: 500; cursor: pointer; font-family: var(--font-body); .material-symbols-outlined { font-size: 16px; } &:hover { background: rgba(255,255,255,0.25); } }
    .bulk-btn-clear { margin-left: auto; padding: 6px 12px; background: transparent; color: rgba(255,255,255,0.7); border: none; font-size: 12px; cursor: pointer; font-family: var(--font-body); &:hover { color: white; } }

    .table-card { background: var(--surface-lowest); border-radius: 12px; box-shadow: var(--shadow-ambient); overflow: hidden; }
    table { width: 100%; border-collapse: collapse; }
    th { text-align: left; padding: 10px 12px; font-size: 11px; font-weight: 600; color: var(--on-surface-variant); text-transform: uppercase; letter-spacing: 0.5px; background: var(--surface-high); white-space: nowrap; }
    td { padding: 11px 12px; font-size: 13px; color: var(--on-surface); border: none; white-space: nowrap; }
    tbody tr { cursor: pointer; transition: background 0.12s; &:hover { background: var(--surface-low); } &.selected { background: rgba(17, 28, 45, 0.04); } }
    .check-col { width: 40px; text-align: center; }
    .record-name { font-weight: 500; max-width: 220px; overflow: hidden; text-overflow: ellipsis; }
    .policy-name { font-size: 12px; color: var(--on-surface-variant); max-width: 180px; overflow: hidden; text-overflow: ellipsis; }
    .hold-badge { background: rgba(124, 58, 237, 0.12); color: #6d28d9; font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 10px; }
    .no-hold { color: var(--outline-variant); }
    .action-cell { font-weight: 500; color: var(--secondary); font-size: 12.5px; }
    .confidence-bar { display: flex; align-items: center; gap: 6px; min-width: 80px; position: relative; background: var(--surface-high); height: 6px; border-radius: 3px; }
    .confidence-fill { height: 100%; border-radius: 3px; background: var(--primary-container); position: absolute; left: 0; top: 0; }
    .confidence-bar span { font-size: 11px; font-weight: 500; color: var(--on-surface-variant); position: relative; z-index: 1; margin-left: auto; }

    .pagination { display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; border-top: 1px solid rgba(198, 198, 205, 0.2); }
    .page-info { font-size: 12px; color: var(--on-surface-variant); }
    .page-buttons { display: flex; align-items: center; gap: 10px; button { padding: 6px 14px; border: 1px solid var(--outline-variant); background: transparent; border-radius: 6px; font-size: 12px; cursor: pointer; font-family: var(--font-body); &:disabled { opacity: 0.4; cursor: default; } &:hover:not(:disabled) { background: var(--surface-low); } } }
    .page-num { font-size: 12px; color: var(--on-surface-variant); }
  `],
})
export class RetentionReviewComponent implements OnInit {
  records: RecordItem[] = [];
  total = 0;
  totalPages = 1;
  currentPage = 1;
  searchTerm = '';
  selectedIds = new Set<string>();
  selectedRecord: RecordItem | null = null;
  activeFilters: Record<string, boolean> = {};

  filters = [
    { key: 'highRisk', label: 'High Risk', value: 'High' },
    { key: 'expiringSoon', label: 'Expiring Soon', value: 'Expiring Soon' },
    { key: 'legalHold', label: 'Legal Hold', value: 'true' },
    { key: 'deleteEligible', label: 'Delete Eligible', value: 'Delete Eligible' },
    { key: 'archiveEligible', label: 'Archive Eligible', value: 'archive' },
    { key: 'underReview', label: 'Under Review', value: 'Under Review' },
  ];

  constructor(private api: ApiService, private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      if (params['riskLevel']) {
        this.activeFilters['highRisk'] = true;
      }
      if (params['status']) {
        this.activeFilters['expiringSoon'] = params['status'] === 'Expiring Soon';
      }
      this.loadRecords();
    });
  }

  loadRecords(): void {
    const params: Record<string, string> = { page: String(this.currentPage), limit: '25' };
    if (this.searchTerm) params['search'] = this.searchTerm;
    if (this.activeFilters['highRisk']) params['riskLevel'] = 'High';
    if (this.activeFilters['legalHold']) params['legalHold'] = 'true';
    if (this.activeFilters['expiringSoon']) params['status'] = 'Expiring Soon';
    if (this.activeFilters['deleteEligible']) params['status'] = 'Delete Eligible';
    if (this.activeFilters['underReview']) params['status'] = 'Under Review';

    this.api.getRecords(params).subscribe((data) => {
      this.records = data.records;
      this.total = data.total;
      this.totalPages = data.totalPages;
    });
  }

  onSearch(): void {
    this.currentPage = 1;
    this.loadRecords();
  }

  toggleFilter(key: string, value: string): void {
    this.activeFilters[key] = !this.activeFilters[key];
    this.currentPage = 1;
    this.loadRecords();
  }

  toggleSelect(id: string): void {
    if (this.selectedIds.has(id)) this.selectedIds.delete(id);
    else this.selectedIds.add(id);
  }

  toggleAll(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    if (checked) this.records.forEach((r) => this.selectedIds.add(r.id));
    else this.selectedIds.clear();
  }

  openDrawer(record: RecordItem): void {
    this.selectedRecord = record;
  }

  bulkAction(action: string): void {
    const ids = Array.from(this.selectedIds);
    this.api.bulkAction(ids, action).subscribe(() => {
      this.selectedIds.clear();
      this.loadRecords();
    });
  }

  goToPage(page: number): void {
    this.currentPage = page;
    this.loadRecords();
  }

  exportCsv(): void {
    alert('CSV export would be triggered here');
  }

  onActionTaken(): void {
    this.selectedRecord = null;
    this.loadRecords();
  }
}
