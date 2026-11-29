import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { forkJoin } from 'rxjs';
import { ApiService } from '../core/api.service';
import { ApiError, AttendanceSession, AttendanceStatus, FacultyRecord, SubjectView, UserView } from '../core/models';

interface RegisterRow extends UserView { status: AttendanceStatus; }

function localCalendarDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

@Component({
  standalone: true,
  selector: 'app-faculty-attendance',
  imports: [ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <header class="page-header"><div><p class="eyebrow">FACULTY REGISTER</p><h1 class="page-title">Record attendance</h1><p class="page-subtitle">Choose an assigned subject and session, then submit one status for every enrolled student.</p></div></header>
    @if (message) { <p class="feedback success" role="status">{{ message }}</p> }
    @if (error) { <p class="feedback error" role="alert">{{ error }}</p> }
    <section class="content-grid">
      <mat-card appearance="outlined" class="surface-card span-4">
        <h2>1. Choose a subject</h2>
        <mat-form-field appearance="outline" class="full-width"><mat-label>Assigned subject</mat-label><mat-select [value]="selectedSubject" (selectionChange)="chooseSubject($event.value)"><mat-option value="">Select subject</mat-option>@for (subject of subjects; track subject.id) { <mat-option [value]="subject.id">{{ subject.subjectCode }} · {{ subject.name }}</mat-option> }</mat-select></mat-form-field>
        @if (selectedSubject) {
          <h2 class="section-title">2. Create a session</h2>
          <form [formGroup]="sessionForm" (ngSubmit)="createSession()">
            <mat-form-field appearance="outline" class="full-width"><mat-label>Session date</mat-label><input matInput type="date" formControlName="sessionDate" />@if (sessionForm.controls.sessionDate.hasError('required')) { <mat-error>Date is required.</mat-error> }</mat-form-field>
            <mat-form-field appearance="outline" class="full-width"><mat-label>Note (optional)</mat-label><input matInput maxlength="500" formControlName="note" /></mat-form-field>
            <button mat-flat-button color="primary" type="submit" [disabled]="creating">{{ creating ? 'Creating…' : 'Create session' }}</button>
          </form>
          <h2 class="section-title">Existing sessions</h2>
          @if (sessions.length) { <mat-form-field appearance="outline" class="full-width"><mat-label>Session</mat-label><mat-select [value]="selectedSession" (selectionChange)="chooseSession($event.value)">@for (session of sessions; track session.id) { <mat-option [value]="session.id">{{ session.sessionDate }} · {{ session.note || 'Class register' }}</mat-option> }</mat-select></mat-form-field> }
          @else { <p class="small-note">No sessions for this subject yet.</p> }
        }
      </mat-card>
      <section class="surface-card span-8">
        <div class="register-heading"><div><h2>3. Mark the class register</h2><p class="small-note">LATE counts as attended. Saving updates the complete roster.</p></div>
          <button mat-flat-button color="primary" type="button" [disabled]="!selectedSession || !register.length || saving" (click)="saveRegister()">{{ saving ? 'Saving…' : 'Save attendance' }}</button>
        </div>
        @if (loading) { <p class="page-subtitle">Loading class data…</p> }
        @else if (!selectedSubject) { <p class="empty-state">Select a subject assigned to your account.</p> }
        @else if (!register.length) { <p class="empty-state">No students are enrolled in this subject yet.</p> }
        @else {
          <div class="table-scroll"><table class="data-table"><thead><tr><th>Student</th><th>Email</th><th>Status</th></tr></thead><tbody>
            @for (row of register; track row.id) { <tr><td>{{ row.name }}</td><td>{{ row.email }}</td><td><select class="status-select" [value]="row.status" (change)="setStatus(row.id, $any($event.target).value)"><option value="PRESENT">Present</option><option value="ABSENT">Absent</option><option value="LATE">Late</option></select></td></tr> }
          </tbody></table></div>
        }
      </section>
    </section>
  `,
  styles: [`
    .eyebrow{margin:0 0 8px;color:#5264be;font-size:10px;font-weight:750;letter-spacing:.12em}.surface-card h2{margin:0 0 15px;font-size:16px}.section-title{margin-top:24px!important}.full-width{width:100%}.small-note{color:#788397;font-size:12px;line-height:1.5}.register-heading{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;margin-bottom:15px}.register-heading h2{margin-bottom:6px}.register-heading p{margin:0}.status-select{min-width:120px;padding:8px 10px;border:1px solid #d9deea;border-radius:8px;background:#fff;color:#303a4e;font:inherit;font-size:12px}@media(max-width:760px){.register-heading{flex-direction:column}}
  `],
})
export class FacultyAttendanceComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly changeDetector = inject(ChangeDetectorRef);
  readonly sessionForm = this.fb.nonNullable.group({ sessionDate: [localCalendarDate(), Validators.required], note: [''] });
  subjects: SubjectView[] = [];
  students: UserView[] = [];
  sessions: AttendanceSession[] = [];
  register: RegisterRow[] = [];
  selectedSubject = '';
  selectedSession = '';
  loading = true;
  creating = false;
  saving = false;
  error = '';
  message = '';

  ngOnInit(): void {
    this.api.facultySubjects().subscribe({ next: items => { this.subjects = items; this.loading = false; this.changeDetector.markForCheck(); }, error: response => { this.fail(response); this.loading = false; } });
  }

  chooseSubject(subjectId: string): void {
    this.selectedSubject = subjectId;
    this.selectedSession = '';
    this.sessions = [];
    this.students = [];
    this.register = [];
    this.message = '';
    this.error = '';
    if (!subjectId) return;
    this.loading = true;
    forkJoin({ students: this.api.studentsForSubject(subjectId), sessions: this.api.sessionsForSubject(subjectId) }).subscribe({
      next: result => {
        this.students = result.students;
        this.sessions = result.sessions;
        this.loading = false;
        if (this.sessions.length) this.chooseSession(this.sessions[0].id);
        else this.buildRegister([]);
        this.changeDetector.markForCheck();
      }, error: response => { this.fail(response); this.loading = false; },
    });
  }

  chooseSession(sessionId: string): void {
    this.selectedSession = sessionId;
    this.message = '';
    this.error = '';
    if (!sessionId) { this.buildRegister([]); return; }
    this.loading = true;
    this.api.sessionRecords(sessionId).subscribe({ next: rows => { this.buildRegister(rows); this.loading = false; this.changeDetector.markForCheck(); }, error: response => { this.fail(response); this.loading = false; } });
  }

  createSession(): void {
    if (this.sessionForm.invalid || !this.selectedSubject) { this.sessionForm.markAllAsTouched(); return; }
    this.creating = true;
    this.error = '';
    const value = this.sessionForm.getRawValue();
    this.api.createSession(this.selectedSubject, value.sessionDate, value.note).subscribe({
      next: session => {
        this.sessions = [session, ...this.sessions].sort((a, b) => b.sessionDate.localeCompare(a.sessionDate));
        this.selectedSession = session.id;
        this.buildRegister([]);
        this.message = 'Session created. Mark and save the full roster to record attendance.';
        this.creating = false;
        this.changeDetector.markForCheck();
      }, error: response => { this.fail(response); this.creating = false; },
    });
  }

  setStatus(studentId: string, status: AttendanceStatus): void {
    this.register = this.register.map(row => row.id === studentId ? { ...row, status } : row);
  }

  saveRegister(): void {
    if (!this.selectedSession || !this.register.length) return;
    this.saving = true;
    this.error = '';
    this.api.saveAttendance(this.selectedSession, this.register.map(({ id, status }) => ({ studentId: id, status }))).subscribe({
      next: rows => { this.buildRegister(rows); this.message = 'Attendance saved for every enrolled student.'; this.saving = false; this.changeDetector.markForCheck(); },
      error: response => { this.fail(response); this.saving = false; },
    });
  }

  private buildRegister(records: FacultyRecord[]): void {
    const statusByStudent = new Map(records.map(record => [record.studentId, record.status]));
    this.register = this.students.map(person => ({ ...person, status: statusByStudent.get(person.id) ?? 'PRESENT' }));
  }

  private fail(response: { error?: ApiError }): void { this.error = response.error?.message ?? 'The attendance data could not be loaded.'; this.changeDetector.markForCheck(); }
}
