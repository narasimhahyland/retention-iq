import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Chart, registerables } from 'chart.js';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';
import { AiInsightCardComponent } from '../../shared/components/ai-insight-card/ai-insight-card.component';
import { RiskBadgeComponent } from '../../shared/components/risk-badge/risk-badge.component';
import { ApiService } from '../../core/services/api.service';
import { DashboardData, AiInsight, RecordItem } from '../../core/models/interfaces';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, KpiCardComponent, AiInsightCardComponent, RiskBadgeComponent],
  template: `
    <div class="dashboard">
      <div class="page-header">
        <div>
          <h1>Compliance Overview</h1>
          <p class="page-subtitle">Monitor records retention, legal hold conflicts, and compliance risks across enterprise content.</p>
        </div>
        <div class="header-actions">
          <button class="btn-secondary" (click)="refreshData()">
            <span class="material-symbols-outlined">refresh</span> Refresh
          </button>
          <button class="btn-primary" (click)="runScan()">
            <span class="material-symbols-outlined">radar</span> Run AI Scan
          </button>
        </div>
      </div>

      <!-- KPI Cards -->
      <div class="kpi-grid">
        <app-kpi-card title="Total Records Analyzed" [value]="formatNumber(stats.totalRecords)" subtext="+8.2% from last scan" icon="inventory_2" accent="blue" />
        <app-kpi-card title="Compliance Health Score" [value]="stats.complianceScore + '%'" subtext="Stable this week" icon="health_and_safety" accent="green" />
        <app-kpi-card title="High-Risk Records" [value]="formatNumber(stats.highRiskCount)" subtext="Needs immediate review" icon="error" accent="red" />
        <app-kpi-card title="Legal Hold Records" [value]="formatNumber(stats.legalHoldCount)" subtext="12 added this month" icon="gavel" accent="purple" />
        <app-kpi-card title="Archive Candidates" [value]="formatNumber(stats.archiveCandidates)" subtext="Safe to archive" icon="archive" accent="teal" />
        <app-kpi-card title="Delete Candidates" [value]="formatNumber(stats.deleteCandidates)" subtext="Eligible for cleanup" icon="delete_sweep" accent="amber" />
      </div>

      <!-- Charts Row -->
      <div class="charts-row">
        <div class="chart-card">
          <h3>Risk Distribution</h3>
          <div class="chart-container">
            <canvas #riskChart></canvas>
          </div>
        </div>
        <div class="chart-card">
          <h3>Retention Category Breakdown</h3>
          <div class="chart-container">
            <canvas #categoryChart></canvas>
          </div>
        </div>
        <div class="chart-card">
          <h3>Expiring Records Trend</h3>
          <div class="chart-container">
            <canvas #trendChart></canvas>
          </div>
        </div>
      </div>

      <!-- AI Insights + Priority Actions -->
      <div class="insights-row">
        <div class="insights-panel">
          <h3><span class="material-symbols-outlined">smart_toy</span> AI Insights</h3>
          <div class="insights-list">
            @for (insight of insights; track insight.title) {
              <app-ai-insight-card [type]="insight.type" [title]="insight.title" [text]="insight.text" />
            }
          </div>
        </div>
        <div class="actions-panel">
          <h3>Priority Actions</h3>
          <div class="action-list">
            @for (action of priorityActions; track action.label) {
              <div class="action-item" (click)="action.action()">
                <span class="material-symbols-outlined" [style.color]="action.color">{{ action.icon }}</span>
                <span class="action-text">{{ action.label }}</span>
                <span class="material-symbols-outlined action-arrow">chevron_right</span>
              </div>
            }
          </div>
          <div class="action-buttons">
            <button class="btn-outline" (click)="router.navigate(['/retention-review'], {queryParams: {riskLevel: 'High'}})">View High-Risk Records</button>
            <button class="btn-outline" (click)="router.navigate(['/exceptions'])">Open Exceptions</button>
          </div>
        </div>
      </div>

      <!-- Recent Flagged Records -->
      <div class="flagged-section">
        <div class="flagged-header">
          <h3>Recently Flagged Records</h3>
          <button class="btn-text" (click)="router.navigate(['/retention-review'])">View All Records <span class="material-symbols-outlined">arrow_forward</span></button>
        </div>
        <div class="flagged-table">
          <table>
            <thead>
              <tr>
                <th>Record Name</th>
                <th>Type</th>
                <th>Risk</th>
                <th>Issue</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              @for (record of recentFlagged; track record.id) {
                <tr (click)="router.navigate(['/retention-review'])">
                  <td class="record-name">{{ record.name }}</td>
                  <td>{{ record.recordType }}</td>
                  <td><app-risk-badge [level]="record.riskLevel" /></td>
                  <td class="issue-text">{{ getIssue(record) }}</td>
                  <td class="action-text-cell">{{ record.recommendations?.[0]?.suggestedAction || 'Review' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .dashboard { max-width: 1400px; }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 28px;
      h1 { font-size: 28px; font-weight: 800; letter-spacing: -0.5px; }
    }
    .page-subtitle { color: var(--on-surface-variant); font-size: 14px; margin-top: 4px; }

    .header-actions { display: flex; gap: 10px; }

    .btn-primary {
      display: flex; align-items: center; gap: 6px;
      padding: 9px 18px; background: linear-gradient(135deg, var(--primary), var(--primary-container));
      color: white; border: none; border-radius: 8px; font-size: 13px; font-weight: 600;
      font-family: var(--font-body); cursor: pointer; transition: opacity 0.15s;
      .material-symbols-outlined { font-size: 18px; }
      &:hover { opacity: 0.9; }
    }
    .btn-secondary {
      display: flex; align-items: center; gap: 6px;
      padding: 9px 18px; background: var(--surface-lowest); color: var(--on-surface-variant);
      border: 1px solid var(--outline-variant); border-radius: 8px; font-size: 13px; font-weight: 500;
      font-family: var(--font-body); cursor: pointer;
      .material-symbols-outlined { font-size: 18px; }
      &:hover { background: var(--surface-low); }
    }
    .btn-outline {
      padding: 8px 16px; background: transparent; color: var(--on-surface-variant);
      border: 1px solid var(--outline-variant); border-radius: 8px; font-size: 12.5px;
      font-weight: 500; font-family: var(--font-body); cursor: pointer;
      &:hover { background: var(--surface-low); }
    }
    .btn-text {
      display: flex; align-items: center; gap: 4px;
      background: transparent; border: none; color: var(--secondary); font-size: 13px;
      font-weight: 600; font-family: var(--font-body); cursor: pointer;
      .material-symbols-outlined { font-size: 16px; }
      &:hover { text-decoration: underline; }
    }

    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 16px;
      margin-bottom: 24px;
    }

    .charts-row {
      display: grid;
      grid-template-columns: 1fr 1.2fr 1fr;
      gap: 16px;
      margin-bottom: 24px;
    }
    .chart-card {
      background: var(--surface-lowest);
      border-radius: 12px;
      padding: 20px;
      box-shadow: var(--shadow-ambient);
      h3 { font-size: 14px; font-weight: 600; margin-bottom: 16px; }
    }
    .chart-container { height: 220px; position: relative; }

    .insights-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-bottom: 24px;
    }
    .insights-panel, .actions-panel {
      background: var(--surface-lowest);
      border-radius: 12px;
      padding: 20px;
      box-shadow: var(--shadow-ambient);
      h3 {
        font-size: 14px; font-weight: 600; margin-bottom: 16px;
        display: flex; align-items: center; gap: 8px;
        .material-symbols-outlined { font-size: 18px; color: var(--surface-tint); }
      }
    }
    .insights-list { display: flex; flex-direction: column; gap: 10px; }

    .action-list { display: flex; flex-direction: column; gap: 2px; margin-bottom: 16px; }
    .action-item {
      display: flex; align-items: center; gap: 12px; padding: 10px 12px;
      border-radius: 8px; cursor: pointer; transition: background 0.15s;
      .material-symbols-outlined { font-size: 18px; }
      .action-text { flex: 1; font-size: 13px; color: var(--on-surface); font-weight: 500; }
      .action-arrow { font-size: 16px; color: var(--outline-variant); }
      &:hover { background: var(--surface-low); }
    }
    .action-buttons { display: flex; gap: 10px; }

    .flagged-section {
      background: var(--surface-lowest);
      border-radius: 12px;
      padding: 20px;
      box-shadow: var(--shadow-ambient);
    }
    .flagged-header {
      display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;
      h3 { font-size: 14px; font-weight: 600; }
    }
    .flagged-table { overflow-x: auto; }
    table {
      width: 100%; border-collapse: collapse;
      th {
        text-align: left; padding: 10px 14px; font-size: 11px; font-weight: 600;
        color: var(--on-surface-variant); text-transform: uppercase; letter-spacing: 0.5px;
        background: var(--surface-high);
      }
      td {
        padding: 12px 14px; font-size: 13px; color: var(--on-surface); border: none;
      }
      tbody tr {
        cursor: pointer; transition: background 0.12s;
        &:hover { background: var(--surface-low); }
      }
    }
    .record-name { font-weight: 500; }
    .issue-text { color: var(--on-surface-variant); font-size: 12.5px; }
    .action-text-cell { font-weight: 500; color: var(--secondary); }
  `],
})
export class DashboardComponent implements OnInit {
  @ViewChild('riskChart', { static: true }) riskChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('categoryChart', { static: true }) categoryChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('trendChart', { static: true }) trendChartRef!: ElementRef<HTMLCanvasElement>;

