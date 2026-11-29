import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('should store JWT and user role upon successful login', () => {
    service.login('admin@busbuddy.demo', 'Admin@123').subscribe((res) => {
      expect(res.success).toBeTrue();
    });

    const req = httpMock.expectOne('/api/auth/login');
    expect(req.request.method).toBe('POST');
    req.flush({
      success: true,
      message: 'Login successful',
      timestamp: new Date().toISOString(),
      data: {
        token: 'jwt-demo-token',
        tokenType: 'Bearer',
        expiresInMs: 86400000,
        user: {
          id: 'u1',
          fullName: 'Demo Admin',
          email: 'admin@busbuddy.demo',
          phone: '9820010001',
          role: 'ADMIN',
          status: 'ACTIVE',
          demo: true
        }
      }
    });

    expect(service.isLoggedIn()).toBeTrue();
    expect(service.isAdmin()).toBeTrue();
    expect(service.getToken()).toBe('jwt-demo-token');
  });
});
