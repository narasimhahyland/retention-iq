import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { RiskBadgeComponent } from '../../shared/components/risk-badge/risk-badge.component';
import { ApiService } from '../../core/services/api.service';
import { ChatResponse } from '../../core/models/interfaces';

@Component({
  selector: 'app-ai-copilot',
  standalone: true,
  imports: [CommonModule, FormsModule, RiskBadgeComponent],
  template: `
    <div class="copilot-page">
      <div class="page-header">
        <div>
          <h1>Compliance Copilot</h1>
          <p class="page-subtitle">Ask AI to find risks, expiring records, policy mismatches, and cleanup opportunities.</p>
        </div>
      </div>

      <!-- Prompt Suggestions -->
      @if (messages.length === 0) {
        <div class="prompt-section">
          <div class="copilot-hero">
            <span class="material-symbols-outlined hero-icon">smart_toy</span>
            <h2>Ask Compliance Copilot anything</h2>
            <p>Use natural language to explore records retention, risk, and policy compliance.</p>
          </div>
          <div class="prompt-grid">
            @for (prompt of suggestedPrompts; track prompt) {
              <button class="prompt-card" (click)="sendMessage(prompt)">
                <span class="material-symbols-outlined">{{ getPromptIcon(prompt) }}</span>
                <span>{{ prompt }}</span>
              </button>
            }
          </div>
        </div>
      }

      <!-- Chat Messages -->
      <div class="chat-area">
        @for (msg of messages; track $index) {
          @if (msg.role === 'user') {
            <div class="user-message">
              <div class="user-bubble">{{ msg.content }}</div>
            </div>
          } @else {
            <div class="ai-message">
              <div class="ai-avatar"><span class="material-symbols-outlined">smart_toy</span></div>
              <div class="ai-response">
                <p class="ai-summary">{{ msg.response?.message }}</p>

                @if (msg.response?.departmentBreakdown && objectKeys(msg.response!.departmentBreakdown!).length > 0) {
                  <div class="breakdown-section">
                    <h4>Breakdown</h4>
                    <div class="breakdown-items">
                      @for (dept of objectKeys(msg.response!.departmentBreakdown!); track dept) {
                        <div class="breakdown-item">
                          <span class="dept-name">{{ dept }}</span>
                          <span class="dept-count">{{ msg.response!.departmentBreakdown![dept] }} records</span>
                        </div>
                      }
                    </div>
                  </div>
                }

                @if (msg.response?.suggestedActions?.length) {
                  <div class="suggested-section">
                    <h4>Suggested Actions</h4>
                    @for (action of msg.response!.suggestedActions!; track action) {
                      <div class="suggested-item">
                        <span class="material-symbols-outlined">arrow_right</span>
                        <span>{{ action }}</span>
                      </div>
                    }
                  </div>
                }

                @if (msg.response?.records?.length) {
                  <div class="results-table">
                    <table>
                      <thead><tr><th>Record</th><th>Department</th><th>Risk</th><th>Status</th></tr></thead>
                      <tbody>
                        @for (rec of msg.response!.records!.slice(0, 8); track rec.id) {
                          <tr><td>{{ rec.name }}</td><td>{{ rec.department }}</td><td><app-risk-badge [level]="rec.riskLevel" /></td><td>{{ rec.status }}</td></tr>
                        }
                      </tbody>
                    </table>
                  </div>
                }

                <div class="ai-cta-row">
                  <button class="ai-cta" (click)="router.navigate(['/retention-review'])">Open in Review Workbench</button>
                  <button class="ai-cta">Export Results</button>
                </div>
              </div>
            </div>
          }
        }

        @if (loading) {
          <div class="ai-message">
            <div class="ai-avatar"><span class="material-symbols-outlined">smart_toy</span></div>
            <div class="ai-response loading-response">
              <div class="typing-dots"><span></span><span></span><span></span></div>
            </div>
          </div>
        }
      </div>

      <!-- Input Bar -->
      <div class="input-bar">
        <span class="material-symbols-outlined">smart_toy</span>
        <input type="text" [(ngModel)]="userInput" placeholder="Ask about records, compliance, retention..." (keyup.enter)="sendMessage(userInput)" />
        <button class="send-btn" (click)="sendMessage(userInput)" [disabled]="!userInput.trim() || loading">
          <span class="material-symbols-outlined">send</span>
        </button>
      </div>
    </div>
  `,
  styles: [`
    .copilot-page { max-width: 900px; margin: 0 auto; display: flex; flex-direction: column; height: calc(100vh - 120px); }
    .page-header { margin-bottom: 16px; h1 { font-size: 28px; font-weight: 800; } }
    .page-subtitle { color: var(--on-surface-variant); font-size: 14px; margin-top: 4px; }

    .prompt-section { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; }
    .copilot-hero { text-align: center; margin-bottom: 32px; }
    .hero-icon { font-size: 48px; color: var(--surface-tint); margin-bottom: 16px; display: block; }
    .copilot-hero h2 { font-size: 22px; font-weight: 700; margin-bottom: 8px; }
    .copilot-hero p { color: var(--on-surface-variant); font-size: 14px; }

    .prompt-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; width: 100%; max-width: 600px; }
    .prompt-card { display: flex; align-items: center; gap: 10px; padding: 14px 18px; background: var(--surface-lowest); border: 1px solid var(--outline-variant); border-radius: 10px; font-size: 13px; color: var(--on-surface); cursor: pointer; font-family: var(--font-body); text-align: left; transition: all 0.15s; .material-symbols-outlined { font-size: 18px; color: var(--surface-tint); } &:hover { background: var(--surface-low); border-color: var(--primary-container); } }

    .chat-area { flex: 1; overflow-y: auto; padding: 16px 0; display: flex; flex-direction: column; gap: 16px; }

    .user-message { display: flex; justify-content: flex-end; }
    .user-bubble { background: var(--primary-container); color: white; padding: 10px 16px; border-radius: 14px 14px 4px 14px; max-width: 70%; font-size: 13.5px; }

    .ai-message { display: flex; gap: 10px; align-items: flex-start; }
    .ai-avatar { width: 32px; height: 32px; background: var(--surface-high); border-radius: 8px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; .material-symbols-outlined { font-size: 18px; color: var(--surface-tint); } }
    .ai-response { background: var(--surface-lowest); border: 1px solid rgba(198, 198, 205, 0.2); border-radius: 4px 14px 14px 14px; padding: 16px 18px; max-width: 85%; }
    .ai-summary { font-size: 13.5px; color: var(--on-surface); line-height: 1.6; margin-bottom: 12px; }

    .breakdown-section, .suggested-section { margin-bottom: 12px; h4 { font-size: 12px; font-weight: 600; color: var(--on-surface-variant); margin-bottom: 8px; } }
    .breakdown-items { display: flex; flex-direction: column; gap: 4px; }
    .breakdown-item { display: flex; justify-content: space-between; font-size: 12.5px; padding: 4px 0; .dept-name { color: var(--on-surface); font-weight: 500; } .dept-count { color: var(--outline); } }

    .suggested-item { display: flex; align-items: center; gap: 6px; font-size: 12.5px; color: var(--on-surface-variant); padding: 3px 0; .material-symbols-outlined { font-size: 14px; color: var(--surface-tint); } }

    .results-table { overflow-x: auto; margin-bottom: 12px; table { width: 100%; border-collapse: collapse; } th { text-align: left; padding: 6px 10px; font-size: 10.5px; font-weight: 600; color: var(--outline); text-transform: uppercase; background: var(--surface-low); } td { padding: 6px 10px; font-size: 12px; white-space: nowrap; } }

    .ai-cta-row { display: flex; gap: 8px; }
    .ai-cta { padding: 6px 14px; border: 1px solid var(--outline-variant); background: transparent; border-radius: 6px; font-size: 12px; font-weight: 500; cursor: pointer; font-family: var(--font-body); color: var(--secondary); &:hover { background: var(--surface-low); } }

    .loading-response { min-height: 40px; display: flex; align-items: center; }
    .typing-dots { display: flex; gap: 4px; span { width: 8px; height: 8px; background: var(--outline-variant); border-radius: 50%; animation: bounce 1.2s infinite; &:nth-child(2) { animation-delay: 0.2s; } &:nth-child(3) { animation-delay: 0.4s; } } }
    @keyframes bounce { 0%, 60%, 100% { transform: translateY(0); } 30% { transform: translateY(-6px); } }

    .input-bar { display: flex; align-items: center; gap: 10px; padding: 12px 16px; background: var(--surface-lowest); border: 1px solid var(--outline-variant); border-radius: 12px; margin-top: 8px; .material-symbols-outlined { font-size: 20px; color: var(--surface-tint); } input { flex: 1; border: none; background: transparent; outline: none; font-size: 14px; font-family: var(--font-body); color: var(--on-surface); &::placeholder { color: var(--outline-variant); } } }
    .send-btn { width: 36px; height: 36px; border: none; background: var(--primary-container); color: white; border-radius: 8px; cursor: pointer; display: flex; align-items: center; justify-content: center; .material-symbols-outlined { font-size: 18px; } &:disabled { opacity: 0.4; } &:hover:not(:disabled) { opacity: 0.9; } }
  `],
})
export class AiCopilotComponent {
  userInput = '';
  loading = false;
  messages: Array<{ role: 'user' | 'ai'; content?: string; response?: ChatResponse }> = [];

