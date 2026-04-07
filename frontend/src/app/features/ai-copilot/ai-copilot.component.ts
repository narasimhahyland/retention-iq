import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { RiskBadgeComponent } from '../../shared/components/risk-badge/risk-badge.component';
import { ApiService } from '../../core/services/api.service';
import { ChatResponse } from '../../core/models/interfaces';

interface ChatMessage {
  role: 'user' | 'ai';
  content?: string;
  timestamp?: string;
  response?: ChatResponse;
  analysis?: {
    title: string;
    subtitle: string;
    statusItems: Array<{ icon: string; label: string; value: string; color: 'green' | 'gray' }>;
    relatedRecords: Array<{ icon: string; name: string; modified: string }>;
  };
  richCard?: RichAnalysisCard;
  followUp?: string;
}

interface RichAnalysisCard {
  title: string;
  subtitle: string;
  summary: string;
  totalCount: number;
  breakdownPills: Array<{ label: string; count: number }>;
  records: Array<{ name: string; department: string; risk: string; status: string; expiryDate?: string }>;
  actions: Array<{ label: string; icon: string; primary?: boolean; route?: string; queryParams?: Record<string, string> }>;
}

@Component({
  selector: 'app-ai-copilot',
  standalone: true,
  imports: [CommonModule, FormsModule, RiskBadgeComponent],
  template: `
    <div class="copilot-page">
      <div class="chat-area" #chatArea>
        @for (msg of messages; track $index) {
          @if (msg.role === 'user') {
            <div class="user-row">
              <div class="user-content">
                <div class="user-bubble">
                  <p>{{ msg.content }}</p>
                </div>
                <div class="user-timestamp">SENT {{ msg.timestamp }}</div>
              </div>
              <div class="user-avatar">JD</div>
            </div>
          } @else {
            <div class="ai-row">
              <div class="ai-avatar">
                <span class="material-symbols-outlined">smart_toy</span>
              </div>
              <div class="ai-content">
                @if (msg.analysis) {
                  <div class="ai-card ai-card--analysis">
                    <h4 class="analysis-title">{{ msg.analysis.title }}</h4>
                    <p class="analysis-subtitle">{{ msg.analysis.subtitle }}</p>

                    <div class="status-grid">
                      @for (item of msg.analysis.statusItems; track item.label) {
                        <div class="status-pill" [class]="'status-pill--' + item.color">
                          <span class="material-symbols-outlined status-icon">{{ item.icon }}</span>
                          <div class="status-text">
                            <span class="status-label">{{ item.label }}</span>
                            <span class="status-value">{{ item.value }}</span>
                          </div>
                        </div>
                      }
                    </div>

                    @if (msg.analysis.relatedRecords.length) {
                      <div class="related-section">
                        <div class="related-header">
                          <span class="related-title">Related Audit Records</span>
                          <button class="view-workbench" (click)="router.navigate(['/retention-review'])">View Workbench</button>
                        </div>
                        <div class="related-list">
                          @for (rec of msg.analysis.relatedRecords; track rec.name) {
                            <div class="related-item" (click)="openRelatedRecord(rec)">
                              <div class="related-item-left">
                                <div class="related-icon-wrap">
                                  <span class="material-symbols-outlined related-icon">description</span>
                                </div>
                                <div class="related-info">
                                  <span class="related-name">{{ rec.name }}</span>
                                  <span class="related-modified">Modified: {{ rec.modified }}</span>
                                </div>
                              </div>
                              <span class="material-symbols-outlined open-icon">open_in_new</span>
                            </div>
                          }
                        </div>
                      </div>
                    }
                  </div>
                }

                @if (msg.richCard) {
                  <div class="ai-card rich-card">
                    <div class="rich-header">
                      <h3 class="rich-title">{{ msg.richCard.title }}</h3>
                      <p class="rich-subtitle">{{ msg.richCard.subtitle }}</p>
                    </div>

                    <p class="rich-summary">I found <strong>{{ msg.richCard.totalCount }} records</strong> {{ msg.richCard.summary }}</p>

                    @if (msg.richCard.breakdownPills.length) {
                      <div class="rich-breakdown">
                        <span class="rich-breakdown-label">Breakdown:</span>
                        @for (pill of msg.richCard.breakdownPills; track pill.label) {
                          <span class="rich-pill">{{ pill.label }} ({{ pill.count }})</span>
                        }
                      </div>
                    }

                    @if (msg.richCard.records.length) {
                      <div class="rich-table-wrap">
                        <table class="rich-table">
                          <thead>
                            <tr><th>Record</th><th>Department</th><th>Risk</th><th>Status</th></tr>
                          </thead>
                          <tbody>
                            @for (rec of msg.richCard.records.slice(0, 10); track rec.name) {
                              <tr class="clickable-row" (click)="openRelatedRecord(rec)">
                                <td class="rich-td-name">{{ rec.name }}</td>
                                <td>{{ rec.department }}</td>
                                <td><app-risk-badge [level]="rec.risk" /></td>
                                <td>{{ rec.status }}</td>
                              </tr>
                            }
                          </tbody>
                        </table>
                      </div>
                    }

                    <div class="rich-actions">
                      @for (action of msg.richCard.actions; track action.label) {
                        <button [class]="action.primary ? 'rich-btn rich-btn--primary' : 'rich-btn'" (click)="onRichAction(action)">
                          <span class="material-symbols-outlined">{{ action.icon }}</span> {{ action.label }}
                        </button>
                      }
                    </div>
                  </div>
                }

                @if (msg.response && !msg.analysis && !msg.richCard) {
                  <div class="ai-card">
                    <div class="ai-text markdown-body" [innerHTML]="renderMarkdown(msg.response.message)"></div>

                    @if (msg.response.departmentBreakdown && objectKeys(msg.response.departmentBreakdown).length > 0) {
                      <div class="breakdown-section">
                        <h4>Breakdown</h4>
                        <div class="rich-breakdown" style="margin-bottom: 12px">
                          @for (dept of objectKeys(msg.response.departmentBreakdown); track dept) {
                            <span class="rich-pill">{{ dept }} ({{ msg.response.departmentBreakdown[dept] }})</span>
                          }
                        </div>
                      </div>
                    }

                    @if (msg.response.suggestedActions.length) {
                      <div class="actions-section">
                        <h4>Suggested Actions</h4>
                        @for (action of msg.response.suggestedActions; track action) {
                          <div class="action-item">
                            <span class="material-symbols-outlined">arrow_right</span>
                            <span>{{ action }}</span>
                          </div>
                        }
                      </div>
                    }

                    @if (msg.response.records.length) {
                      <div class="rich-table-wrap">
                        <table class="rich-table">
                          <thead>
                            <tr><th>Record</th><th>Department</th><th>Risk</th><th>Status</th></tr>
                          </thead>
                          <tbody>
                            @for (rec of msg.response.records.slice(0, 10); track rec.id) {
                              <tr>
                                <td class="rich-td-name">{{ rec.name }}</td>
                                <td>{{ rec.department }}</td>
                                <td><app-risk-badge [level]="rec.riskLevel" /></td>
                                <td>{{ rec.status }}</td>
                              </tr>
                            }
                          </tbody>
                        </table>
                      </div>

                      @if (msg.response.records.length > 0) {
                        <div class="rich-actions">
                          <button class="rich-btn rich-btn--primary" (click)="router.navigate(['/retention-review'])">
                            <span class="material-symbols-outlined">open_in_new</span> Open in Review Workbench
                          </button>
                          <button class="rich-btn" (click)="exportChatRecords(msg.response.records)">
                            <span class="material-symbols-outlined">download</span> Export Results
                          </button>
                        </div>
                      }
                    }
                  </div>
                }

                <div class="ai-timestamp">COPILOT {{ msg.timestamp }}</div>
              </div>
            </div>

            @if (msg.followUp) {
              <div class="ai-row">
                <div class="ai-avatar">
                  <span class="material-symbols-outlined">smart_toy</span>
                </div>
                <div class="ai-content">
                  <div class="ai-card ai-card--simple">
                    <p class="follow-up-text">{{ msg.followUp }}</p>
                  </div>
                </div>
              </div>
            }
          }
        }

        @if (loading) {
          <div class="ai-row">
            <div class="ai-avatar">
              <span class="material-symbols-outlined">smart_toy</span>
            </div>
            <div class="ai-content">
              <div class="ai-card ai-card--simple">
                <div class="typing-dots"><span></span><span></span><span></span></div>
              </div>
            </div>
          </div>
        }
      </div>

      <div class="bottom-zone">
        <div class="bottom-inner">
          <div class="prompt-chips">
            @for (chip of suggestedPrompts; track chip.label) {
              <button class="chip" (click)="sendMessage(chip.label)">
                <span class="material-symbols-outlined chip-icon" [style.color]="chip.iconColor">{{ chip.icon }}</span>
                <span>{{ chip.label }}</span>
              </button>
            }
          </div>

          <div class="input-bar">
            <div class="input-inner">
              <span class="material-symbols-outlined attach-icon" (click)="attachFile()">attach_file</span>
              <input
                type="text"
                [(ngModel)]="userInput"
                placeholder="Ask anything about your retention policies..."
                (keyup.enter)="sendMessage(userInput)"
              />
            </div>
            <button
              class="send-btn"
              (click)="sendMessage(userInput)"
              [disabled]="!userInput.trim() || loading"
            >
              <span class="material-symbols-outlined">arrow_forward</span>
            </button>
          </div>

          <p class="disclaimer">
            RetentionIQ AI may provide automated suggestions. Always verify with official compliance policy.
          </p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      height: 100%;
      font-family: 'Inter', sans-serif;
    }

    .copilot-page {
      position: relative;
      display: flex;
      flex-direction: column;
      height: calc(100vh - 64px);
      background: #f7f9fb;
      overflow: hidden;
    }

    /* ── Chat Area ── */
    .chat-area {
      flex: 1;
      overflow-y: auto;
      padding: 32px 32px 200px;
      display: flex;
      flex-direction: column;
      gap: 32px;
    }

    .chat-area::-webkit-scrollbar { width: 5px; }
    .chat-area::-webkit-scrollbar-track { background: transparent; }
    .chat-area::-webkit-scrollbar-thumb { background: #d8dadc; border-radius: 4px; }

    /* ── User Message ── */
    .user-row {
      display: flex;
      justify-content: flex-end;
      align-items: flex-start;
      gap: 16px;
    }

    .user-content {
      max-width: 70%;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .user-bubble {
      background: #000000;
      color: #ffffff;
      padding: 12px 20px;
      border-radius: 16px;
      border-top-right-radius: 0;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
    }

    .user-bubble p {
      margin: 0;
      font-size: 14px;
      line-height: 1.625;
    }

    .user-timestamp {
      text-align: right;
      font-size: 10px;
      color: #94a3b8;
      font-weight: 500;
      padding: 0 8px;
    }

    .user-avatar {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: #0f172a;
      color: #ffffff;
      font-size: 10px;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      text-transform: uppercase;
    }

    /* ── AI Message ── */
    .ai-row {
      display: flex;
      justify-content: flex-start;
      align-items: flex-start;
      gap: 16px;
    }

    .ai-avatar {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: #111c2d;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .ai-avatar .material-symbols-outlined {
      font-size: 18px;
      color: #ffffff;
    }

    .ai-content {
      max-width: 85%;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .ai-card {
      background: #ffffff;
      border: 1px solid rgba(198, 198, 205, 0.1);
      border-radius: 16px;
      border-top-left-radius: 0;
      padding: 20px 24px;
      box-shadow: 0 4px 24px rgba(0, 0, 0, 0.02);
    }

    .ai-card--simple {
      padding: 12px 20px;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
    }

    .ai-timestamp {
      font-size: 10px;
      color: #94a3b8;
      font-weight: 500;
      padding: 0 8px;
    }

    /* ── Analysis Card ── */
    .analysis-title {
      font-family: 'Manrope', sans-serif;
      font-size: 15px;
      font-weight: 700;
      color: #0f172a;
      margin: 0 0 8px;
    }

    .analysis-subtitle {
      font-size: 14px;
      color: #475569;
      line-height: 1.625;
      margin: 0 0 16px;
    }

    /* ── Status Pills ── */
    .status-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin-bottom: 24px;
    }

    @media (max-width: 640px) {
      .status-grid { grid-template-columns: 1fr; }
    }

    .status-pill {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px;
    }

    .status-pill--green {
      border-left: 4px solid #10b981;
      background: rgba(16, 185, 129, 0.05);
    }

    .status-pill--green .status-icon { color: #059669; font-size: 24px; }
    .status-pill--green .status-label { color: #047857; }

    .status-pill--gray {
      border-left: 4px solid #64748b;
      background: rgba(208, 225, 251, 0.15);
    }

    .status-pill--gray .status-icon { color: #475569; font-size: 24px; }
    .status-pill--gray .status-label { color: #334155; }

    .status-text {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .status-label {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .status-value {
      font-size: 12px;
      color: #1e293b;
    }

    /* ── Related Records ── */
    .related-section {
      background: #f2f4f6;
      border-radius: 12px;
      padding: 16px;
    }

    .related-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
      padding: 0 4px;
    }

    .related-title {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: #64748b;
    }

    .view-workbench {
      font-size: 11px;
      font-weight: 700;
      color: #000000;
      background: none;
      border: none;
      cursor: pointer;
      padding: 0;
      font-family: inherit;
    }

    .view-workbench:hover { text-decoration: underline; }

    .related-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .related-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px;
      background: #ffffff;
      border-radius: 8px;
      border: 1px solid rgba(198, 198, 205, 0.1);
      cursor: pointer;
      transition: border-color 0.15s;
    }

    .related-item:hover { border-color: rgba(0, 0, 0, 0.2); }

    .related-item-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .related-icon-wrap {
      padding: 6px;
      background: #f8fafc;
      border-radius: 4px;
    }

    .related-icon { font-size: 16px; color: #475569; }

    .related-info {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .related-name { font-size: 12px; font-weight: 600; color: #0f172a; }
    .related-modified { font-size: 10px; color: #64748b; }
    .open-icon { font-size: 16px; color: #94a3b8; }

    /* ── Follow-Up ── */
    .follow-up-text {
      margin: 0;
      font-size: 14px;
      color: #475569;
      font-style: italic;
    }

    /* ── Dynamic API Response Styles ── */
    .ai-text {
      font-size: 14px;
      color: #0f172a;
      line-height: 1.625;
      margin: 0 0 12px;
    }

    .markdown-body :first-child { margin-top: 0; }
    .markdown-body :last-child { margin-bottom: 0; }

    .markdown-body h2 {
      font-family: 'Manrope', sans-serif;
      font-size: 17px; font-weight: 700; color: #0f172a;
      margin: 16px 0 8px; padding-bottom: 6px;
      border-bottom: 1px solid #e2e8f0;
    }

    .markdown-body h3 {
      font-family: 'Manrope', sans-serif;
      font-size: 15px; font-weight: 700; color: #0f172a;
      margin: 14px 0 6px;
    }

    .markdown-body h4 {
      font-family: 'Manrope', sans-serif;
      font-size: 13px; font-weight: 700; color: #334155;
      margin: 12px 0 4px; text-transform: uppercase;
      letter-spacing: 0.03em;
    }

    .markdown-body p { margin: 6px 0; }

    .markdown-body strong { color: #0f172a; font-weight: 700; }

    .markdown-body ul {
      list-style: none; padding: 0; margin: 8px 0;
      display: flex; flex-direction: column; gap: 4px;
    }

    .markdown-body li {
      position: relative; padding: 5px 8px 5px 20px; font-size: 13px;
      background: rgba(241, 245, 249, 0.6); border-radius: 6px;
    }

    .markdown-body li::before {
      content: '•'; position: absolute; left: 8px;
      color: #64748b; font-weight: 700;
    }

    .markdown-body li.numbered::before {
      content: counter(li-counter) '.';
      counter-increment: li-counter;
    }

    .markdown-body ul:has(li.numbered) { counter-reset: li-counter; }

    .markdown-body li.numbered {
      padding-left: 24px;
    }

    .markdown-body li.numbered::before {
      left: 8px; color: #0f172a; font-weight: 600;
    }

    .breakdown-section, .actions-section { margin-bottom: 12px; }

    .breakdown-section h4,
    .actions-section h4 {
      font-size: 11px;
      font-weight: 700;
      color: #64748b;
      margin: 0 0 8px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .action-item {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      color: #475569;
      padding: 3px 0;
    }

    .action-item .material-symbols-outlined { font-size: 14px; color: #000000; }

    /* ── Rich Analysis Card ── */
    .rich-card { padding: 0; overflow: hidden; }

    .rich-header {
      padding: 20px 24px 16px;
      border-bottom: 1px solid #f1f5f9;
    }

    .rich-title {
      font-family: 'Manrope', sans-serif;
      font-size: 17px;
      font-weight: 800;
      color: #0f172a;
      margin: 0 0 4px;
    }

    .rich-subtitle {
      font-size: 12px;
      color: #94a3b8;
      margin: 0;
      font-weight: 500;
    }

    .rich-summary {
      padding: 16px 24px;
      margin: 0;
      font-size: 14px;
      color: #334155;
      line-height: 1.625;
      strong { color: #0f172a; }
    }

    .rich-breakdown {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      padding: 0 24px 16px;
    }

    .rich-breakdown-label {
      font-size: 11px;
      font-weight: 700;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .rich-pill {
      display: inline-flex;
      align-items: center;
      padding: 5px 14px;
      background: #f1f5f9;
      border: 1px solid #e2e8f0;
      border-radius: 9999px;
      font-size: 12px;
      font-weight: 600;
      color: #334155;
      white-space: nowrap;
    }

    .rich-table-wrap {
      overflow-x: auto;
      margin: 0;
      border-top: 1px solid #f1f5f9;
    }

    .rich-table {
      width: 100%;
      border-collapse: collapse;
    }

    .rich-table th {
      text-align: left;
      padding: 10px 24px;
      font-size: 10px;
      font-weight: 700;
      color: #ba1a1a;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      background: rgba(255,218,214,0.15);
      border-bottom: 1px solid #f1f5f9;
    }

    .rich-table td {
      padding: 12px 24px;
      font-size: 13px;
      color: #334155;
      border-bottom: 1px solid #f8fafc;
      white-space: nowrap;
    }

    .rich-table tbody tr:hover { background: #f8fafc; }
    .clickable-row { cursor: pointer; }

    .rich-td-name { font-weight: 600; color: #0f172a; }

    .rich-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      padding: 16px 24px 20px;
      border-top: 1px solid #f1f5f9;
    }

    .rich-btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 9px 18px;
      border-radius: 10px;
      font-size: 12px;
      font-weight: 700;
      font-family: inherit;
      cursor: pointer;
      transition: all 0.15s;
      background: #fff;
      color: #334155;
      border: 1px solid #e2e8f0;
      .material-symbols-outlined { font-size: 16px; }
      &:hover { border-color: #94a3b8; }
    }

    .rich-btn--primary {
      background: #0f172a;
      color: #fff;
      border-color: #0f172a;
      &:hover { opacity: 0.9; }
    }

    /* ── Loading ── */
    .typing-dots { display: flex; gap: 5px; padding: 4px 0; }

    .typing-dots span {
      width: 8px;
      height: 8px;
      background: #c6c6cd;
      border-radius: 50%;
      animation: bounce 1.2s infinite;
    }

    .typing-dots span:nth-child(2) { animation-delay: 0.2s; }
    .typing-dots span:nth-child(3) { animation-delay: 0.4s; }

    @keyframes bounce {
      0%, 60%, 100% { transform: translateY(0); }
      30% { transform: translateY(-6px); }
    }

    /* ── Bottom Sticky Zone ── */
    .bottom-zone {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      padding: 32px;
      background: linear-gradient(to top, #f7f9fb 60%, rgba(247, 249, 251, 0.95) 85%, transparent);
    }

    .bottom-inner {
      max-width: 896px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    /* ── Prompt Chips ── */
    .prompt-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      justify-content: center;
    }

    .chip {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      background: #ffffff;
      border: 1px solid rgba(198, 198, 205, 0.2);
      border-radius: 9999px;
      font-size: 12px;
      font-weight: 600;
      color: #334155;
      cursor: pointer;
      font-family: inherit;
      transition: all 0.15s;
      white-space: nowrap;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
    }

    .chip:hover { border-color: rgba(0, 0, 0, 0.4); }
    .chip-icon { font-size: 16px; }

    /* ── Input Bar ── */
    .input-bar {
      display: flex;
      align-items: center;
      background: #ffffff;
      border: 1px solid rgba(198, 198, 205, 0.3);
      border-radius: 16px;
      padding: 6px;
      box-shadow:
        0 20px 25px -5px rgba(0, 0, 0, 0.1),
        0 8px 10px -6px rgba(0, 0, 0, 0.1);
      transition: box-shadow 0.2s;
    }

    .input-bar:focus-within {
      box-shadow:
        0 20px 25px -5px rgba(0, 0, 0, 0.1),
        0 8px 10px -6px rgba(0, 0, 0, 0.1),
        0 0 0 2px rgba(0, 0, 0, 0.05);
    }

    .input-inner {
      flex: 1;
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 0 16px;
    }

    .attach-icon { font-size: 24px; color: #94a3b8; cursor: pointer; }

    .input-bar input {
      flex: 1;
      border: none;
      background: transparent;
      outline: none;
      font-size: 14px;
      font-family: 'Inter', sans-serif;
      color: #0f172a;
      padding: 12px 0;
    }

    .input-bar input::placeholder { color: #94a3b8; }

    .send-btn {
      width: 40px;
      height: 40px;
      border: none;
      background: #000000;
      color: #ffffff;
      border-radius: 12px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      transition: transform 0.15s;
    }

    .send-btn:hover:not(:disabled) { transform: scale(1.05); }
    .send-btn:active:not(:disabled) { transform: scale(0.95); }
    .send-btn:disabled { opacity: 0.3; cursor: default; }

    /* ── Disclaimer ── */
    .disclaimer {
      text-align: center;
      font-size: 10px;
      color: #94a3b8;
      font-weight: 500;
      margin: 0;
    }
  `],
})
export class AiCopilotComponent {
  userInput = '';
  loading = false;

