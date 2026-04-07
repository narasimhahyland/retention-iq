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
      <div class="bg-layer">
        <div class="bg-gradient"></div>
        <img class="bg-photo" src="https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1920&q=80" alt="" />
        <div class="bg-radial"></div>
      </div>

      <div class="content-grid">
        <div class="left-panel">
          <div class="brand">
            <div class="brand-icon">
              <span class="material-symbols-outlined" style="font-variation-settings: 'FILL' 1">security</span>
            </div>
            <span class="brand-name">RetentionIQ</span>
          </div>

          <div class="hero-text">
            <h1>Make enterprise content audit-ready automatically</h1>
            <p class="subtitle">
              The Digital Archivist for the modern legal firm. Leverage AI to classify, retain,
              and secure global records with architectural precision.
            </p>
          </div>

          <div class="badges">
            <div class="badge">
              <span class="material-symbols-outlined badge-icon">verified_user</span>
              <span class="badge-text">ISO 27001 Certified</span>
            </div>
            <div class="badge">
              <span class="material-symbols-outlined badge-icon">smart_toy</span>
              <span class="badge-text">AI Policy Enforcement</span>
            </div>
          </div>

          <div class="stats">
            <div class="stat">
              <div class="stat-value">99.9%</div>
              <div class="stat-label">Accuracy</div>
            </div>
            <div class="stat">
              <div class="stat-value">40%</div>
              <div class="stat-label">Risk Reduction</div>
            </div>
            <div class="stat">
              <div class="stat-value">2M+</div>
              <div class="stat-label">Records Daily</div>
            </div>
          </div>
        </div>

        <div class="right-panel">
          <div class="glass-card">
            <div class="card-header">
              <h2>Enterprise Access</h2>
              <p>Please authenticate to access the workbench</p>
            </div>

            <div class="form-fields">
              <div class="field">
                <label for="login-email">Work Email</label>
                <div class="input-wrap">
                  <input
                    id="login-email"
                    type="email"
                    [(ngModel)]="email"
                    placeholder="name&#64;enterprise.com"
                    (keyup.enter)="login()"
                  />
                  <span class="material-symbols-outlined field-icon">alternate_email</span>
                </div>
              </div>

              <div class="field">
                <div class="label-row">
                  <label for="login-password">Security Key</label>
                  <a class="forgot-link" (click)="forgotAccess()">Forgot Access?</a>
                </div>
                <div class="input-wrap">
                  <input
                    id="login-password"
                    type="password"
                    [(ngModel)]="password"
                    placeholder="••••••••"
                    (keyup.enter)="login()"
                  />
                  <span class="material-symbols-outlined field-icon">lock</span>
                </div>
              </div>

              <div class="remember-row">
                <input id="remember-ws" type="checkbox" />
                <label for="remember-ws">Remember this workstation for 30 days</label>
              </div>

              <button class="submit-btn" (click)="login()" [disabled]="loading">
                <div class="btn-gradient-overlay"></div>
                <span class="btn-content">
                  {{ loading ? 'Authenticating...' : 'Sign In to RetentionIQ' }}
                  <span class="material-symbols-outlined btn-arrow" *ngIf="!loading">arrow_forward</span>
                </span>
              </button>

              <div class="sso-divider">
                <span class="divider-line"></span>
                <span class="divider-text">Enterprise SSO</span>
                <span class="divider-line"></span>
              </div>

              <div class="sso-buttons">
                <button type="button" class="sso-btn" (click)="ssoLogin('azure')">
                  <svg class="ms-logo" width="16" height="16" viewBox="0 0 21 21">
                    <rect x="1" y="1" width="9" height="9" fill="#f25022"/>
                    <rect x="11" y="1" width="9" height="9" fill="#7fba00"/>
                    <rect x="1" y="11" width="9" height="9" fill="#00a4ef"/>
                    <rect x="11" y="11" width="9" height="9" fill="#ffb900"/>
                  </svg>
                  <span>Azure AD</span>
                </button>
                <button type="button" class="sso-btn" (click)="ssoLogin('okta')">
                  <span class="material-symbols-outlined">shield_with_house</span>
                  <span>Okta</span>
                </button>
              </div>
            </div>

            <p class="onboard-text">
              New to RetentionIQ? <a href="mailto:admin@retentioniq.com?subject=Enterprise%20Onboarding%20Request">Request Enterprise Onboarding</a>
            </p>
          </div>
        </div>
      </div>

      <footer class="page-footer">
        <div class="footer-links">
          <a href="#" (click)="$event.preventDefault()">Security Architecture</a>
          <a href="#" (click)="$event.preventDefault()">Privacy Policy</a>
          <a href="#" (click)="$event.preventDefault()">Terms of Engagement</a>
        </div>
        <div class="footer-copyright">© 2026 RetentionIQ Enterprise Systems. All Rights Reserved.</div>
      </footer>
    </div>
  `,
  styles: [`
    $primary: #000000;
    $primary-container: #111c2d;
    $on-primary: #ffffff;
    $on-primary-container: #79849a;
    $surface: #f7f9fb;
    $surface-container-low: #f2f4f6;
    $surface-container-lowest: #ffffff;
    $surface-container: #eceef0;
    $surface-tint: #545f73;
    $on-surface: #191c1e;
    $on-surface-variant: #45464d;
    $outline: #76777d;
    $outline-variant: #c6c6cd;
    $secondary: #505f76;
    $on-secondary-container: #54647a;
    $on-secondary-fixed-variant: #38485d;
    $background: #f7f9fb;

    $font-headline: 'Manrope', sans-serif;
    $font-body: 'Inter', sans-serif;

    :host {
      display: block;
    }

    .login-page {
      position: relative;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      background: $surface-container-low;
      font-family: $font-body;
      color: $on-surface;
    }

    .bg-layer {
      position: absolute;
      inset: 0;
      z-index: 0;
    }

    .bg-gradient {
      position: absolute;
      inset: 0;
      background: linear-gradient(to bottom right, rgba($primary-container, 0.2), transparent);
      mix-blend-mode: multiply;
    }

    .bg-photo {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      opacity: 0.4;
    }

    .bg-radial {
      position: absolute;
      inset: 0;
      background: radial-gradient(ellipse at center, transparent 0%, rgba($background, 0.9) 100%);
    }

    .content-grid {
      position: relative;
      z-index: 10;
      width: 100%;
      max-width: 80rem;
      padding: 0 1.5rem;
      display: grid;
      grid-template-columns: 1fr;
      gap: 4rem;
      align-items: center;

      @media (min-width: 1024px) {
        padding: 0 2rem;
        grid-template-columns: 1fr 1fr;
      }
    }

    .left-panel {
      max-width: 36rem;

      > * + * {
        margin-top: 2rem;
      }
    }

    .brand {
      display: inline-flex;
      align-items: center;
      gap: 0.75rem;
    }

    .brand-icon {
      width: 2.5rem;
      height: 2.5rem;
      background: $primary;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 0.75rem;

      .material-symbols-outlined {
        color: white;
        font-size: 20px;
      }
    }

    .brand-name {
      font-family: $font-headline;
      font-weight: 800;
      font-size: 1.5rem;
      letter-spacing: -0.025em;
      color: $primary;
    }

    .hero-text {
      > * + * {
        margin-top: 1.5rem;
      }

      h1 {
        font-family: $font-headline;
        font-weight: 800;
        font-size: 3rem;
        color: $primary;
        line-height: 1.1;
        letter-spacing: -0.025em;
        margin: 0;

        @media (min-width: 1024px) {
          font-size: 3.75rem;
        }
      }

      .subtitle {
        font-size: 1.25rem;
        color: $on-secondary-container;
        line-height: 1.625;
        font-weight: 500;
        margin: 0;
      }
    }

    .badges {
      display: flex;
      flex-wrap: wrap;
      gap: 1rem;
      padding-top: 1rem;
    }

    .badge {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      background: $surface-container-lowest;
      padding: 0.5rem 1rem;
      border-radius: 9999px;
      border: 1px solid rgba($outline-variant, 0.2);
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);

      .badge-icon {
        color: $surface-tint;
        font-size: 18px;
      }

      .badge-text {
        font-size: 0.875rem;
        font-weight: 600;
        color: $secondary;
      }
    }

    .stats {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 1.5rem;
      padding-top: 2rem;
      border-top: 1px solid rgba($outline-variant, 0.2);
    }

    .stat-value {
      font-family: $font-headline;
      font-size: 1.875rem;
      font-weight: 700;
      color: $primary;
    }

    .stat-label {
      font-size: 0.75rem;
      font-weight: 600;
      color: $on-primary-container;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .right-panel {
      display: flex;
      justify-content: center;

      @media (min-width: 1024px) {
        justify-content: flex-end;
      }
    }

    .glass-card {
      width: 100%;
      max-width: 28rem;
      background: rgba(255, 255, 255, 0.85);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      padding: 2.5rem;
      border-radius: 2rem;
      box-shadow:
        0 25px 50px -12px rgba(0, 0, 0, 0.25),
        0 0 0 1px rgba($primary, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.4);
    }

    .card-header {
      margin-bottom: 2.5rem;
      text-align: center;

      h2 {
        font-family: $font-headline;
        font-size: 1.5rem;
        font-weight: 700;
        color: $primary;
        margin: 0 0 0.5rem;
      }

      p {
        color: $on-surface-variant;
        font-weight: 500;
        margin: 0;
        font-size: 1rem;
      }
    }

    .form-fields {
      > * + * {
        margin-top: 1.5rem;
      }
    }

    .field {
      label {
        display: block;
        font-size: 0.875rem;
        font-weight: 700;
        color: $primary;
        padding: 0 0.25rem;
        margin-bottom: 0.5rem;
      }
    }

    .label-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0 0.25rem;
      margin-bottom: 0.5rem;

      label {
        margin-bottom: 0;
        padding: 0;
      }
    }

    .forgot-link {
      font-size: 0.75rem;
      font-weight: 700;
      color: $on-secondary-container;
      cursor: pointer;
      text-decoration: none;
      transition: color 0.2s;

      &:hover {
        color: $primary;
      }
    }

    .input-wrap {
      position: relative;

      input {
        width: 100%;
        padding: 1rem;
        padding-right: 3rem;
        background: rgba(255, 255, 255, 0.5);
        border: 1px solid rgba($outline-variant, 0.3);
        border-radius: 0.75rem;
        outline: none;
        transition: all 0.2s;
        font-family: $font-body;
        font-size: 0.875rem;
        color: $on-surface;
        box-sizing: border-box;

        &::placeholder {
          color: $outline;
        }

        &:focus {
          box-shadow: 0 0 0 2px $primary;
          border-color: transparent;
        }
      }

      .field-icon {
        position: absolute;
        right: 1rem;
        top: 50%;
        transform: translateY(-50%);
        color: $outline;
        pointer-events: none;
      }
    }

    .remember-row {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.5rem 0.25rem;

      input[type="checkbox"] {
        width: 1.25rem;
        height: 1.25rem;
        border-radius: 0.25rem;
        accent-color: $primary;
        cursor: pointer;
        flex-shrink: 0;
      }

      label {
        font-size: 0.875rem;
        font-weight: 500;
        color: $on-surface-variant;
        cursor: pointer;
      }
    }

    .submit-btn {
      width: 100%;
      position: relative;
      overflow: hidden;
      background: $primary;
      color: $on-primary;
      padding: 1rem;
      border-radius: 0.75rem;
      border: none;
      font-weight: 700;
      font-size: 1.125rem;
      font-family: $font-body;
      cursor: pointer;
      box-shadow: 0 10px 15px -3px rgba($primary, 0.2);
      transition: transform 0.15s;

      &:hover {
        transform: scale(1.02);

        .btn-gradient-overlay {
          opacity: 1;
        }
      }

      &:active {
        transform: scale(0.98);
      }

      &:disabled {
        opacity: 0.6;
        cursor: not-allowed;
        transform: none;
      }
    }

    .btn-gradient-overlay {
      position: absolute;
      inset: 0;
      background: linear-gradient(to right, $primary, $primary-container);
      opacity: 0;
      transition: opacity 0.2s;
    }

    .btn-content {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;

      .btn-arrow {
        font-size: 20px;
      }
    }

    .sso-divider {
      display: flex;
      align-items: center;
      padding: 1rem 0;

      .divider-line {
        flex: 1;
        height: 1px;
        background: rgba($outline-variant, 0.2);
        display: block;
      }

      .divider-text {
        flex-shrink: 0;
        margin: 0 1rem;
        font-size: 0.75rem;
        font-weight: 700;
        color: $outline;
        text-transform: uppercase;
        letter-spacing: 0.1em;
      }
    }

    .sso-buttons {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
    }

    .sso-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      padding: 0.75rem;
      border: 1px solid rgba($outline-variant, 0.3);
      border-radius: 0.75rem;
      background: white;
      cursor: pointer;
      transition: background 0.15s;
      font-family: $font-body;

      .material-symbols-outlined {
        font-size: 18px;
      }

      .ms-logo {
        width: 1rem;
        height: 1rem;
        flex-shrink: 0;
      }

      span:last-child {
        font-size: 0.875rem;
        font-weight: 700;
        color: $primary;
      }

      &:hover {
        background: $surface-container;
      }
    }

    .onboard-text {
      margin: 2rem 0 0;
      text-align: center;
      font-size: 0.875rem;
      color: $on-surface-variant;
      font-weight: 500;

      a {
        color: $primary;
        font-weight: 700;
        cursor: pointer;
        text-decoration: none;

        &:hover {
          text-decoration: underline;
        }
      }
    }

    .page-footer {
      position: absolute;
      bottom: 2rem;
      left: 2rem;
      right: 2rem;
      display: flex;
      flex-direction: column;
      align-items: center;
      z-index: 20;
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      font-weight: 700;
      color: rgba($on-secondary-fixed-variant, 0.6);

      @media (min-width: 768px) {
        flex-direction: row;
        justify-content: space-between;
      }
    }

    .footer-links {
      display: flex;
      gap: 2rem;
      margin-bottom: 1rem;

      @media (min-width: 768px) {
        margin-bottom: 0;
      }

      a {
        color: inherit;
        text-decoration: none;
        cursor: pointer;
        transition: color 0.2s;

        &:hover {
          color: $primary;
        }
      }
    }

    .footer-copyright {
      color: inherit;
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

  forgotAccess(): void {
    alert('Please contact your IT administrator or email admin@retentioniq.com to reset your security key.');
  }

  ssoLogin(provider: string): void {
    this.loading = true;
    this.auth.login(`sso-${provider}@company.com`, 'sso-token');
    setTimeout(() => { this.loading = false; }, 2000);
  }
}
