import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-exceptions',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <!-- Critical Banner -->
    <div class="critical-banner">
      <div class="banner-left">
        <span class="material-symbols-outlined banner-icon">warning</span>
        <p class="banner-text">Critical Exception: Legal hold override detected on {{ summary.legalHoldConflicts }} items scheduled for disposal.</p>
      </div>
      <button class="banner-action" (click)="filterBySeverity('Critical')">Take Action</button>
    </div>

    <!-- Page Header -->
    <div class="page-header">
      <div class="header-info">
        <div class="title-row">
          <h2 class="page-title">Compliance Exceptions</h2>
          <span class="active-badge">{{ filteredAlerts.length }} Active Issues</span>
        </div>
        <p class="page-subtitle">Monitor policy mismatches, legal hold conflicts, and retention issues requiring review.</p>
      </div>
      <div class="header-actions">
        <div class="search-box">
          <span class="material-symbols-outlined search-icon">search</span>
          <input type="text" placeholder="Search exceptions by ID or record name..." [(ngModel)]="searchQuery" (input)="applyFilters()" />
        </div>
        <button class="export-btn" (click)="exportExceptions()">
          <span class="material-symbols-outlined">download</span>
          Export Exceptions
        </button>
      </div>
    </div>

    <div class="content-wrapper">
      <!-- Summary Cards -->
      <section class="summary-grid">
        <div
          class="metric-card"
          *ngFor="let card of metricCards"
          [ngClass]="card.cssClass">
          <div>
            <p class="metric-label" [style.color]="card.labelColor">{{ card.label }}</p>
            <h3 class="metric-value" [style.color]="card.valueColor">{{ card.value }}</h3>
          </div>
          <div class="metric-footer" [style.color]="card.footerColor">
            <span class="material-symbols-outlined metric-footer-icon">{{ card.icon }}</span>
            {{ card.footerText }}
          </div>
        </div>
      </section>

      <!-- Tabs & Filters -->
      <div class="filters-row">
        <div class="tab-group">
          <button
            *ngFor="let tab of tabs"
            class="tab-btn"
            [class.active]="activeTab === tab"
            (click)="filterBySeverity(tab)">
            {{ tab }}
          </button>
        </div>
        <div class="filter-actions">
          <button class="filter-btn" (click)="toggleFilterPanel()">
            <span class="material-symbols-outlined">filter_list</span>
            Filter View
          </button>
          <button class="filter-btn" (click)="toggleSort()">
            <span class="material-symbols-outlined">sort</span>
            Sort {{ sortAsc ? '↑' : '↓' }}
          </button>
        </div>
      </div>

      <!-- Alert Table -->
      <div class="alert-table-wrapper">
        <table class="alert-table">
          <thead>
            <tr>
              <th>Alert Type</th>
              <th>Record Name</th>
              <th>Department</th>
              <th class="center">Severity</th>
              <th>Issue Summary</th>
              <th class="right">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let alert of pagedAlerts" (click)="openRecord(alert)" style="cursor:pointer">
              <td>
                <div class="alert-type">
                  <div class="alert-icon-box" [ngClass]="alert.iconBgClass">
                    <span
                      class="material-symbols-outlined"
                      [style]="alert.iconStyle">{{ alert.icon }}</span>
                  </div>
                  <span class="alert-type-label">{{ alert.type }}</span>
                </div>
              </td>
              <td>
                <div class="record-info">
                  <span class="record-name">{{ alert.recordName }}</span>
                  <span class="record-id">ID: {{ alert.recordId }}</span>
                </div>
              </td>
              <td>
                <span class="dept-badge">{{ alert.department }}</span>
              </td>
              <td class="center">
                <span class="severity-badge" [ngClass]="alert.severityClass">{{ alert.severity }}</span>
              </td>
              <td class="issue-col">
                <p class="issue-text">{{ alert.summary }}</p>
              </td>
              <td class="right">
                <div class="action-btns">
                  <button class="btn-open" (click)="openRecord(alert)">Open Record</button>
                  <button class="btn-resolve" [ngClass]="alert.actionClass" (click)="resolveAlert(alert)">{{ alert.actionLabel }}</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <!-- Pagination -->
        <div class="pagination-bar">
          <p class="pagination-text">Showing {{ pagedAlerts.length }} of {{ filteredAlerts.length }} active exceptions</p>
          <div class="pagination-nav">
            <button class="page-btn" [disabled]="currentPage === 1" (click)="currentPage = currentPage - 1; updatePaged()">
              <span class="material-symbols-outlined">chevron_left</span>
            </button>
            <span class="page-indicator">{{ currentPage }} / {{ totalPages }}</span>
            <button class="page-btn" [disabled]="currentPage >= totalPages" (click)="currentPage = currentPage + 1; updatePaged()">
              <span class="material-symbols-outlined">chevron_right</span>
            </button>
          </div>
        </div>
      </div>

      <!-- System Health Section -->
      <section class="system-health">
        <div class="health-decoration" aria-hidden="true">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d="M0 100 Q 25 50 50 100 T 100 100" fill="none" stroke="currentColor" stroke-width="0.5"/>
            <path d="M0 80 Q 30 40 60 80 T 100 80" fill="none" stroke="currentColor" stroke-width="0.5"/>
          </svg>
        </div>
        <div class="health-content">
          <div class="health-main">
            <div class="engine-status">
              <span class="pulse-dot"></span>
              <span class="engine-label">Proactive Engine v4.2 Active</span>
            </div>
            <h3 class="health-headline">Continuous monitoring for metadata anomalies.</h3>
            <p class="health-description">
              Our compliance engine is actively monitoring {{ summary.totalRecords || 'all' }} records.
              Current policy mismatches: {{ summary.policyMismatches }}.
            </p>
            <div class="health-cta">
              <button class="audit-btn" (click)="triggerAudit()">Trigger Manual Compliance Audit</button>
            </div>
          </div>
          <div class="health-logs">
            <div class="logs-header">
              <h5 class="logs-title">System Health Logs</h5>
              <button class="logs-history-btn" (click)="showHistory = !showHistory">History</button>
            </div>
            <div class="logs-list">
              <div class="log-entry" *ngFor="let log of healthLogs">
                <span class="log-label">{{ log.label }}</span>
                <span class="log-status" [ngClass]="log.statusClass">{{ log.status }}</span>
              </div>
              <div *ngIf="showHistory" class="log-entry" style="border-top: 1px solid rgba(255,255,255,0.1); padding-top: 12px;">
                <span class="log-label">Last full audit</span>
                <span class="log-status passed">COMPLETED</span>
              </div>
              <div *ngIf="showHistory" class="log-entry">
                <span class="log-label">Geo-retention sync</span>
                <span class="log-status passed">PASSED</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      margin: -24px -32px;
    }

    /* ── Critical Banner ── */
    .critical-banner {
      background: var(--error);
      color: #fff;
      padding: 8px 32px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .banner-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .banner-icon { font-size: 14px; }

    .banner-text {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin: 0;
    }

    .banner-action {
      background: none;
      border: none;
      color: #fff;
      font-size: 10px;
      font-weight: 900;
      text-decoration: underline;
      text-transform: uppercase;
      cursor: pointer;
      font-family: var(--font-body);
      white-space: nowrap;
    }

    /* ── Page Header ── */
    .page-header {
      height: 80px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0 32px;
      background: rgba(255, 255, 255, 0.85);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border-bottom: 1px solid rgba(198, 198, 205, 0.1);
      position: sticky;
      top: 0;
      z-index: 10;
    }

    .title-row {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .page-title {
      font-family: var(--font-headline);
      font-size: 24px;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: #0f172a;
      margin: 0;
    }

    .active-badge {
      padding: 2px 8px;
      background: var(--error-container);
      color: #93000a;
      font-size: 10px;
      font-weight: 700;
      border-radius: 4px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .page-subtitle {
      font-size: 12px;
      color: var(--on-surface-variant);
      font-weight: 500;
      margin: 2px 0 0;
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .search-box {
      position: relative;

      .search-icon {
        position: absolute;
        left: 12px;
        top: 50%;
        transform: translateY(-50%);
        font-size: 20px;
        color: #94a3b8;
        pointer-events: none;
      }

      input {
        padding: 8px 16px 8px 40px;
        background: var(--surface-low);
        border: none;
        border-radius: 8px;
        font-size: 13px;
        width: 288px;
        color: var(--on-surface);
        font-family: var(--font-body);
        outline: none;
        transition: box-shadow 0.15s;

        &::placeholder { color: #94a3b8; }
        &:focus { box-shadow: 0 0 0 2px rgba(0, 0, 0, 0.1); }
      }
    }

    .export-btn {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      background: var(--primary);
      color: #fff;
      border: none;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      font-family: var(--font-body);
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
      transition: background 0.15s;

      .material-symbols-outlined { font-size: 18px; }
      &:hover { background: #1e293b; }
    }

    /* ── Content Wrapper ── */
    .content-wrapper {
      padding: 32px;
      max-width: 1600px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 32px;
    }

    /* ── Summary Cards ── */
    .summary-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 16px;
    }

    .metric-card {
      background: #fff;
      padding: 20px;
      border-radius: 12px;
      border: 1px solid rgba(198, 198, 205, 0.1);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.03);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }

    .metric-card.critical-risk {
      background: rgba(255, 218, 214, 0.2);
      border-color: rgba(186, 26, 26, 0.1);
      box-shadow: 0 4px 12px rgba(186, 26, 26, 0.05);
    }

    .metric-label {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      margin: 0 0 8px;
    }

    .metric-value {
      font-family: var(--font-headline);
      font-size: 30px;
      font-weight: 800;
      color: var(--on-surface);
      margin: 0;
      line-height: 1;
    }

    .metric-footer {
      margin-top: 12px;
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 10px;
      font-weight: 600;
    }

    .metric-footer-icon { font-size: 14px; }

    /* ── Tabs & Filters ── */
    .filters-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 16px;
    }

    .tab-group {
      display: inline-flex;
      background: var(--surface-medium);
      padding: 4px;
      border-radius: 12px;
    }

    .tab-btn {
      padding: 8px 20px;
      border: none;
      background: transparent;
      border-radius: 8px;
      font-size: 12px;
      font-weight: 700;
      color: var(--secondary);
      cursor: pointer;
      font-family: var(--font-body);
      transition: all 0.15s;

      &:hover { color: var(--on-surface); }

      &.active {
        background: #fff;
        color: var(--on-surface);
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
      }
    }

    .filter-actions {
      display: flex;
      gap: 8px;
    }

    .filter-btn {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      background: #fff;
      border: 1px solid rgba(198, 198, 205, 0.3);
      border-radius: 8px;
      font-size: 12px;
      font-weight: 700;
      color: var(--on-surface);
      cursor: pointer;
      font-family: var(--font-body);
      transition: background 0.15s;

      .material-symbols-outlined { font-size: 16px; }
      &:hover { background: var(--surface-low); }
    }

    /* ── Alert Table ── */
    .alert-table-wrapper {
      background: #fff;
      border: 1px solid rgba(198, 198, 205, 0.1);
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 12px 32px rgba(25, 28, 30, 0.03);
    }

    .alert-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;

      thead tr {
        background: #f8fafc;
        border-bottom: 1px solid rgba(198, 198, 205, 0.1);
      }

      th {
        padding: 16px 24px;
        font-size: 10px;
        font-weight: 900;
        text-transform: uppercase;
        letter-spacing: 0.1em;
        color: var(--secondary);

        &.center { text-align: center; }
        &.right { text-align: right; }
      }

      tbody tr {
        border-bottom: 1px solid rgba(198, 198, 205, 0.05);
        transition: background 0.15s;

        &:hover { background: rgba(248, 250, 252, 0.5); }
        &:last-child { border-bottom: none; }
      }

      td {
        padding: 20px 24px;
        vertical-align: middle;

        &.center { text-align: center; }
        &.right { text-align: right; }
      }
    }

    .alert-type {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .alert-icon-box {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;

      .material-symbols-outlined { font-size: 18px; }

      &.bg-error {
        background: rgba(255, 218, 214, 0.2);
        color: var(--error);
      }

      &.bg-tertiary {
        background: rgba(252, 222, 181, 0.3);
        color: #98805d;
      }

      &.bg-secondary {
        background: var(--surface-high);
        color: var(--secondary);
      }
    }

    .alert-type-label {
      font-size: 12px;
      font-weight: 700;
    }

    .record-info {
      display: flex;
      flex-direction: column;
    }

    .record-name {
      font-size: 13px;
      font-weight: 700;
      color: var(--on-surface);
    }

    .record-id {
      font-size: 10px;
      color: var(--secondary);
    }

    .dept-badge {
      font-size: 12px;
      font-weight: 500;
      padding: 4px 8px;
      background: var(--surface-medium);
      border-radius: 6px;
      white-space: nowrap;
    }

    .severity-badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 9px;
      font-weight: 900;
      text-transform: uppercase;

      &.critical { background: var(--error); color: #fff; }
      &.high { background: var(--error); color: #fff; }
      &.medium { background: #fcdeb5; color: #271901; }
      &.low { background: #54647a; color: #fff; }
    }

    .issue-col { max-width: 280px; }

    .issue-text {
      font-size: 12px;
      color: var(--on-surface-variant);
      line-height: 1.6;
      margin: 0;
    }

    .action-btns {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
    }

    .btn-open {
      padding: 6px 12px;
      font-size: 10px;
      font-weight: 700;
      color: var(--secondary);
      background: transparent;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      font-family: var(--font-body);
      transition: background 0.15s;

      &:hover { background: var(--surface-medium); }
    }

    .btn-resolve {
      padding: 6px 12px;
      font-size: 10px;
      font-weight: 700;
      color: #fff;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      font-family: var(--font-body);
      transition: opacity 0.15s;

      &.action-error { background: var(--error); }
      &.action-primary { background: var(--primary); }
      &.action-secondary { background: var(--secondary); }

      &:hover { opacity: 0.9; }
    }

    /* ── Pagination ── */
    .pagination-bar {
      padding: 16px 24px;
      background: #f8fafc;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .pagination-text {
      font-size: 10px;
      font-weight: 700;
      color: var(--secondary);
      text-transform: uppercase;
      letter-spacing: 0.1em;
      margin: 0;
    }

    .pagination-nav {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .page-btn {
      padding: 4px;
      border: none;
      background: transparent;
      border-radius: 4px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background 0.15s;

      .material-symbols-outlined { font-size: 18px; }
      &:hover:not(:disabled) { background: var(--surface-medium); }
      &:disabled { opacity: 0.3; cursor: default; }
    }

    .page-indicator {
      padding: 0 8px;
      font-size: 10px;
      font-weight: 700;
    }

    /* ── System Health ── */
    .system-health {
      background: var(--primary-container);
      border-radius: 16px;
      padding: 32px;
      overflow: hidden;
      position: relative;
      border: 1px solid rgba(255, 255, 255, 0.1);
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.12);
    }

    .health-decoration {
      position: absolute;
      top: 0;
      right: 0;
      width: 50%;
      height: 100%;
      opacity: 0.1;
      pointer-events: none;
      color: #fff;

      svg { width: 100%; height: 100%; }
    }

    .health-content {
      position: relative;
      z-index: 1;
      display: flex;
      align-items: center;
      gap: 40px;
    }

    .health-main {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .engine-status {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .pulse-dot {
      width: 8px;
      height: 8px;
      background: #34d399;
      border-radius: 50%;
      animation: pulse 2s infinite;
    }

    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.4; }
    }

    .engine-label {
      font-size: 12px;
      font-weight: 700;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.1em;
    }

    .health-headline {
      font-family: var(--font-headline);
      font-size: 30px;
      font-weight: 800;
      color: #fff;
      line-height: 1.2;
      margin: 0;
    }

    .health-description {
      font-size: 13px;
      color: #94a3b8;
      max-width: 560px;
      line-height: 1.6;
      margin: 0;
    }

    .health-cta { padding-top: 8px; }

    .audit-btn {
      padding: 12px 24px;
      background: #fff;
      color: var(--primary-container);
      border: none;
      border-radius: 8px;
      font-size: 12px;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      cursor: pointer;
      font-family: var(--font-body);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      transition: transform 0.15s;

      &:hover { transform: scale(1.02); }
    }

    .health-logs {
      width: 320px;
      flex-shrink: 0;
      background: rgba(255, 255, 255, 0.85);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 12px;
      padding: 20px;
    }

    .logs-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 12px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    }

    .logs-title {
      font-size: 12px;
      font-weight: 700;
      color: #fff;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      margin: 0;
    }

    .logs-history-btn {
      font-size: 10px;
      font-weight: 700;
      color: #94a3b8;
      text-decoration: underline;
      background: none;
      border: none;
      cursor: pointer;
      font-family: var(--font-body);
    }

    .logs-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding-top: 16px;
    }

    .log-entry {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 12px;
    }

    .log-label { color: #94a3b8; }

    .log-status {
      font-weight: 700;

      &.passed { color: #34d399; }
      &.pending { color: #98805d; }
    }

    /* ── Responsive ── */
    @media (max-width: 1400px) {
      .summary-grid { grid-template-columns: repeat(3, 1fr); }
    }

    @media (max-width: 1100px) {
      .health-content {
        flex-direction: column;
        align-items: flex-start;
      }

      .health-logs { width: 100%; }
    }

    @media (max-width: 900px) {
      .summary-grid { grid-template-columns: repeat(2, 1fr); }

      .page-header {
        flex-direction: column;
        align-items: flex-start;
        height: auto;
        padding: 16px 32px;
        gap: 12px;
      }

      .header-actions { width: 100%; }

      .search-box input { width: 100%; }

      .filters-row {
        flex-direction: column;
        align-items: stretch;
      }
    }

    @media (max-width: 640px) {
      .summary-grid { grid-template-columns: 1fr; }

      .alert-table-wrapper { overflow-x: auto; }
    }
  `],
})
export class ExceptionsComponent implements OnInit {
  tabs = ['All Alerts', 'Critical', 'High', 'Medium', 'Low'];
  activeTab = 'All Alerts';
  sortAsc = false;
  searchQuery = '';
  currentPage = 1;
  pageSize = 10;
  showHistory = false;

  summary: any = {};
  metricCards: any[] = [];
  alerts: any[] = [];
  filteredAlerts: any[] = [];
  pagedAlerts: any[] = [];

  healthLogs = [
    { label: 'Cross-border validation', status: 'PASSED', statusClass: 'passed' },
    { label: 'PII scrub verification', status: 'PASSED', statusClass: 'passed' },
    { label: 'Immutable storage check', status: 'PENDING', statusClass: 'pending' },
  ];

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredAlerts.length / this.pageSize));
  }

  constructor(private api: ApiService, private router: Router) {}

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.api.getExceptions().subscribe((data: any) => {
      this.summary = data.summary;
      this.buildMetricCards(data.summary);
      this.alerts = (data.exceptions || []).map((rec: any) => this.mapRecordToAlert(rec));
      this.applyFilters();
    });
  }

  private buildMetricCards(s: any): void {
    this.metricCards = [
      { label: 'Policy Mismatches', value: s.policyMismatches || 0, icon: 'update',
        footerText: 'Pending review', labelColor: '#98805d', valueColor: '#191c1e', footerColor: '#98805d', cssClass: '' },
      { label: 'Missing Metadata', value: s.missingMetadata || 0, icon: 'category',
        footerText: 'Auto-fillable candidates', labelColor: '#505f76', valueColor: '#191c1e', footerColor: '#505f76', cssClass: '' },
      { label: 'Legal Hold Conflicts', value: s.legalHoldConflicts || 0, icon: 'gavel',
        footerText: 'Requires intervention', labelColor: '#ba1a1a', valueColor: '#ba1a1a', footerColor: '#ba1a1a', cssClass: '' },
      { label: 'Expiring Soon', value: s.expiringSoon || 0, icon: 'timer',
        footerText: 'Within retention window', labelColor: '#54647a', valueColor: '#191c1e', footerColor: '#54647a', cssClass: '' },
      { label: 'Critical Risk', value: s.criticalRisk || 0, icon: 'trending_up',
        footerText: 'Needs immediate attention', labelColor: '#ba1a1a', valueColor: '#ba1a1a', footerColor: '#ba1a1a', cssClass: 'critical-risk' },
    ];
  }

  private mapRecordToAlert(rec: any): any {
    const risk = rec.riskLevel || 'Medium';
    const hasMismatch = rec.recommendations?.[0]?.policyMismatches?.length > 0;
    const missingMeta = !rec.metadata;
    const legalConflict = rec.legalHold && ['Delete Eligible', 'Archived'].includes(rec.status);

    let type = 'Policy Mismatch'; let icon = 'policy'; let iconBgClass = 'bg-tertiary'; let iconStyle = '';
    let summary = `Record "${rec.name}" has a policy configuration that needs review.`;

    if (legalConflict) {
      type = 'Legal Hold Conflict'; icon = 'gavel'; iconBgClass = 'bg-error';
      iconStyle = "font-variation-settings: 'FILL' 1";
      summary = `Disposal blocked: "${rec.name}" under legal hold but marked as ${rec.status}.`;
    } else if (missingMeta) {
      type = 'Missing Metadata'; icon = 'category'; iconBgClass = 'bg-secondary';
      summary = `"${rec.name}" is missing required metadata fields for compliance.`;
    } else if (hasMismatch) {
      summary = `"${rec.name}" has policy mismatches detected by AI mapping engine.`;
    }

    return {
      id: rec.id, type, icon, iconBgClass, iconStyle,
      recordName: rec.name, recordId: '#' + (rec.id || '').slice(0, 8),
      department: rec.department || 'General',
      severity: risk, severityClass: risk.toLowerCase(),
      summary,
      actionLabel: legalConflict || risk === 'Critical' ? 'Resolve' : 'Assign',
      actionClass: risk === 'Critical' ? 'action-error' : risk === 'High' ? 'action-primary' : 'action-secondary',
    };
  }

  filterBySeverity(sev: string): void {
    this.activeTab = sev;
    this.applyFilters();
  }

  applyFilters(): void {
    let result = this.activeTab === 'All Alerts' ? [...this.alerts] : this.alerts.filter(a => a.severity === this.activeTab);
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      result = result.filter(a => a.recordName.toLowerCase().includes(q) || a.recordId.toLowerCase().includes(q) || a.department.toLowerCase().includes(q) || a.type.toLowerCase().includes(q));
    }
    this.filteredAlerts = result;
    if (!this.sortAsc) {
      const order = ['Critical', 'High', 'Medium', 'Low'];
      this.filteredAlerts.sort((a, b) => order.indexOf(a.severity) - order.indexOf(b.severity));
    } else {
      const order = ['Low', 'Medium', 'High', 'Critical'];
      this.filteredAlerts.sort((a, b) => order.indexOf(a.severity) - order.indexOf(b.severity));
    }
    this.currentPage = 1;
    this.updatePaged();
  }

  updatePaged(): void {
    const start = (this.currentPage - 1) * this.pageSize;
    this.pagedAlerts = this.filteredAlerts.slice(start, start + this.pageSize);
  }

  toggleSort(): void {
    this.sortAsc = !this.sortAsc;
    this.applyFilters();
  }

  toggleFilterPanel(): void {
    this.activeTab = this.activeTab === 'All Alerts' ? 'Critical' : 'All Alerts';
    this.applyFilters();
  }

  openRecord(alert: any): void {
    if (alert.id) this.router.navigate(['/record', alert.id]);
  }

  resolveAlert(alert: any): void {
    this.alerts = this.alerts.filter(a => a !== alert);
    this.applyFilters();
  }

  exportExceptions(): void {
    const rows = [['Type', 'Record', 'Department', 'Severity', 'Summary']];
    for (const a of this.filteredAlerts) {
      rows.push([a.type, a.recordName, a.department, a.severity, a.summary]);
    }
    const csv = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `exceptions_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click(); URL.revokeObjectURL(url);
  }

  triggerAudit(): void {
    this.api.runScan().subscribe(() => this.loadData());
  }
}