  messages: ChatMessage[] = [];

  suggestedPrompts = [
    { icon: 'schedule', label: 'Show records expiring this month', iconColor: '#94a3b8' },
    { icon: 'warning', label: 'Find high-risk HR records', iconColor: '#ba1a1a' },
    { icon: 'delete_sweep', label: 'What can be safely deleted?', iconColor: '#10b981' },
    { icon: 'balance', label: 'Check for legal hold conflicts', iconColor: '#94a3b8' },
  ];

  constructor(private api: ApiService, public router: Router) {}

  sendMessage(input: string): void {
    if (!input.trim()) return;

    const trimmed = input.trim();
    this.messages.push({
      role: 'user',
      content: trimmed,
      timestamp: this.formatTime(new Date()),
    });
    this.userInput = '';
    this.loading = true;

    const isRichQuery = this.isStructuredQuery(trimmed);

    this.api.chat(trimmed).subscribe({
      next: (response) => {
        const msg: ChatMessage = {
          role: 'ai',
          timestamp: this.formatTime(new Date()),
        };

        if (isRichQuery && response.records?.length > 0) {
          msg.richCard = this.buildRichCard(trimmed, response);
        } else {
          msg.response = response;
        }

        this.messages.push(msg);
        this.loading = false;
        setTimeout(() => this.scrollToBottom(), 50);
      },
      error: () => {
        this.messages.push({
          role: 'ai',
          timestamp: this.formatTime(new Date()),
          response: {
            message: 'Sorry, I encountered an error. Please try again.',
            records: [],
            departmentBreakdown: {},
            suggestedActions: [],
            totalResults: 0,
          },
        });
        this.loading = false;
      },
    });
  }

