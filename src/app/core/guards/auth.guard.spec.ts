import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { authGuard, roleGuard } from './auth.guard';
import { AuthService } from '../services/auth.service';

describe('Auth & Role Guards', () => {
  let authService: AuthService;
  let router: Router;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideRouter([])]
    });
    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  it('should redirect unauthenticated user to /login', () => {
    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, { url: '/my-bookings' } as RouterStateSnapshot)
    );
    expect(result instanceof UrlTree).toBeTrue();
    expect(router.serializeUrl(result as UrlTree)).toContain('/login');
  });

  it('should block CUSTOMER from accessing ADMIN route', () => {
    sessionStorage.setItem('bb_jwt_token', 'tok');
    sessionStorage.setItem('bb_user_profile', JSON.stringify({
      id: '1', fullName: 'Cust', email: 'c@b.com', phone: '9876543210', role: 'CUSTOMER', status: 'ACTIVE', demo: true
    }));
    // Re-create service with stored session
    const guardFn = roleGuard(['ADMIN']);
    const result = TestBed.runInInjectionContext(() =>
      guardFn({} as ActivatedRouteSnapshot, { url: '/admin' } as RouterStateSnapshot)
    );
    expect(result instanceof UrlTree).toBeTrue();
    expect(authService).toBeTruthy();
  });
});
