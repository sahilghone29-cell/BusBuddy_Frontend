import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent),
    title: 'BusBuddy — Travel & Bus Business Management'
  },
  {
    path: 'search',
    loadComponent: () => import('./features/trips/trip-search.component').then((m) => m.TripSearchComponent),
    title: 'Search Buses | BusBuddy'
  },
  {
    path: 'trips/:id/seats',
    loadComponent: () => import('./features/booking/seat-selection.component').then((m) => m.SeatSelectionComponent),
    title: 'Select Seats | BusBuddy'
  },
  {
    path: 'passenger-details',
    canActivate: [authGuard],
    loadComponent: () => import('./features/booking/passenger-details.component').then((m) => m.PassengerDetailsComponent),
    title: 'Passenger Details | BusBuddy'
  },
  {
    path: 'booking-confirmation/:id',
    canActivate: [authGuard],
    loadComponent: () => import('./features/booking/booking-confirmation.component').then((m) => m.BookingConfirmationComponent),
    title: 'Ticket Confirmation | BusBuddy'
  },
  {
    path: 'my-bookings',
    canActivate: [authGuard],
    loadComponent: () => import('./features/customer/my-bookings.component').then((m) => m.MyBookingsComponent),
    title: 'My Bookings | BusBuddy'
  },
  {
    path: 'about',
    loadComponent: () => import('./features/pages/about.component').then((m) => m.AboutComponent),
    title: 'About Us | BusBuddy'
  },
  {
    path: 'contact',
    loadComponent: () => import('./features/pages/contact.component').then((m) => m.ContactComponent),
    title: 'Contact Us | BusBuddy'
  },
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login.component').then((m) => m.LoginComponent),
    title: 'Sign In | BusBuddy'
  },
  {
    path: 'register',
    loadComponent: () => import('./features/auth/register.component').then((m) => m.RegisterComponent),
    title: 'Register | BusBuddy'
  },
  {
    path: 'forgot-password',
    loadComponent: () => import('./features/auth/forgot-password.component').then((m) => m.ForgotPasswordComponent),
    title: 'Reset Password | BusBuddy'
  },
  {
    path: 'admin',
    canActivate: [roleGuard(['ADMIN'])],
    children: [
      {
        path: '',
        loadComponent: () => import('./features/admin/admin-dashboard.component').then((m) => m.AdminDashboardComponent),
        title: 'Admin Dashboard | BusBuddy'
      },
      {
        path: 'buses',
        loadComponent: () => import('./features/admin/bus-management.component').then((m) => m.BusManagementComponent),
        title: 'Bus Management | BusBuddy'
      },
      {
        path: 'routes',
        loadComponent: () => import('./features/admin/route-management.component').then((m) => m.RouteManagementComponent),
        title: 'Route Management | BusBuddy'
      },
      {
        path: 'trips',
        loadComponent: () => import('./features/admin/trip-management.component').then((m) => m.TripManagementComponent),
        title: 'Trip Scheduling | BusBuddy'
      },
      {
        path: 'customers',
        loadComponent: () => import('./features/admin/customer-management.component').then((m) => m.CustomerManagementComponent),
        title: 'Customers | BusBuddy'
      },
      {
        path: 'bookings',
        loadComponent: () => import('./features/admin/booking-management.component').then((m) => m.BookingManagementComponent),
        title: 'Booking Management | BusBuddy'
      },
      {
        path: 'reports',
        loadComponent: () => import('./features/reports/reports.component').then((m) => m.ReportsComponent),
        title: 'Reports & CSV | BusBuddy'
      }
    ]
  },
  {
    path: 'staff',
    canActivate: [roleGuard(['STAFF', 'ADMIN'])],
    loadComponent: () => import('./features/staff/staff-dashboard.component').then((m) => m.StaffDashboardComponent),
    title: 'Staff Counter Desk | BusBuddy'
  },
  { path: '**', redirectTo: '' }
];