  private isStructuredQuery(query: string): boolean {
    const lower = query.toLowerCase();
    const triggers = [
      'cleanup', 'deletion', 'delete', 'eligible', 'archive',
      'expiring', 'expired', 'risk', 'high-risk', 'high risk',
      'analysis', 'scan', 'audit', 'review', 'find', 'show',
      'legal hold', 'conflict', 'mismatch', 'missing metadata',
    ];
    return triggers.some((t) => lower.includes(t));
  }

  private buildRichCard(query: string, response: ChatResponse): RichAnalysisCard {
    const lower = query.toLowerCase();

    let title = 'Analysis Results';
    let subtitle = 'Compliance Analysis';
    let summaryContext = 'matching your query criteria.';
    let filterRoute: Record<string, string> = {};

    if (lower.includes('delet') || lower.includes('cleanup')) {
      title = 'Deletion Candidates Identified';
      subtitle = `Policy Batch: ${new Date().getFullYear()}-Cleanup-Q${Math.ceil((new Date().getMonth() + 1) / 3)}`;
      summaryContext = 'across your enterprise that have exceeded their mandatory retention period or are pending audits.';
      filterRoute = { status: 'Delete Eligible' };
    } else if (lower.includes('archiv')) {
      title = 'Archive Candidates Identified';
      subtitle = 'Inactive Records Review';
      summaryContext = 'eligible for archiving due to inactivity for over 2 years.';
      filterRoute = { status: 'Archive Eligible' };
    } else if (lower.includes('expir')) {
      title = 'Expiring Records Found';
      subtitle = 'Retention Deadline Review';
      summaryContext = 'approaching or past their retention expiry date.';
      filterRoute = { status: 'Expiring Soon' };
    } else if (lower.includes('risk') || lower.includes('high')) {
      title = 'High-Risk Records Identified';
      subtitle = 'Risk Assessment Review';
      summaryContext = 'flagged as high or critical risk requiring immediate attention.';
      filterRoute = { riskLevel: 'High' };
    } else if (lower.includes('legal hold') || lower.includes('conflict')) {
      title = 'Legal Hold Analysis';
      subtitle = 'Hold Conflict Review';
      summaryContext = 'under legal hold or with hold conflicts.';
      filterRoute = { legalHold: 'true' };
    } else if (lower.includes('metadata')) {
      title = 'Missing Metadata Report';
      subtitle = 'Data Quality Review';
      summaryContext = 'with incomplete or missing metadata fields.';
      filterRoute = { status: 'Missing Metadata' };
    }

    const breakdownPills = Object.entries(response.departmentBreakdown || {})
      .sort(([, a], [, b]) => b - a)
      .map(([label, count]) => ({ label, count }));

    const records = response.records.map((r) => ({
      name: r.name,
      department: r.department,
      risk: r.riskLevel,
      status: r.status,
      expiryDate: r.expiryDate,
    }));

    return {
      title,
      subtitle,
      summary: summaryContext,
      totalCount: response.totalResults || response.records.length,
      breakdownPills,
      records,
      actions: [
        { label: 'Open in Review Workbench', icon: 'open_in_new', primary: true, route: '/retention-review', queryParams: filterRoute },
        { label: 'Export Results', icon: 'download' },
        { label: 'Apply Saved Filter', icon: 'filter_alt' },
      ],
    };
  }

