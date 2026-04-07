import { Component, OnInit, AfterViewInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Chart, registerables } from 'chart.js';
import { RiskBadgeComponent } from '../../shared/components/risk-badge/risk-badge.component';
import { ApiService } from '../../core/services/api.service';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RiskBadgeComponent],
  template: `
    <div class="dashboard">
      @if (isLoading) {
        <div class="loading-bar"><div class="loading-bar-fill"></div></div>
      }

      @if (notification) {
        <div class="toast" [class]="'toast toast-' + notification.type">
          <span class="material-symbols-outlined">{{ notification.icon }}</span>
          <span>{{ notification.message }}</span>
          <button class="toast-close" (click)="notification = null"><span class="material-symbols-outlined">close</span></button>
        </div>
      }

      <!-- Header -->
      <div class="page-header">
        <div>
          <nav class="breadcrumb">
            <span>Platform</span>
            <span class="material-symbols-outlined bc-sep">chevron_right</span>
            <span class="bc-current">Compliance Overview</span>
          </nav>
          <h2 class="page-title">Compliance Overview</h2>
          <p class="page-subtitle">Monitor records retention, legal hold conflicts, and compliance risks across enterprise content.</p>
        </div>
        <div class="header-actions">
          <div class="date-filter-wrap">
            <button class="btn-secondary" (click)="showDateFilter = !showDateFilter">
              <span class="material-symbols-outlined">calendar_today</span> {{ selectedDateRange }}
            </button>
            @if (showDateFilter) {
              <div class="date-dropdown">
                @for (opt of dateOptions; track opt) {
                  <button class="date-opt" [class.active]="selectedDateRange === opt" (click)="selectDateRange(opt)">{{ opt }}</button>
                }
              </div>
            }
          </div>
          <button class="btn-secondary" (click)="refreshData()"><span class="material-symbols-outlined">refresh</span> Refresh Data</button>
          <button class="btn-secondary" (click)="exportReport()"><span class="material-symbols-outlined">download</span> Export Report</button>
          <button class="btn-primary" (click)="runScan()" [disabled]="isScanning">
            @if (isScanning) {
              <span class="material-symbols-outlined spin">progress_activity</span> Scanning...
            } @else {
              <span class="material-symbols-outlined filled">bolt</span> Run AI Scan
            }
          </button>
        </div>
      </div>

      <!-- KPI Grid -->
      <div class="kpi-grid">
        <div class="kpi-card kpi-border-black">
          <p class="kpi-label">Total Records Analyzed</p>
          <p class="kpi-value">{{ formatNumber(stats.totalRecords) }}</p>
          <div class="kpi-badge kpi-badge-green">
            <span class="material-symbols-outlined">trending_up</span>
            <span>Across all departments</span>
          </div>
        </div>
        <div class="kpi-card kpi-border-brown">
          <p class="kpi-label">Compliance Health Score</p>
          <p class="kpi-value">{{ stats.complianceScore }}%</p>
          <div class="kpi-badge kpi-badge-blue">
            <span class="material-symbols-outlined">check_circle</span>
            <span>Stable this week</span>
          </div>
        </div>
        <div class="kpi-card kpi-border-error">
          <p class="kpi-label">High-Risk Records</p>
          <p class="kpi-value">{{ formatNumber(stats.highRiskCount) }}</p>
          <div class="kpi-badge kpi-badge-red">
            <span class="material-symbols-outlined">warning</span>
            <span>Needs immediate review</span>
          </div>
        </div>
        <div class="kpi-card kpi-border-secondary">
          <p class="kpi-label">Legal Hold Records</p>
          <p class="kpi-value">{{ formatNumber(stats.legalHoldCount) }}</p>
          <div class="kpi-badge kpi-badge-slate">
            <span class="material-symbols-outlined">lock</span>
            <span>Under legal protection</span>
          </div>
        </div>
        <div class="kpi-card kpi-border-teal">
          <p class="kpi-label">Archive Candidates</p>
          <p class="kpi-value">{{ formatNumber(stats.archiveCandidates) }}</p>
          <div class="kpi-badge kpi-badge-slate">
            <span class="material-symbols-outlined">archive</span>
            <span>Safe to archive</span>
          </div>
        </div>
        <div class="kpi-card kpi-border-outline">
          <p class="kpi-label">Delete Candidates</p>
          <p class="kpi-value">{{ formatNumber(stats.deleteCandidates) }}</p>
          <div class="kpi-badge kpi-badge-slate">
            <span class="material-symbols-outlined">delete_sweep</span>
            <span>Eligible for cleanup</span>
          </div>
        </div>
      </div>

      <!-- Main Grid: 8+4 columns -->
      <div class="main-grid">
        <!-- Left Column (8 cols) -->
        <div class="left-col">
          <!-- Charts Row -->
          <div class="charts-row">
            <!-- Risk Distribution -->
            <div class="card">
              <div class="card-header">
                <h3 class="card-title">Risk Distribution</h3>
                <span class="material-symbols-outlined icon-muted">pie_chart</span>
              </div>
                <div class="risk-chart-layout">
                <div class="donut-wrap">
                  <canvas #riskChart></canvas>
                  <div class="donut-center">
                    <span class="donut-value">{{ formatCompact(stats.totalRecords) }}</span>
                    <span class="donut-label">Total Items</span>
                  </div>
                </div>
                <div class="risk-legend">
                  @for (r of riskDistribution; track r.level) {
                    <div class="legend-item" [class.legend-critical]="r.level === 'Critical'">
                      <div class="legend-dot" [class]="'bg-' + r.bg"></div>
                      <span class="legend-text">{{ r.level }}</span>
                      <span class="legend-val">{{ formatNumber(r.count) }}</span>
                    </div>
                  }
                </div>
              </div>
            </div>

            <!-- Retention Category Breakdown -->
            <div class="card">
              <div class="card-header">
                <h3 class="card-title">Retention Category Breakdown</h3>
                <span class="material-symbols-outlined icon-muted">bar_chart</span>
              </div>
              <div class="category-bars">
                @for (cat of categories; track cat.label) {
                  <div class="cat-row">
                    <div class="cat-meta">
                      <span class="cat-label">{{ cat.label }}</span>
                      <span class="cat-pct">{{ cat.pct }}%</span>
                    </div>
                    <div class="cat-track">
                      <div class="cat-fill" [style.width.%]="cat.pct" [style.background]="cat.color"></div>
                    </div>
                  </div>
                }
              </div>
            </div>
          </div>

          <!-- Expiring Records Trend -->
          <div class="card trend-card">
            <div class="trend-header">
              <div>
                <h3 class="card-title">Expiring Records Trend</h3>
                <p class="trend-subtitle">Volume of records reaching retention limit</p>
              </div>
            </div>
            <div class="trend-bars-area">
              @for (bar of trendBars; track bar.month) {
                <div class="trend-bar-col" [class.has-tooltip]="bar.tooltip">
                  <div class="trend-bar" [style.height.%]="bar.height" [style.background]="bar.bg">
                    @if (bar.tooltip) {
                      <div class="bar-tooltip" [style.background]="bar.tooltipBg">{{ bar.tooltip }}</div>
                    }
                  </div>
                </div>
              }
            </div>
            <div class="trend-labels">
              @for (bar of trendBars; track bar.month) {
                <span>{{ bar.month }}</span>
              }
            </div>
          </div>

          <!-- Priority Actions -->
          <div class="card">
            <h3 class="card-title mb-6">Priority Actions</h3>
            <div class="actions-grid">
              @for (action of priorityActions; track action.label; let i = $index) {
                <div class="action-card" [class.full-width]="i === priorityActions.length - 1 && priorityActions.length % 2 !== 0" (click)="action.navigate()">
                  <input type="checkbox" class="action-check" />
                  <div class="action-body">
                    <p class="action-title">{{ action.label }}</p>
                    <p class="action-desc">{{ action.description }}</p>
                  </div>
                  <button class="action-chevron" (click)="action.navigate()"><span class="material-symbols-outlined">chevron_right</span></button>
                </div>
              }
            </div>
            <div class="action-buttons">
              <button class="btn-primary" (click)="router.navigate(['/retention-review'], {queryParams: {riskLevel: 'High'}})">View High-Risk Records</button>
              <button class="btn-outline" (click)="router.navigate(['/exceptions'])">Open Exceptions</button>
              <button class="btn-outline" (click)="router.navigate(['/retention-review'], {queryParams: {status: 'Delete Eligible'}})">Review Cleanup Candidates</button>
            </div>
          </div>
        </div>

        <!-- Right Column (4 cols): AI Insights -->
        <aside class="right-col">
          <div class="ai-panel">
            <div class="ai-panel-header">
              <div class="ai-icon-circle">
                <span class="material-symbols-outlined filled">smart_toy</span>
              </div>
              <div>
                <h3 class="ai-title">AI Insights</h3>
                <p class="ai-subtitle">Real-time Analysis</p>
              </div>
            </div>
            <div class="ai-panel-body">
              @if (insightsLoading) {
                <div class="ai-loading">
                  <span class="material-symbols-outlined spin">progress_activity</span>
                  <span>Generating insights...</span>
                </div>
              }
              @for (insight of aiInsights; track insight.title) {
                <div class="ai-card" [class]="'ai-card ai-border-' + getSeverityBorder(insight.severity)">
                  <div class="ai-card-inner">
                    <span class="material-symbols-outlined ai-card-icon" [class]="'text-' + getSeverityBorder(insight.severity)">{{ getInsightIcon(insight.type) }}</span>
                    <div>
                      <p class="ai-card-title">{{ insight.title }}</p>
                      <p class="ai-card-text">{{ insight.text }}</p>
                      @if (insight.actionLabel) {
                        <button class="ai-card-action" (click)="navigateInsight(insight)">
                          {{ insight.actionLabel }} <span class="material-symbols-outlined">chevron_right</span>
                        </button>
                      }
                    </div>
                  </div>
                </div>
              }
              <div class="ai-neural-card">
                <div class="neural-overlay"></div>
                <div class="neural-content">
                  <p class="neural-label">AI Compliance Engine</p>
                  <p class="neural-text">Monitoring {{ formatNumber(stats.totalRecords) }} records</p>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <!-- Recent Flagged Records -->
      <div class="flagged-section">
        <div class="flagged-header">
          <h3 class="card-title">Recent Flagged Records</h3>
          <button class="btn-text" (click)="router.navigate(['/retention-review'])">View All Records</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Record Name</th>
                <th>Type</th>
                <th>Risk</th>
                <th>Issue</th>
                <th>Recommended Action</th>
              </tr>
            </thead>
            <tbody>
              @for (record of flaggedRecords; track record.name) {
                <tr class="clickable-row" (click)="router.navigate(['/record', record.id])">
                  <td class="td-name">{{ record.name }}</td>
                  <td>{{ record.recordType || record.type }}</td>
                  <td><span class="risk-pill" [class]="'risk-' + (record.riskLevel || record.risk || '').toLowerCase()">{{ record.riskLevel || record.risk }}</span></td>
                  <td>{{ record.issue || record.status }}</td>
                  <td class="td-action" (click)="onFlaggedAction(record, $event)">{{ record.recommendedAction || record.recommendations?.[0]?.suggestedAction || 'Review' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }

    .dashboard { max-width: 1440px; margin: 0 auto; padding: 32px; font-family: 'Inter', sans-serif; }

    /* Header */
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 32px; }
    .breadcrumb { display: flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 500; color: #79849a; margin-bottom: 4px; }
    .bc-sep { font-size: 12px; }
    .bc-current { color: #191c1e; }
    .page-title { font-size: 36px; font-weight: 800; font-family: 'Manrope', sans-serif; letter-spacing: -0.5px; color: #191c1e; margin: 0 0 8px; }
    .page-subtitle { color: #64748b; font-size: 14px; margin: 0; max-width: 560px; }
    .header-actions { display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-end; }
    .btn-secondary {
      display: flex; align-items: center; gap: 8px; padding: 8px 16px;
      background: #fff; color: #191c1e; border: 1px solid rgba(198,198,205,0.2);
      border-radius: 8px; font-size: 12px; font-weight: 600; font-family: 'Inter', sans-serif;
      cursor: pointer; transition: background 0.15s;
      .material-symbols-outlined { font-size: 18px; }
      &:hover { background: #f2f4f6; }
    }
    .btn-primary {
      display: flex; align-items: center; gap: 8px; padding: 8px 20px;
      background: #000; color: #fff; border: none; border-radius: 8px;
      font-size: 12px; font-weight: 700; font-family: 'Inter', sans-serif;
      cursor: pointer; transition: opacity 0.15s; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);
      .material-symbols-outlined { font-size: 18px; }
      &:hover { opacity: 0.9; }
    }
    .btn-outline {
      padding: 8px 16px; background: transparent; color: #191c1e;
      border: 1px solid #c6c6cd; border-radius: 8px; font-size: 12px; font-weight: 700;
      font-family: 'Inter', sans-serif; cursor: pointer; transition: background 0.15s;
      &:hover { background: #f2f4f6; }
    }
    .btn-text {
      background: none; border: none; color: #000; font-size: 12px; font-weight: 700;
      font-family: 'Inter', sans-serif; cursor: pointer;
      &:hover { text-decoration: underline; }
    }
    .filled { font-variation-settings: 'FILL' 1; }

    /* Date Filter Dropdown */
    .date-filter-wrap { position: relative; }
    .date-dropdown {
      position: absolute; top: calc(100% + 4px); left: 0; z-index: 100;
      background: #fff; border: 1px solid rgba(198,198,205,0.3); border-radius: 10px;
      box-shadow: 0 8px 24px rgba(0,0,0,0.1); padding: 4px; min-width: 180px;
    }
    .date-opt {
      display: block; width: 100%; text-align: left; padding: 8px 12px;
      background: none; border: none; border-radius: 6px; font-size: 13px;
      font-family: 'Inter', sans-serif; color: #191c1e; cursor: pointer;
      font-weight: 500; transition: background 0.1s;
      &:hover { background: #f2f4f6; }
      &.active { background: #000; color: #fff; font-weight: 600; }
    }

    /* KPI Grid */
    .kpi-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 16px; margin-bottom: 32px; }
    .kpi-card {
      background: #fff; padding: 20px; border-radius: 12px; border-left: 4px solid transparent;
      box-shadow: 0 1px 3px rgba(0,0,0,0.06);
    }
    .kpi-border-black { border-left-color: #000; }
    .kpi-border-brown { border-left-color: #98805d; }
    .kpi-border-error { border-left-color: #ba1a1a; }
    .kpi-border-secondary { border-left-color: #505f76; }
    .kpi-border-teal { border-left-color: #54647a; }
    .kpi-border-outline { border-left-color: #76777d; }
    .kpi-label { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px; color: #79849a; margin: 0 0 8px; }
    .kpi-value { font-size: 30px; font-weight: 800; font-family: 'Manrope', sans-serif; color: #191c1e; margin: 0; }
    .kpi-badge {
      display: inline-flex; align-items: center; gap: 4px; margin-top: 8px;
      font-size: 10px; padding: 2px 8px; border-radius: 9999px; width: fit-content;
      .material-symbols-outlined { font-size: 12px; }
    }
    .kpi-badge-green { color: #16a34a; background: #f0fdf4; }
    .kpi-badge-blue { color: #2563eb; background: #eff6ff; }
    .kpi-badge-red { color: #ba1a1a; background: rgba(255,218,214,0.3); }
    .kpi-badge-slate { color: #54647a; background: rgba(208,225,251,0.3); }

    /* Main Grid */
    .main-grid { display: grid; grid-template-columns: 2fr 1fr; gap: 24px; }
    .left-col { display: flex; flex-direction: column; gap: 24px; }
    .right-col { display: flex; flex-direction: column; gap: 24px; }

    /* Charts Row - side by side */
    .charts-row { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }

    /* Cards */
    .card {
      background: #fff; padding: 24px; border-radius: 12px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.06); border: 1px solid rgba(198,198,205,0.1);
    }
    .card-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; }
    .card-title { font-size: 18px; font-weight: 700; font-family: 'Manrope', sans-serif; color: #191c1e; margin: 0; }
    .mb-6 { margin-bottom: 24px; }
    .icon-muted { color: #94a3b8; }

    /* Risk Distribution */
    .risk-chart-layout { display: flex; align-items: center; gap: 24px; padding: 8px 0; }
    .donut-wrap { position: relative; width: 144px; height: 144px; flex-shrink: 0; }
    .donut-wrap canvas { width: 100% !important; height: 100% !important; }
    .donut-center {
      position: absolute; inset: 0; display: flex; flex-direction: column;
      align-items: center; justify-content: center; pointer-events: none;
    }
    .donut-value { font-size: 22px; font-weight: 800; font-family: 'Manrope', sans-serif; color: #191c1e; }
    .donut-label { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: -0.3px; color: #94a3b8; }
    .risk-legend { flex: 1; display: flex; flex-direction: column; gap: 8px; }
    .legend-item { display: flex; align-items: center; gap: 8px; font-size: 12px; }
    .legend-dot { width: 10px; height: 10px; border-radius: 2px; flex-shrink: 0; }
    .legend-text { flex: 1; color: #191c1e; }
    .legend-val { font-weight: 700; color: #191c1e; }
    .legend-critical { color: #ba1a1a; font-weight: 600; .legend-val { color: #ba1a1a; } .legend-text { color: #ba1a1a; } }
    .bg-primary-black { background: #000; }
    .bg-secondary { background: #505f76; }
    .bg-brown { background: #98805d; }
    .bg-error { background: #ba1a1a; }

    /* Category Breakdown */
    .category-bars { display: flex; flex-direction: column; gap: 12px; }
    .cat-row { display: flex; flex-direction: column; gap: 4px; }
    .cat-meta { display: flex; justify-content: space-between; }
    .cat-label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.3px; color: #64748b; }
    .cat-pct { font-size: 10px; font-weight: 700; color: #64748b; }
    .cat-track { width: 100%; height: 6px; background: #f2f4f6; border-radius: 9999px; overflow: hidden; }
    .cat-fill { height: 100%; border-radius: 9999px; transition: width 0.6s ease; }

    /* Expiring Records Trend */
    .trend-card { padding-bottom: 20px; }
    .trend-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 32px; }
    .trend-subtitle { font-size: 12px; color: #79849a; margin: 4px 0 0; }
    .trend-bars-area {
      display: flex; align-items: flex-end; justify-content: space-between;
      gap: 16px; height: 160px; padding: 0 8px; position: relative;
    }
    .trend-bar-col { flex: 1; display: flex; align-items: flex-end; justify-content: center; height: 100%; position: relative; }
    .trend-bar { width: 100%; border-radius: 4px 4px 0 0; transition: height 0.4s ease; position: relative; }
    .bar-tooltip {
      position: absolute; top: -24px; left: 50%; transform: translateX(-50%);
      color: #fff; font-size: 9px; font-weight: 600; padding: 2px 6px; border-radius: 4px;
    }
    .trend-labels {
      display: flex; justify-content: space-between; padding: 0 8px; margin-top: 16px;
      span { flex: 1; text-align: center; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #94a3b8; }
    }

    /* Priority Actions */
    .actions-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; }
    .action-card {
      display: flex; align-items: flex-start; gap: 12px; padding: 16px;
      background: rgba(242,244,246,0.5); border: 1px solid rgba(198,198,205,0.1);
      border-radius: 12px; cursor: pointer; transition: border-color 0.15s;
      &:hover { border-color: rgba(0,0,0,0.3); }
    }
    .action-card.full-width { grid-column: 1 / -1; }
    .action-check {
      margin-top: 4px; width: 16px; height: 16px; border-radius: 4px;
      border: 2px solid #c6c6cd; appearance: none; cursor: pointer;
      &:checked { background: #000; border-color: #000; }
    }
    .action-body { flex: 1; }
    .action-title { font-size: 14px; font-weight: 700; color: #191c1e; margin: 0; }
    .action-desc { font-size: 11px; color: #64748b; margin: 2px 0 0; }
    .action-chevron {
      background: none; border: none; color: #000; cursor: pointer; padding: 0;
      .material-symbols-outlined { font-size: 18px; }
    }
    .action-buttons { display: flex; flex-wrap: wrap; gap: 12px; }

    /* AI Insights Panel */
    .ai-panel {
      background: #111c2d; border-radius: 16px; overflow: hidden;
      box-shadow: 0 1px 3px rgba(0,0,0,0.06); border: 1px solid rgba(198,198,205,0.2);
    }
    .ai-panel-header {
      padding: 24px; display: flex; align-items: center; gap: 12px; background: #0f172a;
    }
    .ai-icon-circle {
      width: 40px; height: 40px; border-radius: 50%; display: flex;
      align-items: center; justify-content: center;
      background: rgba(255,255,255,0.1); backdrop-filter: blur(8px);
      .material-symbols-outlined { color: #fff; font-size: 22px; }
    }
    .ai-title { font-size: 18px; font-weight: 700; font-family: 'Manrope', sans-serif; color: #fff; margin: 0; line-height: 1; }
    .ai-subtitle { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; color: #94a3b8; margin: 4px 0 0; }
    .ai-panel-body { padding: 24px; display: flex; flex-direction: column; gap: 16px; background: #fff; }

    .ai-card {
      padding: 16px; background: #f2f4f6; border-radius: 12px; border-left: 4px solid transparent;
      transition: background 0.15s;
      &:hover { background: #eceef0; }
    }
    .ai-border-error { border-left-color: #ba1a1a; }
    .ai-border-secondary { border-left-color: #505f76; }
    .ai-border-brown { border-left-color: #98805d; }
    .ai-card-inner { display: flex; gap: 12px; }
    .ai-card-icon { font-size: 20px; flex-shrink: 0; }
    .text-error { color: #ba1a1a; }
    .text-secondary { color: #505f76; }
    .text-brown { color: #98805d; }
    .ai-card-title { font-size: 12px; font-weight: 700; color: #191c1e; margin: 0; line-height: 1.3; }
    .ai-card-text {
      font-size: 12px; color: #45464d; margin: 8px 0 0; line-height: 1.6;
      strong { color: #191c1e; font-weight: 700; }
    }
    .ai-card-action {
      display: inline-flex; align-items: center; gap: 4px; margin-top: 12px;
      font-size: 10px; font-weight: 700; color: #000; background: none; border: none;
      cursor: pointer; padding: 0; font-family: 'Inter', sans-serif;
      .material-symbols-outlined { font-size: 12px; }
      &:hover { opacity: 0.7; }
    }

    .ai-neural-card {
      position: relative; height: 112px; background: #0f172a; border-radius: 12px;
      overflow: hidden;
    }
    .neural-overlay {
      position: absolute; inset: 0;
      background: linear-gradient(to top, #000 0%, transparent 100%); opacity: 0.6;
    }
    .neural-content { position: absolute; bottom: 12px; left: 16px; }
    .neural-label { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 2px; color: rgba(255,255,255,0.7); margin: 0; }
    .neural-text { font-size: 12px; font-weight: 500; color: #fff; margin: 4px 0 0; }

    /* Flagged Records */
    .flagged-section {
      margin-top: 32px; background: #fff; border-radius: 12px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.06); border: 1px solid rgba(198,198,205,0.1);
      overflow: hidden;
    }
    .flagged-header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 16px 24px; border-bottom: 1px solid #f2f4f6; background: rgba(242,244,246,0.3);
    }
    .table-wrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; }
    thead tr { background: #e6e8ea; }
    th {
      padding: 12px 24px; text-align: left; font-size: 10px; font-weight: 700;
      text-transform: uppercase; letter-spacing: 1px; color: #191c1e;
    }
    td { padding: 16px 24px; font-size: 14px; color: #191c1e; border-bottom: 1px solid #f2f4f6; }
    tbody tr { transition: background 0.12s; &:hover { background: #f2f4f6; } }
    .clickable-row { cursor: pointer; }
    .td-name { font-weight: 500; }
    .td-action { color: #000; font-weight: 600; cursor: pointer; &:hover { text-decoration: underline; } }
    .risk-pill {
      display: inline-block; padding: 2px 8px; border-radius: 9999px;
      font-size: 10px; font-weight: 700; text-transform: uppercase;
    }
    .risk-high { background: rgba(255,218,214,1); color: #93000a; }
    .risk-medium { background: rgba(208,225,251,1); color: #54647a; }
    .risk-critical { background: #fcdeb5; color: #271901; }
    .risk-low { background: #d8e3fb; color: #111c2d; }

    .ai-loading {
      display: flex; align-items: center; gap: 8px; padding: 16px;
      font-size: 12px; color: #64748b;
    }
    .spin { animation: rotate 1s linear infinite; font-size: 18px; }
    @keyframes rotate { 100% { transform: rotate(360deg); } }

    /* Loading Bar */
    .loading-bar {
      position: fixed; top: 0; left: 0; right: 0; height: 3px; z-index: 9999;
      background: #e6e8ea; overflow: hidden;
    }
    .loading-bar-fill {
      width: 40%; height: 100%; background: #000; border-radius: 0 2px 2px 0;
      animation: loadSlide 1.2s ease-in-out infinite;
    }
    @keyframes loadSlide {
      0% { transform: translateX(-100%); }
      100% { transform: translateX(350%); }
    }

    /* Toast Notification */
    .toast {
      position: fixed; top: 24px; right: 24px; z-index: 9999;
      display: flex; align-items: center; gap: 12px;
      padding: 14px 20px; border-radius: 12px;
      font-size: 13px; font-weight: 600; font-family: 'Inter', sans-serif;
      box-shadow: 0 8px 24px rgba(0,0,0,0.15);
      animation: toastIn 0.3s ease-out;
    }
    .toast .material-symbols-outlined { font-size: 20px; }
    .toast-close {
      background: none; border: none; cursor: pointer; padding: 0; margin-left: 8px;
      .material-symbols-outlined { font-size: 16px; opacity: 0.6; }
      &:hover .material-symbols-outlined { opacity: 1; }
    }
    .toast-success { background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0; }
    .toast-success .material-symbols-outlined { color: #16a34a; }
    .toast-info { background: #eff6ff; color: #1e40af; border: 1px solid #bfdbfe; }
    .toast-info .material-symbols-outlined { color: #2563eb; }
    .toast-error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
    .toast-error .material-symbols-outlined { color: #dc2626; }
    @keyframes toastIn {
      from { opacity: 0; transform: translateY(-12px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `],
})
export class DashboardComponent implements OnInit, AfterViewInit {
  @ViewChild('riskChart', { static: true }) riskChartRef!: ElementRef<HTMLCanvasElement>;
  private riskChartInstance?: Chart;