  suggestedPrompts = [
    'Show records expiring in next 30 days',
    'Find high-risk HR documents',
    'Which files can be safely deleted?',
    'Show records with legal hold conflicts',
    'Find records missing retention policy',
    'Which departments have the most risk?',
  ];

  constructor(private api: ApiService, public router: Router) {}

  sendMessage(input: string): void {
    if (!input.trim()) return;
    this.messages.push({ role: 'user', content: input });
    this.userInput = '';
    this.loading = true;

    this.api.chat(input).subscribe({
      next: (response) => {
        this.messages.push({ role: 'ai', response });
        this.loading = false;
      },
      error: () => {
        this.messages.push({ role: 'ai', response: { message: 'Sorry, I encountered an error. Please try again.', records: [], departmentBreakdown: {}, suggestedActions: [], totalResults: 0 } });
        this.loading = false;
      },
    });
  }

  getPromptIcon(prompt: string): string {
    if (prompt.includes('expir')) return 'schedule';
    if (prompt.includes('risk')) return 'warning';
    if (prompt.includes('delete')) return 'delete_sweep';
    if (prompt.includes('hold')) return 'gavel';
    if (prompt.includes('missing')) return 'edit_note';
    return 'smart_toy';
  }

  objectKeys(obj: Record<string, number>): string[] {
    return Object.keys(obj);
  }
}