  onRichAction(action: { label: string; icon: string; primary?: boolean; route?: string; queryParams?: Record<string, string> }): void {
    if (action.route) {
      this.router.navigate([action.route], { queryParams: action.queryParams });
    } else if (action.label.includes('Export')) {
      const lastMsg = [...this.messages].reverse().find((m) => m.richCard || m.response);
      const records = lastMsg?.richCard?.records || lastMsg?.response?.records || [];
      this.exportChatRecords(records);
    }
  }

  exportChatRecords(records: any[]): void {
    const headers = ['Record', 'Department', 'Risk', 'Status'];
    const rows = records.map((r: any) => [r.name, r.department, r.riskLevel || r.risk || '', r.status]);
    const csv = [headers, ...rows].map((row) => row.map((c: string) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `retentioniq_analysis_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  attachFile(): void {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.pdf,.doc,.docx,.csv,.xlsx,.txt';
    input.onchange = (e: any) => {
      const file = e.target?.files?.[0];
      if (file) this.sendMessage(`Classify file: ${file.name}`);
    };
    input.click();
  }

  openRelatedRecord(rec: any): void {
    if (rec.id) {
      this.router.navigate(['/record', rec.id]);
    } else {
      this.router.navigate(['/retention-review'], { queryParams: { search: rec.name } });
    }
  }

  private scrollToBottom(): void {
    const chatArea = document.querySelector('.chat-area');
    if (chatArea) chatArea.scrollTop = chatArea.scrollHeight;
  }

  renderMarkdown(text: string): string {
    if (!text) return '';
    let html = text
      // Escape HTML
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      // Headers
      .replace(/^### (.+)$/gm, '<h4>$1</h4>')
      .replace(/^## (.+)$/gm, '<h3>$1</h3>')
      .replace(/^# (.+)$/gm, '<h2>$1</h2>')
      // Bold
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      // Italic
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      // Numbered lists
      .replace(/^(\d+)\. (.+)$/gm, '<li class="numbered">$2</li>')
      // Bullet lists
      .replace(/^- (.+)$/gm, '<li>$1</li>')
      // Wrap consecutive <li> in <ul>
      .replace(/((?:<li[^>]*>.*<\/li>\n?)+)/g, '<ul>$1</ul>')
      // Paragraphs (double newlines)
      .replace(/\n\n/g, '</p><p>')
      // Single newlines within paragraphs
      .replace(/\n/g, '<br/>');
    return `<p>${html}</p>`;
  }

  objectKeys(obj: Record<string, number>): string[] {
    return Object.keys(obj);
  }

  private formatTime(date: Date): string {
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  }
}