  stats: any = {
    totalRecords: 0,
    complianceScore: 0,
    highRiskCount: 0,
    legalHoldCount: 0,
    archiveCandidates: 0,
    deleteCandidates: 0,
  };

  riskDistribution: Array<{ level: string; count: number; bg: string }> = [
    { level: 'Low', count: 0, bg: 'primary-black' },
    { level: 'Medium', count: 0, bg: 'secondary' },
    { level: 'High', count: 0, bg: 'brown' },
    { level: 'Critical', count: 0, bg: 'error' },
  ];

  private readonly deptColors = ['#000000', '#505f76', '#98805d', '#54647a', '#94a3b8', '#c6c6cd', '#76777d', '#45464d'];

  categories: Array<{ label: string; pct: number; color: string }> = [];

  trendBars: Array<{ month: string; height: number; bg: string; tooltip: string | null; tooltipBg: string }> = [];

  priorityActions: Array<{ label: string; description: string; navigate: () => void }> = [];

  flaggedRecords: any[] = [];

  aiInsights: any[] = [];
  insightsLoading = false;

  isLoading = false;
  isScanning = false;
  notification: { message: string; type: 'success' | 'info' | 'error'; icon: string } | null = null;

  showDateFilter = false;
  selectedDateRange = 'Last 30 Days';
  dateOptions = ['Last 7 Days', 'Last 30 Days', 'Last 90 Days', 'This Quarter', 'This Year', 'All Time'];

