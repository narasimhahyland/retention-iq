import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="login-page">
      <div class="login-left">
        <div class="brand-area">
          <div class="brand-badge">
            <span class="material-symbols-outlined">verified_user</span>
          </div>
          <h1>RetentionIQ</h1>
          <p class="tagline">Make enterprise content audit-ready automatically</p>
          <p class="subtitle">The Digital Archivist for the modern enterprise. Leverage AI to classify, retain, and secure global records with architectural precision.</p>
        </div>

        <div class="stats-row">
          <div class="stat-card">
            <span class="stat-icon material-symbols-outlined">verified_user</span>
            <span class="stat-label">ISO 27001 Certified</span>
          </div>
          <div class="stat-card">
            <span class="stat-icon material-symbols-outlined">smart_toy</span>
            <span class="stat-label">AI Policy Enforcement</span>
          </div>
        </div>

        <div class="metrics-row">
          <div class="metric"><span class="metric-value">99.9%</span><span class="metric-label">Accuracy</span></div>
          <div class="metric"><span class="metric-value">40%</span><span class="metric-label">Risk Reduction</span></div>
          <div class="metric"><span class="metric-value">2M+</span><span class="metric-label">Records Daily</span></div>
        </div>
      </div>

      <div class="login-right">
        <div class="login-form-container">
          <h2>Enterprise Access</h2>
          <p class="form-subtitle">Please authenticate to access the workbench</p>

          <div class="input-group">
            <label>Work Email</label>
            <div class="input-wrapper">
              <span class="material-symbols-outlined">alternate_email</span>
              <input type="email" [(ngModel)]="email" placeholder="admin&#64;retentioniq.com" (keyup.enter)="login()" />
            </div>
          </div>

          <div class="input-group">
            <div class="label-row">
              <label>Security Key</label>
              <a class="forgot-link">Forgot Access?</a>
            </div>
            <div class="input-wrapper">
              <span class="material-symbols-outlined">lock</span>
              <input type="password" [(ngModel)]="password" placeholder="admin123" (keyup.enter)="login()" />
            </div>
          </div>

          <label class="remember-check">
            <input type="checkbox" checked />
            <span>Remember this workstation for 30 days</span>
          </label>

          <button class="login-btn" (click)="login()" [disabled]="loading">
            {{ loading ? 'Authenticating...' : 'Sign In to RetentionIQ' }}
            <span class="material-symbols-outlined">arrow_forward</span>
          </button>

          <div class="sso-section">
            <span class="sso-label">Enterprise SSO</span>
            <div class="sso-buttons">
              <button class="sso-btn">Azure AD</button>
              <button class="sso-btn">Okta</button>
            </div>
          </div>

          <p class="onboard-link">New to RetentionIQ? <a>Request Enterprise Onboarding</a></p>
        </div>

        <div class="login-footer">
          <a>Security Architecture</a>
          <a>Privacy Policy</a>
          <a>Terms of Engagement</a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .login-page {
      display: flex;
      height: 100vh;
      background: var(--bg);
    }

    .login-left {
      flex: 1;
      background: linear-gradient(135deg, var(--primary) 0%, var(--primary-container) 100%);
      color: white;
      display: flex;
      flex-direction: column;
      justify-content: center;
      padding: 60px;
    }

    .brand-badge {
      width: 56px;
      height: 56px;
      background: rgba(255, 255, 255, 0.15);
      border-radius: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 24px;
      backdrop-filter: blur(10px);
      .material-symbols-outlined { font-size: 28px; color: white; }
    }

    h1 {
      font-family: var(--font-headline);
      font-size: 42px;
      font-weight: 800;
      margin-bottom: 12px;
      letter-spacing: -1px;
    }

    .tagline {
      font-size: 20px;
      font-weight: 500;
      opacity: 0.95;
      margin-bottom: 16px;
    }

    .subtitle {
      font-size: 15px;
      opacity: 0.7;
      line-height: 1.6;
      max-width: 480px;
    }

    .stats-row {
      display: flex;
      gap: 12px;
      margin-top: 40px;
    }

    .stat-card {
      display: flex;
      align-items: center;
      gap: 8px;
      background: rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      padding: 10px 16px;
      backdrop-filter: blur(10px);
      .stat-icon { font-size: 18px; opacity: 0.8; }
      .stat-label { font-size: 12px; font-weight: 500; opacity: 0.9; }
    }

    .metrics-row {
      display: flex;
      gap: 40px;
      margin-top: 40px;
    }

    .metric {
      display: flex;
      flex-direction: column;
    }

    .metric-value {
      font-family: var(--font-headline);
      font-size: 28px;
      font-weight: 800;
    }

    .metric-label {
      font-size: 12px;
      opacity: 0.7;
      margin-top: 4px;
    }

    .login-right {
      width: 520px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      padding: 60px;
      background: var(--surface-lowest);
    }

    .login-form-container {
      max-width: 380px;
    }

    h2 {
      font-family: var(--font-headline);
      font-size: 24px;
      font-weight: 700;
      margin-bottom: 8px;
    }

    .form-subtitle {
      color: var(--on-surface-variant);
      font-size: 14px;
      margin-bottom: 32px;
    }

    .input-group {
      margin-bottom: 20px;

      label {
        display: block;
        font-size: 12px;
        font-weight: 600;
        color: var(--on-surface-variant);
        margin-bottom: 8px;
      }
    }

    .label-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .forgot-link {
      font-size: 12px;
      color: var(--secondary);
      cursor: pointer;
      &:hover { text-decoration: underline; }
    }

    .input-wrapper {
      display: flex;
      align-items: center;
      gap: 10px;
      background: var(--surface-low);
      border-radius: 8px;
      padding: 0 14px;
      height: 44px;
      border: 1px solid transparent;
      transition: border-color 0.15s;

      .material-symbols-outlined { font-size: 18px; color: var(--outline); }

      input {
        flex: 1;
        border: none;
        background: transparent;
        outline: none;
        font-size: 14px;
        font-family: var(--font-body);
        color: var(--on-surface);
        &::placeholder { color: var(--outline-variant); }
      }

      &:focus-within {
        border-color: var(--primary-container);
      }
    }

    .remember-check {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      color: var(--on-surface-variant);
      margin-bottom: 24px;
      cursor: pointer;
      input { accent-color: var(--primary); }
    }

    .login-btn {
      width: 100%;
      height: 46px;
      background: linear-gradient(135deg, var(--primary), var(--primary-container));
      color: white;
      border: none;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 600;
      font-family: var(--font-body);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      transition: opacity 0.15s;
      &:hover { opacity: 0.9; }
      &:disabled { opacity: 0.6; cursor: not-allowed; }
      .material-symbols-outlined { font-size: 18px; }
    }

    .sso-section {
      margin-top: 24px;
      text-align: center;
    }

    .sso-label {
      font-size: 12px;
      color: var(--outline);
      display: block;
      margin-bottom: 12px;
    }

    .sso-buttons {
      display: flex;
      gap: 12px;
    }

    .sso-btn {
      flex: 1;
      height: 40px;
      border: 1px solid var(--outline-variant);
      background: transparent;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 500;
      color: var(--on-surface-variant);
      cursor: pointer;
      font-family: var(--font-body);
      transition: background 0.15s;
      &:hover { background: var(--surface-low); }
    }

    .onboard-link {
      margin-top: 24px;
      font-size: 13px;
      color: var(--on-surface-variant);
      text-align: center;
      a { color: var(--secondary); cursor: pointer; &:hover { text-decoration: underline; } }
    }

    .login-footer {
      display: flex;
      gap: 24px;
      margin-top: auto;
      padding-top: 40px;
      a { font-size: 12px; color: var(--outline); cursor: pointer; &:hover { text-decoration: underline; } }
    }
  `],
})
export class LoginComponent {
  email = '';
  password = '';
  loading = false;

  constructor(private auth: AuthService) {}

  login(): void {
    this.loading = true;
    this.auth.login(this.email, this.password);
    setTimeout(() => { this.loading = false; }, 2000);
  }
}
