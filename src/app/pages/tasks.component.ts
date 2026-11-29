import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { finalize } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AcademicTask, ApiError, TaskStatus } from '../core/models';

type TaskFilter = 'ALL' | 'PENDING' | 'COMPLETED' | 'OVERDUE';

@Component({
  standalone: true,
  selector: 'app-tasks',
  imports: [DatePipe, ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <header class="page-header"><div><p class="eyebrow">ACADEMIC PLANNER</p><h1 class="page-title">Your tasks</h1><p class="page-subtitle">Keep deadlines close and mark work complete as you finish.</p></div><button mat-flat-button color="primary" type="button" (click)="newTask()">New task</button></header>
    @if (message) { <p class="feedback success" role="status">{{ message }}</p> }
    @if (error) { <p class="feedback error" role="alert">{{ error }}</p> }
    <section class="content-grid">
      <mat-card appearance="outlined" class="surface-card span-4 editor">
        <h2>{{ editingId ? 'Edit task' : 'Add a task' }}</h2>
        <form [formGroup]="form" (ngSubmit)="save()">
          <mat-form-field appearance="outline" class="full-width"><mat-label>Title</mat-label><input matInput maxlength="160" formControlName="title" />@if (form.controls.title.hasError('required')) { <mat-error>Title is required.</mat-error> }</mat-form-field>
          <mat-form-field appearance="outline" class="full-width"><mat-label>Description</mat-label><textarea matInput rows="3" maxlength="2000" formControlName="description"></textarea></mat-form-field>
          <mat-form-field appearance="outline" class="full-width"><mat-label>Due date</mat-label><input matInput type="date" formControlName="dueDate" />@if (form.controls.dueDate.hasError('required')) { <mat-error>Due date is required.</mat-error> }</mat-form-field>
          @if (editingId) { <mat-form-field appearance="outline" class="full-width"><mat-label>Status</mat-label><mat-select formControlName="status"><mat-option value="PENDING">Pending</mat-option><mat-option value="COMPLETED">Completed</mat-option></mat-select></mat-form-field> }
          <div class="form-actions"><button mat-flat-button color="primary" type="submit" [disabled]="saving">{{ saving ? 'Saving…' : (editingId ? 'Save changes' : 'Create task') }}</button>@if (editingId) { <button mat-button type="button" (click)="newTask()">Cancel</button> }</div>
        </form>
      </mat-card>
      <section class="surface-card span-8">
        <div class="filter-row" aria-label="Task filters">
          @for (filter of filters; track filter) { <button mat-button type="button" [class.selected-filter]="activeFilter === filter" (click)="setFilter(filter)">{{ filterLabel(filter) }}</button> }
        </div>
        @if (loading) { <p class="page-subtitle">Loading tasks…</p> }
        @else if (taskList.length) {
          <div class="task-stack">@for (task of taskList; track task.id) {
            <article class="task-row">
              <div class="task-copy"><div class="task-heading"><h3>{{ task.title }}</h3><span class="status-chip" [class.good]="task.status === 'COMPLETED'" [class.bad]="task.overdue">{{ task.overdue ? 'OVERDUE' : task.status }}</span></div>
                @if (task.description) { <p>{{ task.description }}</p> }
                <time>Due {{ task.dueDate | date:'mediumDate' }}</time>
              </div>
              <div class="task-actions"><button mat-button type="button" (click)="edit(task)">Edit</button>@if (task.status === 'PENDING') { <button mat-button type="button" (click)="complete(task)">Complete</button> }<button mat-button color="warn" type="button" (click)="remove(task)">Delete</button></div>
            </article>
          }</div>
        } @else { <p class="empty-state">No tasks in this view. Add a task to get started.</p> }
      </section>
    </section>
  `,
  styles: [`
    .eyebrow{margin:0 0 8px;color:#5264be;font-size:10px;font-weight:750;letter-spacing:.12em}.editor h2{margin:0 0 18px;font-size:17px}.full-width{width:100%}.form-actions{display:flex;align-items:center;gap:8px}.filter-row{display:flex;flex-wrap:wrap;gap:3px;margin:-7px 0 10px}.selected-filter{color:#3547aa;background:#eef1ff}.task-stack{display:flex;flex-direction:column}.task-row{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:17px 0;border-bottom:1px solid #edf0f5}.task-row:last-child{border-bottom:0}.task-copy{min-width:0}.task-heading{display:flex;align-items:center;gap:9px}.task-heading h3{margin:0;font-size:14px}.task-copy p{margin:7px 0;color:#758095;font-size:12px}.task-copy time{color:#8992a3;font-size:11px}.task-actions{display:flex;align-items:center;gap:1px;flex-wrap:wrap;justify-content:flex-end}@media(max-width:760px){.task-row{align-items:flex-start;flex-direction:column}.task-actions{justify-content:flex-start}}
  `],
})
export class TasksComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly changeDetector = inject(ChangeDetectorRef);
  readonly filters: TaskFilter[] = ['ALL', 'PENDING', 'COMPLETED', 'OVERDUE'];
  readonly form = this.fb.nonNullable.group({ title: ['', [Validators.required, Validators.maxLength(160)]], description: ['', Validators.maxLength(2000)], dueDate: ['', Validators.required], status: ['PENDING' as TaskStatus, Validators.required] });
  taskList: AcademicTask[] = [];
  activeFilter: TaskFilter = 'ALL';
  editingId: string | null = null;
  loading = true;
  saving = false;
  error = '';
  message = '';

  ngOnInit(): void { this.load(); }

  setFilter(filter: TaskFilter): void { this.activeFilter = filter; this.load(); }
  filterLabel(filter: TaskFilter): string { return filter === 'ALL' ? 'All' : filter.charAt(0) + filter.slice(1).toLowerCase(); }

  newTask(): void {
    this.editingId = null;
    this.form.reset({ title: '', description: '', dueDate: '', status: 'PENDING' });
  }

  edit(task: AcademicTask): void {
    this.editingId = task.id;
    this.form.reset({ title: task.title, description: task.description ?? '', dueDate: task.dueDate, status: task.status });
    this.message = '';
  }

  save(): void {
    this.error = '';
    this.message = '';
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving = true;
    const value = this.form.getRawValue();
    const request = this.editingId
      ? this.api.updateTask(this.editingId, value)
      : this.api.createTask({ title: value.title, description: value.description, dueDate: value.dueDate });
    request.pipe(finalize(() => { this.saving = false; this.changeDetector.markForCheck(); })).subscribe({
      next: () => { this.message = this.editingId ? 'Task updated.' : 'Task created.'; this.newTask(); this.load(); this.changeDetector.markForCheck(); },
      error: response => { this.error = this.apiMessage(response); this.changeDetector.markForCheck(); },
    });
  }

  complete(task: AcademicTask): void {
    this.api.updateTask(task.id, { title: task.title, description: task.description ?? '', dueDate: task.dueDate, status: 'COMPLETED' })
      .subscribe({ next: () => { this.message = 'Task marked complete.'; this.load(); this.changeDetector.markForCheck(); }, error: response => { this.error = this.apiMessage(response); this.changeDetector.markForCheck(); } });
  }

  remove(task: AcademicTask): void {
    if (!window.confirm(`Delete “${task.title}”?`)) return;
    this.api.deleteTask(task.id).subscribe({ next: () => { this.message = 'Task deleted.'; this.load(); this.changeDetector.markForCheck(); }, error: response => { this.error = this.apiMessage(response); this.changeDetector.markForCheck(); } });
  }

  private load(): void {
    this.loading = true;
    let status: TaskStatus | undefined;
    let overdue: boolean | undefined;
    if (this.activeFilter === 'PENDING' || this.activeFilter === 'COMPLETED') status = this.activeFilter;
    if (this.activeFilter === 'OVERDUE') overdue = true;
    this.api.tasks(status, overdue).subscribe({ next: items => { this.taskList = items; this.loading = false; this.changeDetector.markForCheck(); }, error: response => { this.error = this.apiMessage(response); this.loading = false; this.changeDetector.markForCheck(); } });
  }

  private apiMessage(response: { error?: ApiError }): string { return response.error?.message ?? 'The task could not be saved.'; }
}