  selectDateRange(opt: string): void {
    this.selectedDateRange = opt;
    this.showDateFilter = false;
    this.refreshData();
  }

  constructor(private api: ApiService, public router: Router) {}

  ngOnInit(): void {
    this.isLoading = true;
    this.api.getDashboard({ dateRange: this.selectedDateRange }).subscribe({
      next: (data) => {
        this.processDashboardData(data);
        this.isLoading = false;
      },
      error: () => { this.isLoading = false; },
    });
    this.loadInsights();
  }

  private processDashboardData(data: any): void {
    if (data.stats) {
      this.stats = { ...this.stats, ...data.stats };
    }

    if (data.riskDistribution?.length) {
      const bgMap: Record<string, string> = { Low: 'primary-black', Medium: 'secondary', High: 'brown', Critical: 'error' };
      this.riskDistribution = data.riskDistribution.map((r: any) => ({
        level: r.level,
        count: r.count,
        bg: bgMap[r.level] || 'secondary',
      }));
    }
    this.riskChartInstance?.destroy();
    this.initChart();

    if (data.departmentBreakdown?.length) {
      const total = data.departmentBreakdown.reduce((sum: number, d: any) => sum + d._count.id, 0);
      this.categories = data.departmentBreakdown
        .sort((a: any, b: any) => b._count.id - a._count.id)
        .slice(0, 8)
        .map((d: any, i: number) => ({
          label: d.department,
          pct: total > 0 ? Math.round((d._count.id / total) * 100) : 0,
          color: this.deptColors[i % this.deptColors.length],
        }));
    }

    if (data.monthlyTrend?.length) {
      const maxCount = Math.max(...data.monthlyTrend.map((m: any) => m.count), 1);
      this.trendBars = data.monthlyTrend.map((m: any, i: number) => {
        const isLast = i === data.monthlyTrend.length - 1;
        const isFirst = i === 0;
        const heightPct = Math.max((m.count / maxCount) * 90, 4);
        const opacity = 0.06 + (i / (data.monthlyTrend.length - 1 || 1)) * 0.94;
        return {
          month: m.month,
          height: heightPct,
          bg: isLast ? '#000000' : `rgba(0,0,0,${opacity.toFixed(2)})`,
          tooltip: (isFirst || isLast) && m.count > 0 ? String(m.count) : null,
          tooltipBg: isLast ? '#000000' : '#334155',
        };
      });
    }

    const ac = data.actionCounts || { highRisk: 0, policyMismatches: 0, archiveCandidates: 0, holdConflicts: 0, missingMetadata: 0 };
    this.priorityActions = [
      { label: 'Review high-risk records', description: `${ac.highRisk.toLocaleString()} items flagged for classification errors`, navigate: () => this.router.navigate(['/retention-review'], { queryParams: { riskLevel: 'High' } }) },
      { label: 'Resolve policy mismatches', description: `${ac.policyMismatches.toLocaleString()} records with conflicting retention rules`, navigate: () => this.router.navigate(['/exceptions']) },
      { label: 'Archive eligible stale content', description: `${ac.archiveCandidates.toLocaleString()} records past active use period`, navigate: () => this.router.navigate(['/retention-review'], { queryParams: { status: 'Archive Eligible' } }) },
      { label: 'Investigate legal hold conflicts', description: `${ac.holdConflicts.toLocaleString()} records in deletion/hold overlap`, navigate: () => this.router.navigate(['/exceptions']) },
      { label: 'Validate missing metadata', description: `${ac.missingMetadata.toLocaleString()} records need metadata enrichment`, navigate: () => this.router.navigate(['/retention-review'], { queryParams: { status: 'Missing Metadata' } }) },
    ];

    if (data.recentFlagged?.length) {
      this.flaggedRecords = data.recentFlagged;
    }
  }