  stats = {
    totalRecords: 12480, complianceScore: 86, highRiskCount: 142,
    legalHoldCount: 318, archiveCandidates: 1024, deleteCandidates: 287,
    lowRiskCount: 8942, mediumRiskCount: 3114, criticalRiskCount: 22,
    policyMismatchCount: 234, missingMetadataCount: 156,
  };

  insights: AiInsight[] = [];
  recentFlagged: RecordItem[] = [];

  priorityActions = [
    { icon: 'error', label: 'Review high-risk records', color: '#ba1a1a', action: () => this.router.navigate(['/retention-review'], { queryParams: { riskLevel: 'High' } }) },
    { icon: 'sync_problem', label: 'Resolve policy mismatches', color: '#d97706', action: () => this.router.navigate(['/exceptions']) },
    { icon: 'archive', label: 'Archive eligible stale content', color: '#0d9488', action: () => this.router.navigate(['/retention-review'], { queryParams: { status: 'Active' } }) },
    { icon: 'gavel', label: 'Investigate legal hold conflicts', color: '#7c3aed', action: () => this.router.navigate(['/exceptions']) },
    { icon: 'edit_note', label: 'Validate missing metadata', color: '#505f76', action: () => this.router.navigate(['/retention-review']) },
  ];

  constructor(private api: ApiService, public router: Router) {}

