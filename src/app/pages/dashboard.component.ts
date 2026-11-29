import { AfterViewInit, ChangeDetectorRef, Component, ElementRef, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { RouterLink } from '@angular/router';
import { Chart, registerables } from 'chart.js';
import { ApiService } from '../core/api.service';
import { AdminDashboard, ApiError, FacultyDashboardSubject, StudentDashboard } from '../core/models';
import { AuthService } from '../auth/auth.service';

Chart.register(...registerables);

@Component({
  standalone: true,
  selector: 'app-dashboard',
  imports: [MatCardModule, RouterLink],
  template: `
    @if (loading) { <p class="page-subtitle" role="status">Loading your dashboard…</p> }
    @if (error) { <p class="feedback error" role="alert">{{ error }}</p> }

    @if (role === 'STUDENT' && student; as data) {
      <header class="page-header"><div><p class="eyebrow">STUDENT OVERVIEW</p><h1 class="page-title">Good to see you, {{ auth.currentUser()?.name }}.</h1><p class="page-subtitle">Your attendance is calculated from recorded class registers.</p></div></header>
      <section class="content-grid">
        <article class="stat-card span-4"><p class="stat-label">Enrolled subjects</p><p class="stat-value">{{ data.subjectCount }}</p><p class="stat-hint">Current subject enrollments</p></article>
        <article class="stat-card span-4"><p class="stat-label">Overall attendance</p><p class="stat-value">{{ percent(data.percentage) }}</p><p class="stat-hint">{{ data.attended }} attended from {{ data.total }} recorded sessions</p></article>
        <article class="stat-card span-4"><p class="stat-label">Overdue tasks</p><p class="stat-value" [class.overdue-value]="data.overdueTaskCount > 0">{{ data.overdueTaskCount }}</p><p class="stat-hint"><a routerLink="/tasks">Review your task list</a></p></article>
        <section class="surface-card span-8"><h2>Subject attendance</h2>
          @if (data.subjects.length) { <div class="chart-wrap"><canvas #attendanceChart aria-label="Subject attendance chart"></canvas></div> }
          @else { <p class="empty-state">No attendance has been recorded for your subjects yet.</p> }
        </section>
        <section class="surface-card span-4"><h2>Upcoming tasks</h2>
          @if (data.upcomingTasks.length) { <ul class="task-list">@for (task of data.upcomingTasks; track task.id) { <li><span>{{ task.title }}</span><time>{{ task.dueDate }}</time></li> }</ul> }
          @else { <p class="empty-state">No upcoming tasks. <a routerLink="/tasks">Add one</a></p> }
          <p class="quick-links"><a routerLink="/attendance">Attendance history</a><a routerLink="/calculator">Target calculator</a></p>
        </section>
      </section>
    }

    @if (role === 'FACULTY') {
      <header class="page-header"><div><p class="eyebrow">FACULTY OVERVIEW</p><h1 class="page-title">Your assigned subjects</h1><p class="page-subtitle">Review class rosters and recent register activity.</p></div><a class="primary-link" routerLink="/faculty/attendance">Open attendance register</a></header>
      @if (facultySubjects.length) { <section class="content-grid">@for (subject of facultySubjects; track subject.id) { <article class="surface-card span-4 subject-tile"><p class="eyebrow">{{ subject.subjectCode }}</p><h2>{{ subject.name }}</h2><p class="subject-meta">{{ subject.enrolledStudents }} enrolled · {{ subject.sessions }} sessions</p><a routerLink="/faculty/attendance">Manage register →</a></article> }</section> }
      @else if (!loading) { <p class="empty-state">No subjects have been assigned to your account yet.</p> }
    }

    @if (role === 'ADMIN' && admin; as summary) {
      <header class="page-header"><div><p class="eyebrow">ADMIN OVERVIEW</p><h1 class="page-title">Course setup at a glance</h1><p class="page-subtitle">Account and course totals from the application database.</p></div><a class="primary-link" routerLink="/admin">Manage AttendEase</a></header>
      <section class="content-grid">
        <article class="stat-card span-4"><p class="stat-label">Active accounts</p><p class="stat-value">{{ summary.activeUserCount }} <small>/ {{ summary.userCount }}</small></p></article>
        <article class="stat-card span-4"><p class="stat-label">Active subjects</p><p class="stat-value">{{ summary.activeSubjectCount }} <small>/ {{ summary.subjectCount }}</small></p></article>
        <article class="stat-card span-4"><p class="stat-label">Student enrollments</p><p class="stat-value">{{ summary.enrollmentCount }}</p></article>
        <article class="stat-card span-4"><p class="stat-label">Faculty assignments</p><p class="stat-value">{{ summary.facultyAssignmentCount }}</p></article>
      </section>
    }
  `,
  styles: [`
    .eyebrow { margin: 0 0 9px; color: #5264be; font-size: 10px; font-weight: 750; letter-spacing: .12em; }
    .chart-wrap { height: 270px; position: relative; }
    .task-list { list-style: none; margin: 0; padding: 0; }
    .task-list li { display: flex; justify-content: space-between; gap: 8px; padding: 12px 0; border-bottom: 1px solid #edf0f5; font-size: 13px; }
    .task-list time { color: #778297; font-size: 11px; white-space: nowrap; }
    .quick-links { display: flex; flex-direction: column; gap: 9px; margin: 20px 0 0; font-size: 12px; }
    .overdue-value { color: #b34141; }
    .subject-tile h2 { margin: 0 0 10px; }
    .subject-meta { color: #758095; font-size: 12px; }
    .primary-link { display: inline-flex; padding: 11px 15px; border-radius: 9px; color: #fff; background: #3949ab; text-decoration: none; font-size: 13px; font-weight: 650; }
    small { color: #8791a2; font-size: 14px; font-weight: 500; }
    a { color: #4254b4; }
  `],
})
export class DashboardComponent implements OnInit, AfterViewInit, OnDestroy {
  private chartCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('attendanceChart') set attendanceChart(ref: ElementRef<HTMLCanvasElement> | undefined) {
    this.chartCanvas = ref;
    if (ref) this.drawChart();
  }
  readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  readonly role = this.auth.currentUser()?.role;
  student: StudentDashboard | null = null;
  facultySubjects: FacultyDashboardSubject[] = [];
  admin: AdminDashboard | null = null;
  loading = true;
  error = '';
  private viewReady = false;
  private chart?: Chart;

  ngOnInit(): void {
    if (this.role === 'STUDENT') this.api.studentDashboard().subscribe({ next: data => { this.student = data; this.drawChart(); this.loading = false; this.changeDetector.markForCheck(); }, error: error => this.fail(error) });
    else if (this.role === 'FACULTY') this.api.facultyDashboard().subscribe({ next: data => { this.facultySubjects = data; this.loading = false; this.changeDetector.markForCheck(); }, error: error => this.fail(error) });
    else if (this.role === 'ADMIN') this.api.adminDashboard().subscribe({ next: data => { this.admin = data; this.loading = false; this.changeDetector.markForCheck(); }, error: error => this.fail(error) });
    else this.loading = false;
  }

  ngAfterViewInit(): void { this.viewReady = true; this.drawChart(); }
  ngOnDestroy(): void { this.chart?.destroy(); }
  percent(value: number | null): string { return value === null ? '—' : `${value.toFixed(1)}%`; }

  private drawChart(): void {
    if (!this.viewReady || !this.chartCanvas || !this.student?.subjects.length) return;
    this.chart?.destroy();
    this.chart = new Chart(this.chartCanvas.nativeElement, {
      type: 'bar',
      data: {
        labels: this.student.subjects.map(subject => subject.subjectCode),
        datasets: [{ label: 'Attendance %', data: this.student.subjects.map(subject => subject.percentage ?? 0),
          backgroundColor: '#7180d5', borderRadius: 8, maxBarThickness: 42 }],
      },
      options: { responsive: true, maintainAspectRatio: false, scales: { y: { min: 0, max: 100, ticks: { callback: value => `${value}%` } } }, plugins: { legend: { display: false } } },
    });
  }

  private fail(response: { error?: ApiError }): void {
    this.error = response.error?.message ?? 'Could not load this dashboard.';
    this.loading = false;
    this.changeDetector.markForCheck();
  }
}