  loadInsights(): void {
    this.insightsLoading = true;
    this.api.getInsights().subscribe({
      next: (data) => {
        this.aiInsights = data.insights || [];
        this.insightsLoading = false;
      },
      error: () => { this.insightsLoading = false; },
    });
  }

  getSeverityBorder(severity: string): string {
    switch (severity) {
      case 'critical': return 'error';
      case 'warning': return 'brown';
      default: return 'secondary';
    }
  }

  getInsightIcon(type: string): string {
    switch (type) {
      case 'risk': return 'report_problem';
      case 'alert': return 'gavel';
      case 'action': return 'auto_delete';
      default: return 'lightbulb';
    }
  }

  navigateInsight(insight: any): void {
    if (insight.actionParams && insight.actionRoute) {
      this.router.navigate([insight.actionRoute], { queryParams: insight.actionParams });
      return;
    }

    const label = (insight.actionLabel || '').toLowerCase();
    const text = (insight.text || '').toLowerCase();
    const type = (insight.type || '').toLowerCase();

    const departments = ['HR', 'Finance', 'Legal', 'Customer Service', 'IT', 'Procurement', 'Marketing', 'Operations'];
    let detectedDept: string | undefined;
    for (const dept of departments) {
      if (text.includes(dept.toLowerCase()) || label.includes(dept.toLowerCase())) {
        detectedDept = dept;
        break;
      }
    }

    if (label.includes('metadata') || text.includes('metadata')) {
      this.router.navigate(['/retention-review'], { queryParams: { status: 'Missing Metadata' } });
    } else if (label.includes('archive') || text.includes('archive')) {
      this.router.navigate(['/retention-review'], { queryParams: { status: 'Archive Eligible' } });
    } else if (label.includes('expir') || text.includes('expir')) {
      this.router.navigate(['/retention-review'], { queryParams: { status: 'Expiring Soon' } });
    } else if (label.includes('conflict') || label.includes('hold') || text.includes('hold conflict')) {
      this.router.navigate(['/exceptions']);
    } else if (type === 'risk' || label.includes('risk') || label.includes('review')) {
      const params: Record<string, string> = { riskLevel: 'High' };
      if (detectedDept) params['department'] = detectedDept;
      this.router.navigate(['/retention-review'], { queryParams: params });
    } else {
      this.router.navigate(['/retention-review']);
    }
  }

