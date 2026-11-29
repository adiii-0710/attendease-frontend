import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from './auth/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatToolbarModule, MatButtonModule],
  template: `
    <mat-toolbar class="topbar">
      <a class="brand" routerLink="/dashboard" aria-label="AttendEase home">
        <span class="brand-mark" aria-hidden="true">A</span>
        <span>AttendEase</span>
      </a>
      @if (auth.currentUser(); as user) {
        <nav class="primary-nav" aria-label="Main navigation">
          <a routerLink="/dashboard" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Overview</a>
          @if (user.role === 'STUDENT') {
            <a routerLink="/attendance" routerLinkActive="active">Attendance</a>
            <a routerLink="/calculator" routerLinkActive="active">Calculator</a>
            <a routerLink="/tasks" routerLinkActive="active">Tasks</a>
          }
          @if (user.role === 'FACULTY') {
            <a routerLink="/faculty/attendance" routerLinkActive="active">Attendance</a>
          }
          @if (user.role === 'ADMIN') {
            <a routerLink="/admin" routerLinkActive="active">Manage</a>
          }
        </nav>
        <span class="toolbar-spacer"></span>
        <span class="user-label">{{ user.name }} <span class="role-tag">{{ user.role }}</span></span>
        <button mat-button type="button" (click)="logout()">Sign out</button>
      } @else {
        <span class="toolbar-spacer"></span>
        <span class="phase-label">Student Attendance &amp; Academic Tracker</span>
      }
    </mat-toolbar>
    <main class="main-shell"><router-outlet /></main>
  `,
  styleUrl: './app.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  logout(): void {
    this.auth.logout();
    void this.router.navigate(['/login']);
  }
}
