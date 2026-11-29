import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { forkJoin } from 'rxjs';
import { ApiService } from '../core/api.service';
import { ApiError, Relationship, SubjectView, UserRole, UserView } from '../core/models';

@Component({
  standalone: true,
  selector: 'app-admin-workspace',
  imports: [ReactiveFormsModule, MatButtonModule, MatCardModule, MatCheckboxModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatTabsModule],
  template: `
    <header class="page-header"><div><p class="eyebrow">ADMINISTRATION</p><h1 class="page-title">Manage AttendEase</h1><p class="page-subtitle">Update accounts and subjects, then connect faculty and students to the right classes.</p></div></header>
    @if (message) { <p class="feedback success" role="status">{{ message }}</p> }
    @if (error) { <p class="feedback error" role="alert">{{ error }}</p> }
    @if (loading) { <p class="page-subtitle" role="status">Loading administration data…</p> }
    <mat-tab-group animationDuration="0ms">
      <mat-tab label="Users">
        <section class="tab-content content-grid">
          <mat-card appearance="outlined" class="surface-card span-4">
            <h2>{{ editingUserId ? 'Edit account' : 'Create account' }}</h2>
            <form [formGroup]="userForm" (ngSubmit)="saveUser()">
              <mat-form-field appearance="outline" class="full-width"><mat-label>Name</mat-label><input matInput maxlength="120" formControlName="name" /></mat-form-field>
              <mat-form-field appearance="outline" class="full-width"><mat-label>Email</mat-label><input matInput type="email" maxlength="254" formControlName="email" /></mat-form-field>
              @if (!editingUserId) {
                <mat-form-field appearance="outline" class="full-width"><mat-label>Initial password</mat-label><input matInput type="password" formControlName="initialPassword" /><mat-hint>At least 12 characters</mat-hint></mat-form-field>
                <mat-form-field appearance="outline" class="full-width"><mat-label>Role</mat-label><mat-select formControlName="role"><mat-option value="STUDENT">Student</mat-option><mat-option value="FACULTY">Faculty</mat-option><mat-option value="ADMIN">Admin</mat-option></mat-select></mat-form-field>
              }
              <mat-checkbox formControlName="active">Account active</mat-checkbox>
              <div class="form-actions"><button mat-flat-button color="primary" type="submit" [disabled]="saving">{{ saving ? 'Saving…' : (editingUserId ? 'Save account' : 'Create account') }}</button>@if (editingUserId) { <button mat-button type="button" (click)="newUser()">Cancel</button> }</div>
            </form>
          </mat-card>
          <section class="surface-card span-8"><h2>Accounts <span class="count">{{ users.length }}</span></h2>
            @if (users.length) { <div class="table-scroll"><table class="data-table"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th></th></tr></thead><tbody>
              @for (user of users; track user.id) { <tr><td>{{ user.name }}</td><td>{{ user.email }}</td><td>{{ user.role }}</td><td><span class="status-chip" [class.good]="user.active" [class.bad]="!user.active">{{ user.active ? 'Active' : 'Inactive' }}</span></td><td><button mat-button type="button" (click)="editUser(user)">Edit</button></td></tr> }
            </tbody></table></div> } @else { <p class="empty-state">No accounts yet.</p> }
          </section>
        </section>
      </mat-tab>
      <mat-tab label="Subjects">
        <section class="tab-content content-grid">
          <mat-card appearance="outlined" class="surface-card span-4"><h2>{{ editingSubjectId ? 'Edit subject' : 'Create subject' }}</h2>
            <form [formGroup]="subjectForm" (ngSubmit)="saveSubject()">
              <mat-form-field appearance="outline" class="full-width"><mat-label>Subject name</mat-label><input matInput maxlength="120" formControlName="name" /></mat-form-field>
              <mat-form-field appearance="outline" class="full-width"><mat-label>Subject code</mat-label><input matInput maxlength="24" formControlName="subjectCode" /></mat-form-field>
              <mat-form-field appearance="outline" class="full-width"><mat-label>Description</mat-label><textarea matInput rows="3" maxlength="1000" formControlName="description"></textarea></mat-form-field>
              <mat-checkbox formControlName="active">Subject active</mat-checkbox>
              <div class="form-actions"><button mat-flat-button color="primary" type="submit" [disabled]="saving">{{ editingSubjectId ? 'Save changes' : 'Create subject' }}</button>@if (editingSubjectId) { <button mat-button type="button" (click)="newSubject()">Cancel</button> }</div>
            </form>
          </mat-card>
          <section class="surface-card span-8"><h2>Subjects <span class="count">{{ subjects.length }}</span></h2>
            @if (subjects.length) { <div class="table-scroll"><table class="data-table"><thead><tr><th>Code</th><th>Name</th><th>Status</th><th></th></tr></thead><tbody>
              @for (subject of subjects; track subject.id) { <tr><td>{{ subject.subjectCode }}</td><td>{{ subject.name }}</td><td>{{ subject.active ? 'Active' : 'Inactive' }}</td><td><button mat-button type="button" (click)="editSubject(subject)">Edit</button></td></tr> }
            </tbody></table></div> } @else { <p class="empty-state">No subjects yet.</p> }
          </section>
        </section>
      </mat-tab>
      <mat-tab label="Faculty assignments">
        <section class="tab-content content-grid">
          <mat-card appearance="outlined" class="surface-card span-4"><h2>Assign a faculty member</h2>
            <form [formGroup]="assignmentForm" (ngSubmit)="createAssignment()">
              <mat-form-field appearance="outline" class="full-width"><mat-label>Faculty</mat-label><mat-select formControlName="userId">@for (user of facultyUsers; track user.id) { <mat-option [value]="user.id">{{ user.name }} · {{ user.email }}</mat-option> }</mat-select></mat-form-field>
              <mat-form-field appearance="outline" class="full-width"><mat-label>Subject</mat-label><mat-select formControlName="subjectId">@for (subject of subjects; track subject.id) { <mat-option [value]="subject.id">{{ subject.subjectCode }} · {{ subject.name }}</mat-option> }</mat-select></mat-form-field>
              <button mat-flat-button color="primary" type="submit" [disabled]="saving">Assign faculty</button>
            </form>
          </mat-card>
          <section class="surface-card span-8"><h2>Current assignments <span class="count">{{ assignments.length }}</span></h2>
            @if (assignments.length) { <div class="table-scroll"><table class="data-table"><thead><tr><th>Faculty</th><th>Subject</th><th></th></tr></thead><tbody>
              @for (item of assignments; track item.id) { <tr><td>{{ item.userName }}</td><td>{{ item.subjectCode }} · {{ item.subjectName }}</td><td><button mat-button color="warn" type="button" (click)="removeAssignment(item)">Remove</button></td></tr> }
            </tbody></table></div> } @else { <p class="empty-state">No faculty assignments yet.</p> }
          </section>
        </section>
      </mat-tab>
      <mat-tab label="Student enrollments">
        <section class="tab-content content-grid">
          <mat-card appearance="outlined" class="surface-card span-4"><h2>Enroll a student</h2>
            <form [formGroup]="enrollmentForm" (ngSubmit)="createEnrollment()">
              <mat-form-field appearance="outline" class="full-width"><mat-label>Student</mat-label><mat-select formControlName="userId">@for (user of studentUsers; track user.id) { <mat-option [value]="user.id">{{ user.name }} · {{ user.email }}</mat-option> }</mat-select></mat-form-field>
              <mat-form-field appearance="outline" class="full-width"><mat-label>Subject</mat-label><mat-select formControlName="subjectId">@for (subject of subjects; track subject.id) { <mat-option [value]="subject.id">{{ subject.subjectCode }} · {{ subject.name }}</mat-option> }</mat-select></mat-form-field>
              <button mat-flat-button color="primary" type="submit" [disabled]="saving">Enroll student</button>
            </form>
          </mat-card>
          <section class="surface-card span-8"><h2>Current enrollments <span class="count">{{ enrollments.length }}</span></h2>
            @if (enrollments.length) { <div class="table-scroll"><table class="data-table"><thead><tr><th>Student</th><th>Subject</th><th></th></tr></thead><tbody>
              @for (item of enrollments; track item.id) { <tr><td>{{ item.userName }}</td><td>{{ item.subjectCode }} · {{ item.subjectName }}</td><td><button mat-button color="warn" type="button" (click)="removeEnrollment(item)">Remove</button></td></tr> }
            </tbody></table></div> } @else { <p class="empty-state">No student enrollments yet.</p> }
          </section>
        </section>
      </mat-tab>
    </mat-tab-group>
  `,
  styles: [`
    .eyebrow{margin:0 0 8px;color:#5264be;font-size:10px;font-weight:750;letter-spacing:.12em}.tab-content{padding-top:22px}.surface-card h2{margin:0 0 15px;font-size:16px}.full-width{width:100%}.form-actions{display:flex;align-items:center;gap:8px;margin-top:14px}.count{margin-left:5px;color:#8a94a5;font-size:12px;font-weight:500}.mat-mdc-checkbox{display:block;margin:2px 0 12px}
  `],
})
export class AdminWorkspaceComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly changeDetector = inject(ChangeDetectorRef);
  readonly userForm = this.fb.nonNullable.group({ name: ['', Validators.required], email: ['', [Validators.required, Validators.email]], initialPassword: ['', Validators.minLength(12)], role: ['STUDENT' as UserRole, Validators.required], active: [true] });
  readonly subjectForm = this.fb.nonNullable.group({ name: ['', Validators.required], subjectCode: ['', Validators.required], description: [''], active: [true] });
  readonly assignmentForm = this.fb.nonNullable.group({ userId: ['', Validators.required], subjectId: ['', Validators.required] });
  readonly enrollmentForm = this.fb.nonNullable.group({ userId: ['', Validators.required], subjectId: ['', Validators.required] });
  users: UserView[] = [];
  subjects: SubjectView[] = [];
  assignments: Relationship[] = [];
  enrollments: Relationship[] = [];
  loading = true;
  saving = false;
  error = '';
  message = '';
  editingUserId: string | null = null;
  editingSubjectId: string | null = null;

  ngOnInit(): void { this.refresh(); }
  get facultyUsers(): UserView[] { return this.users.filter(user => user.role === 'FACULTY'); }
  get studentUsers(): UserView[] { return this.users.filter(user => user.role === 'STUDENT'); }

  newUser(): void { this.editingUserId = null; this.userForm.reset({ name: '', email: '', initialPassword: '', role: 'STUDENT', active: true }); }
  editUser(user: UserView): void { this.editingUserId = user.id; this.userForm.reset({ name: user.name, email: user.email, initialPassword: '', role: user.role, active: user.active }); }
  saveUser(): void {
    this.prepareSave();
    if (this.userForm.invalid) { this.userForm.markAllAsTouched(); return; }
    const value = this.userForm.getRawValue();
    if (!this.editingUserId && value.initialPassword.length < 12) { this.error = 'Initial password must be at least 12 characters.'; return; }
    this.saving = true;
    const request = this.editingUserId
      ? this.api.updateUser(this.editingUserId, { name: value.name, email: value.email, active: value.active })
      : this.api.createUser({ name: value.name, email: value.email, initialPassword: value.initialPassword, role: value.role, active: value.active });
    request.subscribe({ next: () => { this.message = this.editingUserId ? 'Account updated.' : 'Account created.'; this.newUser(); this.refresh(); this.saving = false; this.changeDetector.markForCheck(); }, error: response => this.fail(response) });
  }

  newSubject(): void { this.editingSubjectId = null; this.subjectForm.reset({ name: '', subjectCode: '', description: '', active: true }); }
  editSubject(subject: SubjectView): void { this.editingSubjectId = subject.id; this.subjectForm.reset({ name: subject.name, subjectCode: subject.subjectCode, description: subject.description ?? '', active: subject.active }); }
  saveSubject(): void {
    this.prepareSave();
    if (this.subjectForm.invalid) { this.subjectForm.markAllAsTouched(); return; }
    this.saving = true;
    this.api.saveSubject(this.editingSubjectId, this.subjectForm.getRawValue()).subscribe({
      next: () => { this.message = this.editingSubjectId ? 'Subject updated.' : 'Subject created.'; this.newSubject(); this.refresh(); this.saving = false; this.changeDetector.markForCheck(); }, error: response => this.fail(response),
    });
  }

  createAssignment(): void {
    this.prepareSave(); if (this.assignmentForm.invalid) { this.assignmentForm.markAllAsTouched(); return; }
    const value = this.assignmentForm.getRawValue(); this.saving = true;
    this.api.assignFaculty(value.userId, value.subjectId).subscribe({ next: () => { this.message = 'Faculty assigned.'; this.assignmentForm.reset({ userId: '', subjectId: '' }); this.refresh(); this.saving = false; this.changeDetector.markForCheck(); }, error: response => this.fail(response) });
  }
  createEnrollment(): void {
    this.prepareSave(); if (this.enrollmentForm.invalid) { this.enrollmentForm.markAllAsTouched(); return; }
    const value = this.enrollmentForm.getRawValue(); this.saving = true;
    this.api.enrollStudent(value.userId, value.subjectId).subscribe({ next: () => { this.message = 'Student enrolled.'; this.enrollmentForm.reset({ userId: '', subjectId: '' }); this.refresh(); this.saving = false; this.changeDetector.markForCheck(); }, error: response => this.fail(response) });
  }

  removeAssignment(item: Relationship): void {
    if (!window.confirm(`Remove ${item.userName} from ${item.subjectCode}?`)) return;
    this.api.removeAssignment(item.id).subscribe({ next: () => { this.message = 'Faculty assignment removed.'; this.refresh(); this.changeDetector.markForCheck(); }, error: response => this.fail(response) });
  }
  removeEnrollment(item: Relationship): void {
    if (!window.confirm(`Remove ${item.userName} from ${item.subjectCode}?`)) return;
    this.api.removeEnrollment(item.id).subscribe({ next: () => { this.message = 'Student enrollment removed.'; this.refresh(); this.changeDetector.markForCheck(); }, error: response => this.fail(response) });
  }

  private refresh(): void {
    this.loading = true;
    forkJoin({ users: this.api.users(), subjects: this.api.subjects(), assignments: this.api.assignments(), enrollments: this.api.enrollments() }).subscribe({
      next: data => { this.users = data.users; this.subjects = data.subjects; this.assignments = data.assignments; this.enrollments = data.enrollments; this.loading = false; this.changeDetector.markForCheck(); },
      error: response => { this.fail(response); this.loading = false; },
    });
  }
  private prepareSave(): void { this.error = ''; this.message = ''; }
  private fail(response: { error?: ApiError }): void { this.error = response.error?.message ?? 'The requested change could not be saved.'; this.saving = false; this.changeDetector.markForCheck(); }
}