  ngAfterViewInit(): void { this.initChart(); }

  formatNumber(n: number): string { return n.toLocaleString(); }

  runScan(): void {
    this.isScanning = true;
    this.notification = null;
    this.api.runScan().subscribe({
      next: (result) => {
        this.isScanning = false;
        const highRisk = result.results?.filter((r: any) => r.riskLevel === 'High' || r.riskLevel === 'Critical').length || 0;
        this.showNotification(`AI Scan complete — ${result.scanned || result.analyzed || 0} records analyzed, ${highRisk} high-risk items found.`, 'success', 'check_circle');
        this.refreshData();
      },
      error: () => {
        this.isScanning = false;
        this.showNotification('AI Scan failed. Please try again.', 'error', 'error');
      },
    });
  }

  refreshData(): void {
    this.isLoading = true;
    this.riskChartInstance?.destroy();
    this.api.getDashboard({ dateRange: this.selectedDateRange }).subscribe({
      next: (data) => {
        this.processDashboardData(data);
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
        this.showNotification('Failed to refresh dashboard data.', 'error', 'error');
      },
    });
    this.loadInsights();
  }

  onFlaggedAction(record: any, event: Event): void {
    event.stopPropagation();
    const action = record.recommendedAction || record.recommendations?.[0]?.suggestedAction || 'Review';
    if (action === 'Archive') {
      this.router.navigate(['/retention-review'], { queryParams: { search: record.name, sort: 'expiryDate' } });
    } else if (action === 'Delete') {
      this.router.navigate(['/retention-review'], { queryParams: { status: 'Delete Eligible', search: record.name } });
    } else {
      this.router.navigate(['/record', record.id]);
    }
  }

