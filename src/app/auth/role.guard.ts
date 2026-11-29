import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';
import { UserRole } from '../core/models';

export function roleGuard(allowedRoles?: UserRole[]): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const user = auth.currentUser();
    if (!user || !auth.token) return router.createUrlTree(['/login']);
    if (allowedRoles && !allowedRoles.includes(user.role)) return router.createUrlTree(['/dashboard']);
    return true;
  };
}
