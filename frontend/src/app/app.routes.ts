import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { AssistantComponent } from './pages/assistant.component';
import { DashboardComponent } from './pages/dashboard.component';
import { DevScriptComponent } from './pages/dev-script.component';
import { LoginComponent } from './pages/login.component';
import { RegisterComponent } from './pages/register.component';
import { WorkflowComponent } from './pages/workflow.component';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },
  { path: 'assistant/:token', component: AssistantComponent },
  { path: 'workflow', component: WorkflowComponent },
  { path: 'dev-script', component: DevScriptComponent },
  { path: '**', redirectTo: 'login' },
];
