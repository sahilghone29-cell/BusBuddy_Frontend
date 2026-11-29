import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { RegisterComponent } from './register.component';

describe('RegisterComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegisterComponent],
      providers: [provideHttpClient(), provideRouter([])]
    }).compileComponents();
  });

  it('should invalidate short password and invalid phone number', () => {
    const fixture = TestBed.createComponent(RegisterComponent);
    const comp = fixture.componentInstance;
    comp.form.patchValue({
      fullName: 'Sahil Ghone',
      email: 'sahil@example.com',
      phone: '123',
      password: '12'
    });
    expect(comp.form.invalid).toBeTrue();

    comp.form.patchValue({
      phone: '+919820010003',
      password: 'Password@123'
    });
    expect(comp.form.valid).toBeTrue();
  });
});
