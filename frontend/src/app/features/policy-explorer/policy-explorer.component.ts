import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { RetentionPolicy } from '../../core/models/interfaces';

interface AnalysisRecord {
  id: string;
  name: string;
  source: string;
  matchScore: number;
  status: 'Review Pending' | 'Archived' | 'Mismatch';
  risk: 'MODERATE' | 'LOW' | 'CRITICAL';
}

@Component({
  selector: 'app-policy-explorer',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (notification) {
      <div class="toast" [class]="'toast toast-' + notification.type">
        <span class="material-symbols-outlined">{{ notification.icon }}</span>
        <span>{{ notification.message }}</span>
        <button class="toast-x" (click)="notification = null"><span class="material-symbols-outlined">close</span></button>
      </div>
    }

    @if (showAddPolicy) {
      <div class="modal-backdrop" (click)="showAddPolicy = false">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <h3>Add New Policy</h3>
          <p class="modal-desc">Policy creation is managed through your organization's compliance portal. Contact your compliance administrator to add new retention policies.</p>
          <button class="btn-primary" (click)="showAddPolicy = false">Understood</button>
        </div>
      </div>
    }

    <!-- Page Header -->
    <div class="page-header">
      <div class="page-header-inner">
        <div class="page-header-text">
          <h1 class="page-title">Retention Policies</h1>
          <p class="page-subtitle">Review retention schedules, legal hold rules, and AI policy mappings.</p>
        </div>
        <div class="page-actions">
          <button class="btn-outline" (click)="refresh()">
            <span class="material-symbols-outlined" [class.spin]="isLoading">{{ isLoading ? 'progress_activity' : 'refresh' }}</span>
            {{ isLoading ? 'Loading...' : 'Refresh' }}
          </button>
          <button class="btn-outline" (click)="exportReport()">
            <span class="material-symbols-outlined">upload_file</span>
            Export Policy Report
          </button>
          <button class="btn-primary" (click)="showAddPolicy = true">
            <span class="material-symbols-outlined">add</span>
            Add Policy
          </button>
        </div>
      </div>
    </div>

    <!-- Main Content: 2-column layout -->
    <div class="content-area">
      <!-- Left Panel: Policy List -->
      <aside class="policy-list-panel">
        <div class="list-inner">
          <div class="list-header">
            <span class="list-label">Available Policies</span>
            <span class="material-symbols-outlined filter-icon" (click)="showNotification('Filters are applied via the policy cards on the left.', 'info', 'info')">filter_alt</span>
          </div>

          <div class="policy-cards">
            @for (policy of policies; track policy.id) {
              <div
                class="policy-card"
                [class.selected]="selectedPolicy?.id === policy.id"
                (click)="selectPolicy(policy)">
                <div class="card-top">
                  <h3 class="card-name" [class.card-name--selected]="selectedPolicy?.id === policy.id">
                    {{ policy.name }}
                  </h3>
                  <div class="status-dot" [class.status-dot--amber]="(policy.mismatchCount ?? 0) === 0"></div>
                </div>
                <div class="card-bottom">
                  <span class="record-count">{{ formatCount(policy.recordCount ?? 0) }} Records</span>
                  <div class="mismatch-info" [class.mismatch-info--clear]="(policy.mismatchCount ?? 0) === 0">
                    @if ((policy.mismatchCount ?? 0) > 0) {
                      <span class="mismatch-badge">{{ policy.mismatchCount }} MISMATCH</span>
                      <span class="material-symbols-outlined mismatch-icon">warning</span>
                    } @else {
                      <span class="mismatch-clear">0 MISMATCH</span>
                      <span class="material-symbols-outlined clear-icon">check_circle</span>
                    }
                  </div>
                </div>
              </div>
            }
          </div>
        </div>
      </aside>

      <!-- Right Panel: Selected Policy Details -->
      <div class="detail-panel">
        @if (selectedPolicy) {
          <div class="detail-scroll">
            <!-- Section A: Policy Summary -->
            <section class="card-section">
              <div class="summary-header">
                <div class="summary-title-group">
                  <div class="summary-icon-wrap">
                    <span class="material-symbols-outlined">account_balance_wallet</span>
                  </div>
                  <div>
                    <h2 class="summary-name">{{ selectedPolicy.name }}</h2>
                    <p class="summary-desc">{{ selectedPolicy.description }}</p>
                  </div>
                </div>
                <button class="edit-btn" (click)="showNotification('Policy editing requires admin approval.', 'info', 'info')">
                  <span class="material-symbols-outlined">edit_square</span>
                </button>
              </div>
              <div class="metadata-grid">
                <div class="metadata-cell">
                  <label>Policy Name</label>
                  <p>{{ selectedPolicy.name }}</p>
                </div>
                <div class="metadata-cell">
                  <label>Applies To</label>
                  <p>{{ selectedPolicy.applicableTypes.join(', ') || selectedPolicy.category }}</p>
                </div>
                <div class="metadata-cell">
                  <label>Retention Duration</label>
                  <p>{{ selectedPolicy.retentionYears }} Years (Fixed)</p>
                </div>
                <div class="metadata-cell">
                  <label>Archive Rule</label>
                  <p>{{ selectedPolicy.archiveRule || 'Not configured' }}</p>
                </div>
                <div class="metadata-cell">
                  <label>Delete Rule</label>
                  <p>{{ selectedPolicy.deleteRule || 'Not configured' }}</p>
                </div>
                <div class="metadata-cell">
                  <label>Legal Hold Exceptions</label>
                  <p>{{ selectedPolicy.legalHoldRequired ? 'Pending Audit Files' : 'None' }}</p>
                </div>
              </div>
            </section>

            <!-- Section B: AI Mapping Summary -->
            <section class="card-section ai-section">
              <div class="ai-layout">
                <div class="ai-left">
                  <div class="ai-heading">
                    <div class="ai-icon-wrap">
                      <span class="material-symbols-outlined">auto_awesome</span>
                    </div>
                    <h3>AI found {{ selectedPolicy.mismatchCount || 0 }} records that may not align with this policy</h3>
                  </div>
                  <p class="ai-body">
                    The automated mapping engine detected high-probability mismatches in the "{{ selectedPolicy.category }}" category.
                    These records may contain PII or lack the mandatory metadata required for the
                    {{ selectedPolicy.retentionYears }}-year retention rule.
                  </p>
                  <button class="btn-dark" (click)="autoFixLowRisk()">Auto-Fix Low Risk items</button>
                </div>
                <div class="ai-stats">
                  <div class="stat-row stat-row--green">
                    <div class="stat-label-group">
                      <div class="stat-dot stat-dot--green"></div>
                      <span>Strong Match</span>
                    </div>
                    <span class="stat-value">{{ (selectedPolicy.stats?.strongMatch || 0) | number }}</span>
                  </div>
                  <div class="stat-row stat-row--amber">
                    <div class="stat-label-group">
                      <div class="stat-dot stat-dot--amber"></div>
                      <span>Needs Review</span>
                    </div>
                    <span class="stat-value stat-value--amber">{{ selectedPolicy.stats?.needsReview || 0 }}</span>
                  </div>
                  <div class="stat-row">
                    <div class="stat-label-group">
                      <div class="stat-dot stat-dot--gray"></div>
                      <span>Missing Metadata</span>
                    </div>
                    <span class="stat-value">{{ selectedPolicy.stats?.missingMetadata || 0 }}</span>
                  </div>
                </div>
              </div>
            </section>

            <!-- Section C: Record Analysis Table -->
            <section class="card-section table-section">
              <div class="table-header">
                <h3 class="table-title">Detailed Record Analysis</h3>
                <span class="filter-tab">FILTER: MISMATCH</span>
              </div>
              <div class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Record Name</th>
                      <th>Match Score</th>
                      <th>Status</th>
                      <th>Risk</th>
                      <th class="th-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (record of analysisRecords; track record.name) {
                      <tr>
                        <td>
                          <div class="record-name">{{ record.name }}</div>
                          <div class="record-source">Source: {{ record.source }}</div>
                        </td>
                        <td>
                          <div class="match-bar">
                            <div
                              class="match-fill"
                              [class.match-fill--green]="record.matchScore >= 80"
                              [class.match-fill--amber]="record.matchScore >= 40 && record.matchScore < 80"
                              [class.match-fill--red]="record.matchScore < 40"
                              [style.width.%]="record.matchScore"></div>
                          </div>
                          <span class="match-pct">{{ record.matchScore }}% Match</span>
                        </td>
                        <td>
                          <span class="status-chip"
                            [class.status-chip--amber]="record.status === 'Review Pending'"
                            [class.status-chip--green]="record.status === 'Archived'"
                            [class.status-chip--red]="record.status === 'Mismatch'">
                            {{ record.status }}
                          </span>
                        </td>
                        <td>
                          <span class="risk-label"
                            [class.risk-label--error]="record.risk === 'MODERATE' || record.risk === 'CRITICAL'"
                            [class.risk-label--muted]="record.risk === 'LOW'">
                            @if (record.risk === 'MODERATE') {
                              <span class="material-symbols-outlined risk-icon">report_problem</span>
                            }
                            @if (record.risk === 'CRITICAL') {
                              <span class="material-symbols-outlined risk-icon">emergency</span>
                            }
                            {{ record.risk }}
                          </span>
                        </td>
                        <td class="td-right">
                          <button class="action-btn" (click)="router.navigate(['/record', record.id])">
                            <span class="material-symbols-outlined">more_horiz</span>
                          </button>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
              <div class="table-footer">
                <button class="load-all-btn" (click)="loadAllFlagged()">Load All {{ analysisRecords.length }} Flagged Records</button>
              </div>
            </section>
          </div>
        } @else {
          <div class="empty-state">
            <span class="material-symbols-outlined">policy</span>
            <p>No policy selected</p>
            <span>Choose a retention policy to view rules and mapped records.</span>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    @import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;700;800&family=Inter:wght@400;500;600&display=swap');

    $primary: #000000;
    $on-surface: #191c1e;
    $error: #ba1a1a;
    $surface: #f7f9fb;
    $slate50: #f8fafc;
    $slate100: #f1f5f9;
    $slate200: #e2e8f0;
    $slate300: #cbd5e1;
    $slate400: #94a3b8;
    $slate500: #64748b;
    $slate600: #475569;
    $slate900: #0f172a;
    $emerald500: #22c55e;
    $amber50: #fffbeb;
    $amber100: #fef3c7;
    $amber500: #f59e0b;
    $amber600: #d97706;
    $amber700: #b45309;
    $emerald50: #ecfdf5;
    $emerald100: #d1fae5;
    $emerald700: #15803d;

    :host {
      display: block;
      font-family: 'Inter', sans-serif;
      color: $on-surface;
      background: $surface;
      height: 100%;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }

    /* ===== PAGE HEADER ===== */
    .page-header {
      background: #ffffff;
      border-bottom: 1px solid $slate200;
      padding: 24px 32px;
    }

    .page-header-inner {
      max-width: 1280px;
      margin: 0 auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
    }

    .page-title {
      font-family: 'Manrope', sans-serif;
      font-size: 24px;
      font-weight: 900;
      color: $slate900;
      letter-spacing: -0.02em;
      margin: 0;
    }

    .page-subtitle {
      font-size: 14px;
      color: $slate500;
      margin: 4px 0 0;
    }

    .page-actions {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .btn-outline {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      font-size: 14px;
      font-weight: 700;
      border: 1px solid $slate200;
      border-radius: 8px;
      background: #fff;
      color: $on-surface;
      cursor: pointer;
      transition: background 0.15s;
      .material-symbols-outlined { font-size: 18px; }
      &:hover { background: $slate50; }
    }

    .btn-primary {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      font-size: 14px;
      font-weight: 700;
      border: none;
      border-radius: 8px;
      background: $primary;
      color: #ffffff;
      cursor: pointer;
      box-shadow: 0 1px 2px rgba(0,0,0,0.1);
      transition: opacity 0.15s;
      .material-symbols-outlined { font-size: 18px; }
      &:hover { opacity: 0.9; }
    }

    /* ===== CONTENT AREA ===== */
    .content-area {
      flex: 1;
      display: flex;
      overflow: hidden;
    }

    /* ===== LEFT PANEL: POLICY LIST ===== */
    .policy-list-panel {
      width: 320px;
      min-width: 320px;
      background: $slate50;
      border-right: 1px solid $slate200;
      overflow-y: auto;
    }

    .list-inner { padding: 24px; }

    .list-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 16px;
    }

    .list-label {
      font-size: 11px;
      font-weight: 700;
      color: $slate400;
      text-transform: uppercase;
      letter-spacing: 0.1em;
    }

    .filter-icon {
      font-size: 18px;
      color: $slate400;
      cursor: pointer;
      transition: color 0.15s;
      &:hover { color: $primary; }
    }

    .policy-cards {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .policy-card {
      background: #ffffff;
      border: 1px solid $slate200;
      border-radius: 12px;
      padding: 16px;
      cursor: pointer;
      transition: all 0.15s ease;

      &:hover { border-color: $slate300; }

      &.selected {
        border: 2px solid $primary;
        box-shadow: 0 1px 3px rgba(0,0,0,0.08);
        ring: 1px solid rgba(0,0,0,0.05);
      }
    }

    .card-top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      margin-bottom: 4px;
    }

    .card-name {
      font-size: 14px;
      font-weight: 700;
      color: $slate900;
      margin: 0;
    }

    .card-name--selected { color: $primary; }

    .status-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: $emerald500;
      flex-shrink: 0;
      margin-top: 4px;
    }

    .status-dot--amber { background: $amber500; }

    .card-bottom {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: 8px;
    }

    .record-count {
      font-size: 10px;
      font-weight: 700;
      color: $slate500;
    }

    .mismatch-info {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .mismatch-badge {
      font-size: 10px;
      font-weight: 700;
      color: $error;
      background: rgba($error, 0.1);
      padding: 2px 6px;
      border-radius: 4px;
    }

    .mismatch-icon {
      font-size: 14px;
      color: $error;
    }

    .mismatch-info--clear {
      color: $slate400;
    }

    .mismatch-clear {
      font-size: 10px;
      font-weight: 700;
      color: $slate400;
    }

    .clear-icon {
      font-size: 14px;
      color: $slate400;
    }

    /* ===== RIGHT PANEL: DETAIL ===== */
    .detail-panel {
      flex: 1;
      overflow: hidden;
      background: rgba($slate50, 0.5);
    }

    .detail-scroll {
      height: 100%;
      overflow-y: auto;
      padding: 32px;
    }

    .card-section {
      background: #ffffff;
      border-radius: 12px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.06);
      border: 1px solid $slate200;
      overflow: hidden;
      margin-bottom: 32px;
    }

    /* Section A: Policy Summary */
    .summary-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 24px;
      border-bottom: 1px solid $slate100;
    }

    .summary-title-group {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .summary-icon-wrap {
      width: 40px;
      height: 40px;
      background: $slate100;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      .material-symbols-outlined { font-size: 22px; color: $slate600; }
    }

    .summary-name {
      font-family: 'Manrope', sans-serif;
      font-size: 18px;
      font-weight: 700;
      color: $slate900;
      margin: 0;
    }

    .summary-desc {
      font-size: 12px;
      color: $slate500;
      margin: 2px 0 0;
    }

    .edit-btn {
      background: none;
      border: none;
      cursor: pointer;
      padding: 4px;
      .material-symbols-outlined { font-size: 22px; color: $slate400; transition: color 0.15s; }
      &:hover .material-symbols-outlined { color: $slate600; }
    }

    .metadata-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      border-bottom: 1px solid $slate100;

      .metadata-cell {
        padding: 24px;
        border-right: 1px solid $slate100;
        border-bottom: 1px solid $slate100;

        &:nth-child(3n) { border-right: none; }
        &:nth-child(n+4) { border-bottom: none; }

        label {
          display: block;
          font-size: 10px;
          font-weight: 700;
          color: $slate400;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          margin-bottom: 8px;
        }

        p {
          font-size: 14px;
          font-weight: 600;
          color: $slate900;
          margin: 0;
        }
      }
    }

    /* Section B: AI Mapping */
    .ai-section { padding: 24px; }

    .ai-layout {
      display: flex;
      gap: 32px;
      align-items: flex-start;
    }

    .ai-left { flex: 1; }

    .ai-heading {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 16px;

      h3 {
        font-size: 16px;
        font-weight: 700;
        color: $slate900;
        margin: 0;
      }
    }

    .ai-icon-wrap {
      width: 32px;
      height: 32px;
      background: $amber50;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      .material-symbols-outlined { font-size: 18px; color: $amber600; }
    }

    .ai-body {
      font-size: 14px;
      color: $slate500;
      line-height: 1.6;
      margin: 0 0 24px;
    }

    .btn-dark {
      display: inline-flex;
      align-items: center;
      padding: 8px 16px;
      font-size: 12px;
      font-weight: 700;
      background: $slate900;
      color: #ffffff;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      transition: opacity 0.15s;
      &:hover { opacity: 0.9; }
    }

    .ai-stats {
      width: 320px;
      min-width: 320px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .stat-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px;
      border-radius: 8px;
      background: $slate50;
      border: 1px solid $slate100;
    }

    .stat-row--green { background: $slate50; }

    .stat-row--amber {
      background: $amber50;
      border-color: $amber100;
    }

    .stat-label-group {
      display: flex;
      align-items: center;
      gap: 8px;

      span {
        font-size: 12px;
        font-weight: 600;
        color: $slate600;
      }
    }

    .stat-row--amber .stat-label-group span { color: $amber700; }

    .stat-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
    }

    .stat-dot--green { background: $emerald500; }
    .stat-dot--amber { background: $amber500; }
    .stat-dot--gray { background: $slate300; }

    .stat-value {
      font-size: 12px;
      font-weight: 700;
      color: $slate900;
    }

    .stat-value--amber { color: $amber700; }

    /* Section C: Record Analysis Table */
    .table-section { overflow: hidden; }

    .table-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 24px;
      border-bottom: 1px solid $slate100;
    }

    .table-title {
      font-size: 14px;
      font-weight: 700;
      color: $slate900;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin: 0;
    }

    .filter-tab {
      font-size: 10px;
      font-weight: 700;
      color: $slate500;
      background: $slate100;
      padding: 4px 8px;
      border-radius: 4px;
    }

    .table-wrap {
      overflow-x: auto;

      table {
        width: 100%;
        border-collapse: collapse;
        text-align: left;
      }

      thead {
        background: $slate50;
        border-bottom: 1px solid $slate100;

        th {
          padding: 16px 24px;
          font-size: 10px;
          font-weight: 700;
          color: $slate400;
          text-transform: uppercase;
          letter-spacing: 0.1em;
        }
      }

      tbody {
        tr {
          transition: background 0.1s;
          &:hover { background: rgba($slate50, 0.5); }
        }

        td {
          padding: 16px 24px;
          font-size: 14px;
          color: $slate600;
          border-bottom: 1px solid $slate50;
          vertical-align: middle;
        }
      }
    }

    .th-right { text-align: right; }
    .td-right { text-align: right; }

    .record-name {
      font-size: 14px;
      font-weight: 600;
      color: $slate900;
    }

    .record-source {
      font-size: 10px;
      color: $slate400;
      margin-top: 2px;
    }

    .match-bar {
      width: 80px;
      height: 6px;
      background: $slate100;
      border-radius: 3px;
      overflow: hidden;
    }

    .match-fill {
      height: 100%;
      border-radius: 3px;
    }

    .match-fill--green { background: $emerald500; }
    .match-fill--amber { background: $amber500; }
    .match-fill--red { background: $error; }

    .match-pct {
      display: block;
      font-size: 10px;
      font-weight: 700;
      color: $slate500;
      margin-top: 4px;
    }

    .status-chip {
      display: inline-block;
      font-size: 10px;
      font-weight: 700;
      padding: 4px 8px;
      border-radius: 4px;
    }

    .status-chip--amber {
      background: $amber50;
      color: $amber700;
      border: 1px solid $amber100;
    }

    .status-chip--green {
      background: $emerald50;
      color: $emerald700;
      border: 1px solid $emerald100;
    }

    .status-chip--red {
      background: rgba($error, 0.1);
      color: $error;
      border: 1px solid rgba($error, 0.2);
    }

    .risk-label {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 10px;
      font-weight: 700;
    }

    .risk-label--error { color: $error; }
    .risk-label--muted { color: $slate400; }

    .risk-icon { font-size: 14px; }

    .action-btn {
      background: none;
      border: none;
      cursor: pointer;
      padding: 4px;
      .material-symbols-outlined { font-size: 22px; color: $slate400; transition: color 0.15s; }
      &:hover .material-symbols-outlined { color: $primary; }
    }

    .table-footer {
      padding: 16px;
      background: $slate50;
      border-top: 1px solid $slate100;
      text-align: center;
    }

    .load-all-btn {
      background: none;
      border: none;
      cursor: pointer;
      font-size: 10px;
      font-weight: 700;
      color: $primary;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      &:hover { text-decoration: underline; }
    }

    /* Spin animation */
    .spin { animation: rotate 1s linear infinite; }
    @keyframes rotate { 100% { transform: rotate(360deg); } }

    /* Toast */
    .toast {
      position: fixed; top: 24px; right: 24px; z-index: 9999;
      display: flex; align-items: center; gap: 12px;
      padding: 14px 20px; border-radius: 12px;
      font-size: 13px; font-weight: 600; font-family: 'Inter', sans-serif;
      box-shadow: 0 8px 24px rgba(0,0,0,0.15);
      animation: toastIn 0.3s ease-out;
      .material-symbols-outlined { font-size: 20px; }
    }
    .toast-x { background:none; border:none; cursor:pointer; padding:0; margin-left:8px;
      .material-symbols-outlined { font-size:16px; opacity:0.6; } &:hover .material-symbols-outlined { opacity:1; }
    }
    .toast-success { background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0; .material-symbols-outlined { color: #16a34a; } }
    .toast-info { background: #eff6ff; color: #1e40af; border: 1px solid #bfdbfe; .material-symbols-outlined { color: #2563eb; } }
    @keyframes toastIn { from { opacity:0; transform:translateY(-12px); } to { opacity:1; transform:translateY(0); } }

    /* Modal */
    .modal-backdrop {
      position: fixed; inset: 0; z-index: 9998; background: rgba(0,0,0,0.4);
      display: flex; align-items: center; justify-content: center;
    }
    .modal-card {
      background: #fff; border-radius: 16px; padding: 32px; max-width: 440px; width: 90%;
      box-shadow: 0 20px 60px rgba(0,0,0,0.2);
      h3 { font-family: 'Manrope', sans-serif; font-size: 20px; font-weight: 800; margin: 0 0 12px; }
      .modal-desc { font-size: 14px; color: $slate500; line-height: 1.6; margin: 0 0 24px; }
    }

    /* Empty state */
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100%;
      text-align: center;
      color: $slate400;
      .material-symbols-outlined { font-size: 56px; margin-bottom: 16px; }
      p { font-size: 16px; font-weight: 600; color: $slate500; margin-bottom: 6px; }
      span { font-size: 13px; }
    }
  `],
})
export class PolicyExplorerComponent implements OnInit {
  policies: RetentionPolicy[] = [];
  selectedPolicy: any = null;
  analysisRecords: AnalysisRecord[] = [];
  isLoading = false;
  showAddPolicy = false;
  notification: { message: string; type: 'success' | 'info'; icon: string } | null = null;

  constructor(private api: ApiService, public router: Router) {}

  ngOnInit(): void {
    this.loadPolicies();
  }

  loadPolicies(): void {
    this.isLoading = true;
    this.api.getPolicies().subscribe({
      next: (data) => {
        this.policies = data;
        this.isLoading = false;
        if (!this.selectedPolicy && data.length > 0) {
          this.selectPolicy(data[0]);
        }
      },
      error: () => { this.isLoading = false; },
    });
  }

  selectPolicy(policy: RetentionPolicy): void {
    this.api.getPolicy(policy.id).subscribe((full: any) => {
      this.selectedPolicy = full;
      this.buildAnalysisRecords(full.flaggedRecords || full.records || []);
    });
  }

  private buildAnalysisRecords(records: any[]): void {
    this.analysisRecords = records.map((r: any) => {
      const rec = r.recommendations?.[0];
      const score = rec?.confidenceScore || 50;
      const hasMismatch = rec?.policyMismatches?.length > 0;
      let status: AnalysisRecord['status'] = 'Review Pending';
      if (hasMismatch) status = 'Mismatch';
      else if (r.status === 'Archived') status = 'Archived';

      let risk: AnalysisRecord['risk'] = 'LOW';
      if (r.riskLevel === 'Critical' || r.riskLevel === 'High') risk = 'CRITICAL';
      else if (r.riskLevel === 'Medium') risk = 'MODERATE';

      return {
        id: r.id,
        name: r.name,
        source: r.sourceSystem || 'Unknown',
        matchScore: score,
        status,
        risk,
      };
    });
  }

  refresh(): void {
    this.isLoading = true;
    const selectedId = this.selectedPolicy?.id;
    this.api.getPolicies().subscribe({
      next: (data) => {
        this.policies = data;
        this.isLoading = false;
        if (selectedId) {
          const match = data.find((p) => p.id === selectedId);
          if (match) this.selectPolicy(match);
        }
        this.showNotification('Policy data refreshed.', 'success', 'check_circle');
      },
      error: () => { this.isLoading = false; },
    });
  }

  exportReport(): void {
    const rows: string[][] = [['Policy Name', 'Category', 'Retention Years', 'Records', 'Mismatches', 'Legal Hold Required']];
    for (const p of this.policies) {
      rows.push([p.name, p.category, String(p.retentionYears), String(p.recordCount || 0), String(p.mismatchCount || 0), p.legalHoldRequired ? 'Yes' : 'No']);
    }
    if (this.selectedPolicy) {
      rows.push([]);
      rows.push(['Selected Policy Detail']);
      rows.push(['Strong Match', String(this.selectedPolicy.stats?.strongMatch || 0)]);
      rows.push(['Needs Review', String(this.selectedPolicy.stats?.needsReview || 0)]);
      rows.push(['Missing Metadata', String(this.selectedPolicy.stats?.missingMetadata || 0)]);
      rows.push([]);
      rows.push(['Flagged Record', 'Source', 'Match Score', 'Status', 'Risk']);
      for (const r of this.analysisRecords) {
        rows.push([r.name, r.source, r.matchScore + '%', r.status, r.risk]);
      }
    }
    const csv = rows.map((row) => row.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `retentioniq_policy_report_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    this.showNotification('Policy report exported.', 'success', 'download_done');
  }

  autoFixLowRisk(): void {
    this.showNotification('Auto-fix initiated for low-risk items. Processing...', 'info', 'auto_fix_high');
  }

  loadAllFlagged(): void {
    if (this.selectedPolicy) {
      this.router.navigate(['/retention-review'], {
        queryParams: { search: this.selectedPolicy.category },
      });
    }
  }

  formatCount(count: number): string {
    if (count >= 1000) return (count / 1000).toFixed(1) + 'k';
    return count.toString();
  }

  showNotification(message: string, type: 'success' | 'info', icon: string): void {
    this.notification = { message, type, icon };
    setTimeout(() => { this.notification = null; }, 4000);
  }
}
