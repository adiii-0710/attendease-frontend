import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { ApiService } from '../core/api.service';
import { LoginResponse, UserView } from '../core/models';

const TOKEN_KEY = 'attendease.token';
const USER_KEY = 'attendease.user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly currentUserState = signal<UserView | null>(this.readUser());
  readonly currentUser = this.currentUserState.asReadonly();

  get token(): string | null { return sessionStorage.getItem(TOKEN_KEY); }

  login(email: string, password: string): Observable<LoginResponse> {
    return this.api.login(email, password).pipe(tap(response => {
      sessionStorage.setItem(TOKEN_KEY, response.token);
      sessionStorage.setItem(USER_KEY, JSON.stringify(response.user));
      this.currentUserState.set(response.user);
    }));
  }

  logout(): void {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    this.currentUserState.set(null);
  }

  private readUser(): UserView | null {
    try {
      const raw = sessionStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) as UserView : null;
    } catch {
      return null;
    }
  }
}
