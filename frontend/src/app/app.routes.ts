import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./features/login/login.component').then(m => m.LoginComponent) },
  {
    path: '',
    loadComponent: () => import('./layout/shell/shell.component').then(m => m.ShellComponent),
    canActivate: [authGuard],
    children: [
      { path: 'dashboard', loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent) },
      { path: 'retention-review', loadComponent: () => import('./features/retention-review/retention-review.component').then(m => m.RetentionReviewComponent) },
      { path: 'exceptions', loadComponent: () => import('./features/exceptions/exceptions.component').then(m => m.ExceptionsComponent) },
      { path: 'policies', loadComponent: () => import('./features/policy-explorer/policy-explorer.component').then(m => m.PolicyExplorerComponent) },
      { path: 'ai-assistant', loadComponent: () => import('./features/ai-copilot/ai-copilot.component').then(m => m.AiCopilotComponent) },
      { path: 'intake-scan', loadComponent: () => import('./features/intake-scan/intake-scan.component').then(m => m.IntakeScanComponent) },
      { path: 'record/:id', loadComponent: () => import('./features/record-details/record-details.component').then(m => m.RecordDetailsComponent) },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ],
  },
  { path: '**', redirectTo: 'login' },
];
