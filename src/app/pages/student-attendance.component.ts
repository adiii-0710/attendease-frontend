import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatCardModule } from '@angular/material/card';
import { ApiService } from '../core/api.service';
import { ApiError, AttendanceHistoryItem, AttendanceSummary } from '../core/models';

@Component({
  standalone: true,
  selector: 'app-student-attendance',
  imports: [MatFormFieldModule, MatSelectModule, MatCardModule],
  template: `
    <header class="page-header"><div><p class="eyebrow">ATTENDANCE</p><h1 class="page-title">Your attendance history</h1><p class="page-subtitle">PRESENT and LATE count as attended. Only saved registers appear here.</p></div>
      <mat-form-field appearance="outline" class="subject-filter"><mat-label>Subject</mat-label><mat-select [value]="selectedSubject" (selectionChange)="selectSubject($event.value)"><mat-option value="">All subjects</mat-option>@for (subject of summary?.subjects ?? []; track subject.subjectId) { <mat-option [value]="subject.subjectId">{{ subject.subjectCode }} · {{ subject.subjectName }}</mat-option> }</mat-select></mat-form-field>
    </header>
    @if (error) { <p class="feedback error" role="alert">{{ error }}</p> }
    @if (loading) { <p role="status" class="page-subtitle">Loading attendance…</p> }
    @if (summary && !loading) {
      <section class="content-grid">
        <article class="stat-card span-4"><p class="stat-label">Attendance</p><p class="stat-value">{{ percent(summary.percentage) }}</p></article>
        <article class="stat-card span-4"><p class="stat-label">Attended</p><p class="stat-value">{{ summary.attended }} <small>/ {{ summary.total }}</small></p></article>
        <article class="stat-card span-4"><p class="stat-label">Late</p><p class="stat-value">{{ lateCount }}</p><p class="stat-hint">Late counts as attended.</p></article>
        <section class="surface-card span-12"><h2>Session history</h2>
          @if (history.length) { <div class="table-scroll"><table class="data-table"><thead><tr><th>Date</th><th>Subject</th><th>Status</th></tr></thead><tbody>
            @for (item of history; track item.sessionId) { <tr><td>{{ item.sessionDate }}</td><td>{{ item.subjectCode }} · {{ item.subjectName }}</td><td><span class="status-chip" [class.good]="item.status === 'PRESENT'" [class.warn]="item.status === 'LATE'" [class.bad]="item.status === 'ABSENT'">{{ item.status }}</span></td></tr> }
          </tbody></table></div> } @else { <p class="empty-state">No attendance records match this view.</p> }
        </section>
      </section>
    }
  `,
  styles: [`.eyebrow { margin: 0 0 8px; color: #5264be; font-size: 10px; font-weight: 750; letter-spacing: .12em; }.subject-filter { min-width: 220px; }.surface-card h2 { margin-top: 0; }small { color: #8791a2; font-size: 14px; font-weight: 500; }@media(max-width:700px){.subject-filter{width:100%;}}`],
})
export class StudentAttendanceComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  summary: AttendanceSummary | null = null;
  history: AttendanceHistoryItem[] = [];
  selectedSubject = '';
  loading = true;
  error = '';

  ngOnInit(): void { this.load(); }
  get lateCount(): number { return this.summary?.subjects.reduce((sum, subject) => sum + subject.late, 0) ?? 0; }
  percent(value: number | null): string { return value === null ? '—' : `${value.toFixed(1)}%`; }

  selectSubject(subjectId: string): void { this.selectedSubject = subjectId; this.load(); }

  private load(): void {
    this.loading = true;
    this.error = '';
    const subjectId = this.selectedSubject || undefined;
    this.api.attendance(subjectId).subscribe({ next: value => { this.summary = value; this.loading = false; this.changeDetector.markForCheck(); }, error: error => this.fail(error) });
    this.api.attendanceHistory(subjectId).subscribe({ next: value => { this.history = value; this.changeDetector.markForCheck(); }, error: error => this.fail(error) });
  }

  private fail(response: { error?: ApiError }): void { this.error = response.error?.message ?? 'Attendance could not be loaded.'; this.loading = false; this.changeDetector.markForCheck(); }
}
