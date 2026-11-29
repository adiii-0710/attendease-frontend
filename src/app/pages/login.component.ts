import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { finalize } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { ApiError } from '../core/models';

@Component({
  standalone: true,
  selector: 'app-login',
  imports: [ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule],
  template: `
    <section class="login-wrap">
      <div class="login-copy">
        <p class="eyebrow">ATTENDANCE, MADE CLEAR</p>
        <h1>One steady view of your academic day.</h1>
        <p>Sign in to review attendance, record a class register, or manage your course setup.</p>
      </div>
      <mat-card appearance="outlined" class="login-card">
        <mat-card-header><mat-card-title>Welcome back</mat-card-title><mat-card-subtitle>Use your AttendEase account</mat-card-subtitle></mat-card-header>
        <mat-card-content>
          @if (error) { <p class="feedback error" role="alert">{{ error }}</p> }
          <form [formGroup]="form" (ngSubmit)="submit()">
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Email</mat-label><input matInput type="email" autocomplete="username" formControlName="email" />
              @if (form.controls.email.hasError('email')) { <mat-error>Enter a valid email address.</mat-error> }
              @if (form.controls.email.hasError('required')) { <mat-error>Email is required.</mat-error> }
            </mat-form-field>
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Password</mat-label><input matInput type="password" autocomplete="current-password" formControlName="password" />
              @if (form.controls.password.hasError('required')) { <mat-error>Password is required.</mat-error> }
            </mat-form-field>
            <button mat-flat-button color="primary" class="full-width submit-button" type="submit" [disabled]="loading">
              {{ loading ? 'Signing in…' : 'Sign in' }}
            </button>
          </form>
        </mat-card-content>
      </mat-card>
    </section>
  `,
  styles: [`
    .login-wrap { display: grid; grid-template-columns: 1fr minmax(320px, 430px); align-items: center; gap: clamp(36px, 8vw, 110px); min-height: min(72vh, 680px); }
    .login-copy { max-width: 610px; }
    .eyebrow { color: #5264be; font-size: 11px; font-weight: 750; letter-spacing: .12em; }
    h1 { margin: 12px 0 18px; font-size: clamp(38px, 5.7vw, 66px); line-height: 1.03; letter-spacing: -.055em; }
    .login-copy > p:last-child { max-width: 480px; color: #6d788d; font-size: 17px; line-height: 1.65; }
    .login-card { padding: 24px; border-radius: 18px; }
    mat-card-title { font-size: 22px; }
    mat-card-subtitle { margin-top: 5px; }
    mat-card-content { padding-top: 20px; }
    .full-width { width: 100%; }
    .submit-button { height: 46px; margin-top: 2px; }
    @media (max-width: 760px) { .login-wrap { grid-template-columns: 1fr; align-content: start; gap: 24px; padding-top: 28px; } h1 { max-width: 520px; } }
  `],
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly changeDetector = inject(ChangeDetectorRef);
  readonly form = this.fb.nonNullable.group({ email: ['', [Validators.required, Validators.email]], password: ['', Validators.required] });
  loading = false;
  error = '';

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading = true;
    this.error = '';
    const { email, password } = this.form.getRawValue();
    this.auth.login(email, password).pipe(finalize(() => { this.loading = false; this.changeDetector.markForCheck(); })).subscribe({
      next: () => void this.router.navigate(['/dashboard']),
      error: (response: { error?: ApiError }) => { this.error = response.error?.message ?? 'Could not sign in. Check your connection and try again.'; this.changeDetector.markForCheck(); },
    });
  }
}