  exportReport(): void {
    const rows: string[][] = [['Metric', 'Value']];
    rows.push(['Total Records', String(this.stats.totalRecords)]);
    rows.push(['Compliance Score', this.stats.complianceScore + '%']);
    rows.push(['High-Risk Records', String(this.stats.highRiskCount)]);
    rows.push(['Legal Hold Records', String(this.stats.legalHoldCount)]);
    rows.push(['Archive Candidates', String(this.stats.archiveCandidates)]);
    rows.push(['Delete Candidates', String(this.stats.deleteCandidates)]);
    rows.push([]);
    rows.push(['Risk Level', 'Count']);
    for (const r of this.riskDistribution) rows.push([r.level, String(r.count)]);
    rows.push([]);
    rows.push(['Department', 'Share %']);
    for (const c of this.categories) rows.push([c.label, c.pct + '%']);
    rows.push([]);
    rows.push(['Flagged Record', 'Type', 'Risk', 'Issue']);
    for (const r of this.flaggedRecords) {
      rows.push([r.name, r.recordType || r.type || '', r.riskLevel || r.risk || '', r.issue || r.status || '']);
    }

    const csv = rows.map((row) => row.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `retentioniq_compliance_report_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    this.showNotification('Report exported successfully.', 'success', 'download_done');
  }

  private showNotification(message: string, type: 'success' | 'info' | 'error', icon: string): void {
    this.notification = { message, type, icon };
    setTimeout(() => { this.notification = null; }, 5000);
  }

  formatCompact(n: number): string {
    if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    return String(n);
  }

  private readonly chartColors: Record<string, string> = {
    Low: '#000000', Medium: '#505f76', High: '#98805d', Critical: '#ba1a1a',
  };

  private initChart(): void {
    const labels = this.riskDistribution.map((r) => r.level);
    const values = this.riskDistribution.map((r) => r.count);
    const colors = this.riskDistribution.map((r) => this.chartColors[r.level] || '#505f76');

    this.riskChartInstance = new Chart(this.riskChartRef.nativeElement, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data: values,
          backgroundColor: colors,
          borderWidth: 0,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '68%',
        plugins: { legend: { display: false }, tooltip: { enabled: true } },
      },
    });
  }
}