  ngOnInit(): void {
    this.api.getDashboard().subscribe((data) => {
      if (data.stats) this.stats = data.stats as any;
      this.recentFlagged = data.recentFlagged || [];
      this.initCharts();
    });

    this.api.getInsights().subscribe((data) => {
      this.insights = data.insights;
    });
  }

  formatNumber(n: number): string {
    return n.toLocaleString();
  }

  getIssue(record: RecordItem): string {
    const rec = record.recommendations?.[0];
    if (rec?.policyMismatches?.length) return 'Policy mismatch';
    if (!record.metadata) return 'Missing metadata';
    if (record.legalHold) return 'Legal hold active';
    if (record.status === 'Expiring Soon') return 'Expiring soon';
    return 'Needs review';
  }

  runScan(): void {
    this.api.runScan().subscribe(() => this.refreshData());
  }

  refreshData(): void {
    this.ngOnInit();
  }

  private initCharts(): void {
    new Chart(this.riskChartRef.nativeElement, {
      type: 'doughnut',
      data: {
        labels: ['Low Risk', 'Medium Risk', 'High Risk', 'Critical'],
        datasets: [{
          data: [this.stats.lowRiskCount, this.stats.mediumRiskCount, this.stats.highRiskCount, this.stats.criticalRiskCount],
          backgroundColor: ['rgba(22, 163, 74, 0.75)', 'rgba(217, 119, 6, 0.75)', 'rgba(186, 26, 26, 0.75)', 'rgba(127, 29, 29, 0.85)'],
          borderWidth: 0,
        }],
      },
      options: {
        responsive: true, maintainAspectRatio: false, cutout: '65%',
        plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, padding: 12, font: { size: 11, family: 'Inter' } } } },
      },
    });

    const depts = ['HR', 'Finance', 'Legal', 'Customer Service', 'IT', 'General'];
    const deptCounts = depts.map(() => Math.floor(Math.random() * 1500 + 500));
    new Chart(this.categoryChartRef.nativeElement, {
      type: 'bar',
      data: {
        labels: depts,
        datasets: [{
          label: 'Records',
          data: deptCounts,
          backgroundColor: 'rgba(17, 28, 45, 0.75)',
          borderRadius: 4,
          barThickness: 28,
        }],
      },
      options: {
        responsive: true, maintainAspectRatio: false, indexAxis: 'y',
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { font: { size: 11, family: 'Inter' } } },
          y: { grid: { display: false }, ticks: { font: { size: 11, family: 'Inter' } } },
        },
      },
    });

    const months = ['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    new Chart(this.trendChartRef.nativeElement, {
      type: 'line',
      data: {
        labels: months,
        datasets: [{
          label: 'Expiring',
          data: [45, 62, 78, 55, 89, 120, 95, 110, 140],
          borderColor: 'rgba(186, 26, 26, 0.8)',
          backgroundColor: 'rgba(186, 26, 26, 0.05)',
          fill: true, tension: 0.4, pointRadius: 3, borderWidth: 2,
        }],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { font: { size: 11, family: 'Inter' } } },
          y: { grid: { color: 'rgba(0,0,0,0.04)' }, ticks: { font: { size: 11, family: 'Inter' } } },
        },
      },
    });
  }
}
