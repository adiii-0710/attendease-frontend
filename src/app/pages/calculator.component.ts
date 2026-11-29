import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

@Component({
  standalone: true,
  selector: 'app-calculator',
  imports: [ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule],
  template: `
    <header class="page-header"><div><p class="eyebrow">ATTENDANCE TOOL</p><h1 class="page-title">Attendance target calculator</h1><p class="page-subtitle">Estimate how many more classes you need to attend to reach a target.</p></div></header>
    <section class="content-grid">
      <mat-card appearance="outlined" class="surface-card span-6">
        <form [formGroup]="form" (ngSubmit)="calculate()">
          <div class="field-row">
            <mat-form-field appearance="outline"><mat-label>Classes attended</mat-label><input matInput type="number" min="0" step="1" formControlName="attended" /></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>Total recorded classes</mat-label><input matInput type="number" min="0" step="1" formControlName="total" /></mat-form-field>
          </div>
          <mat-form-field appearance="outline" class="full-width"><mat-label>Target percentage</mat-label><input matInput type="number" min="0.1" max="100" step="0.1" formControlName="target" /><span matTextSuffix>%</span>
            @if (form.controls.target.hasError('min') || form.controls.target.hasError('max')) { <mat-error>Choose a target above 0% and at or below 100%.</mat-error> }
          </mat-form-field>
          @if (error) { <p class="feedback error" role="alert">{{ error }}</p> }
          <button mat-flat-button color="primary" type="submit">Calculate</button>
        </form>
      </mat-card>
      <section class="surface-card span-6 result-card" aria-live="polite">
        <p class="eyebrow">YOUR ESTIMATE</p>
        @if (result === null) { <h2>Enter your counts</h2><p class="page-subtitle">The current percentage and class estimate will appear here.</p> }
        @else {
          <h2>Current attendance: {{ currentPercent }}</h2>
          @if (result === 'unreachable') { <p class="result-number">No finite number</p><p class="page-subtitle">With your current absences, a 100% target cannot be reached by adding a finite number of classes.</p> }
          @else { <p class="result-number">{{ result }} <span>{{ result === 1 ? 'class' : 'classes' }}</span></p><p class="page-subtitle">Assuming you attend every additional class, this is the minimum needed to reach {{ targetValue }}%.</p> }
        }
      </section>
    </section>
    <p class="assumption-note">Assumption: each additional class is attended. This calculator does not infer a timetable or predict future absences.</p>
  `,
  styles: [`.eyebrow{margin:0 0 8px;color:#5264be;font-size:10px;font-weight:750;letter-spacing:.12em}.surface-card{height:100%;box-sizing:border-box}.result-card h2{margin:0;font-size:20px}.result-number{margin:18px 0 8px;font-size:50px;font-weight:760;letter-spacing:-.06em}.result-number span{font-size:16px;font-weight:600;letter-spacing:0;color:#748096}.assumption-note{margin-top:18px;color:#778297;font-size:12px}.full-width{width:100%}`],
})
export class CalculatorComponent {
  private readonly fb = inject(FormBuilder);
  readonly form = this.fb.nonNullable.group({ attended: [0, [Validators.required, Validators.min(0)]], total: [0, [Validators.required, Validators.min(0)]], target: [75, [Validators.required, Validators.min(0.1), Validators.max(100)]] });
  result: number | 'unreachable' | null = null;
  currentPercent = '—';
  targetValue = 75;
  error = '';

  calculate(): void {
    this.error = '';
    this.result = null;
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const { attended, total, target } = this.form.getRawValue();
    if (!Number.isInteger(attended) || !Number.isInteger(total) || attended < 0 || total < 0 || attended > total) {
      this.error = 'Counts must be whole numbers, and attended classes cannot exceed total classes.';
      return;
    }
    if (!Number.isFinite(target) || target <= 0 || target > 100) { this.error = 'Target must be above 0% and at or below 100%.'; return; }
    this.targetValue = target;
    this.currentPercent = total === 0 ? 'No recorded classes' : `${(attended / total * 100).toFixed(1)}%`;
    if (total === 0) { this.result = 1; return; }
    if (attended / total * 100 >= target) { this.result = 0; return; }
    if (target === 100) { this.result = 'unreachable'; return; }
    const needed = Math.ceil((target * total - 100 * attended) / (100 - target));
    this.result = Math.max(0, needed);
  }
}
