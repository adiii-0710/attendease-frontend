import { Routes } from '@angular/router';
import { roleGuard } from './auth/role.guard';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./pages/login.component').then(m => m.LoginComponent) },
  { path: 'dashboard', canActivate: [roleGuard()], loadComponent: () => import('./pages/dashboard.component').then(m => m.DashboardComponent) },
  { path: 'attendance', canActivate: [roleGuard(['STUDENT'])], loadComponent: () => import('./pages/student-attendance.component').then(m => m.StudentAttendanceComponent) },
  { path: 'calculator', canActivate: [roleGuard(['STUDENT'])], loadComponent: () => import('./pages/calculator.component').then(m => m.CalculatorComponent) },
  { path: 'tasks', canActivate: [roleGuard(['STUDENT'])], loadComponent: () => import('./pages/tasks.component').then(m => m.TasksComponent) },
  { path: 'faculty/attendance', canActivate: [roleGuard(['FACULTY'])], loadComponent: () => import('./pages/faculty-attendance.component').then(m => m.FacultyAttendanceComponent) },
  { path: 'admin', canActivate: [roleGuard(['ADMIN'])], loadComponent: () => import('./pages/admin-workspace.component').then(m => m.AdminWorkspaceComponent) },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: '**', redirectTo: 'dashboard' },
];
