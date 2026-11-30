import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ApiResponse,
  AuditLog,
  Booking,
  Bus,
  Customer,
  DashboardSummary,
  GtfsImportResult,
  IndiaGtfsFeed,
  PageResponse,
  ReportFilterSummary,
  Route,
  Trip
} from '../models/api.model';

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiBaseUrl;

  getDashboard(): Observable<ApiResponse<DashboardSummary>> {
    return this.http.get<ApiResponse<DashboardSummary>>(`${this.api}/admin/dashboard`);
  }

  getReport(period: string, from?: string, to?: string): Observable<ApiResponse<ReportFilterSummary>> {
    let params = new HttpParams().set('period', period);
    if (from) params = params.set('from', from);
    if (to) params = params.set('to', to);
    return this.http.get<ApiResponse<ReportFilterSummary>>(`${this.api}/admin/reports`, { params });
  }

  exportReportCsv(from?: string, to?: string): Observable<Blob> {
    let params = new HttpParams();
    if (from) params = params.set('from', from);
    if (to) params = params.set('to', to);
    return this.http.get(`${this.api}/admin/reports/export`, { params, responseType: 'blob' });
  }

  getAuditLogs(page = 0, size = 20): Observable<ApiResponse<PageResponse<AuditLog>>> {
    return this.http.get<ApiResponse<PageResponse<AuditLog>>>(`${this.api}/admin/audit-logs`, {
      params: { page, size }
    });
  }

  // Buses
  listBuses(q = '', status = '', page = 0, size = 50): Observable<ApiResponse<PageResponse<Bus>>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (q) params = params.set('q', q);
    if (status) params = params.set('status', status);
    return this.http.get<ApiResponse<PageResponse<Bus>>>(`${this.api}/buses`, { params });
  }

  createBus(payload: Partial<Bus>): Observable<ApiResponse<Bus>> {
    return this.http.post<ApiResponse<Bus>>(`${this.api}/buses`, payload);
  }

  updateBus(id: string, payload: Partial<Bus>): Observable<ApiResponse<Bus>> {
    return this.http.put<ApiResponse<Bus>>(`${this.api}/buses/${id}`, payload);
  }

  deactivateBus(id: string): Observable<ApiResponse<Bus>> {
    return this.http.patch<ApiResponse<Bus>>(`${this.api}/buses/${id}/deactivate`, {});
  }

  deleteBus(id: string): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.api}/buses/${id}`);
  }

  // Routes
  listRoutes(q = '', page = 0, size = 50): Observable<ApiResponse<PageResponse<Route>>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (q) params = params.set('q', q);
    return this.http.get<ApiResponse<PageResponse<Route>>>(`${this.api}/routes`, { params });
  }

  createRoute(payload: Partial<Route>): Observable<ApiResponse<Route>> {
    return this.http.post<ApiResponse<Route>>(`${this.api}/routes`, payload);
  }

  updateRoute(id: string, payload: Partial<Route>): Observable<ApiResponse<Route>> {
    return this.http.put<ApiResponse<Route>>(`${this.api}/routes/${id}`, payload);
  }

  deleteRoute(id: string): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.api}/routes/${id}`);
  }

  // Trips
  listTrips(q = '', status = '', page = 0, size = 50): Observable<ApiResponse<PageResponse<Trip>>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (q) params = params.set('q', q);
    if (status) params = params.set('status', status);
    return this.http.get<ApiResponse<PageResponse<Trip>>>(`${this.api}/trips`, { params });
  }

  createTrip(payload: {
    tripCode: string;
    busId: string;
    routeId: string;
    departureTime: string;
    arrivalTime: string;
    boardingPoints: string;
    droppingPoints: string;
    fare: number;
    tripStatus: string;
  }): Observable<ApiResponse<Trip>> {
    return this.http.post<ApiResponse<Trip>>(`${this.api}/trips`, payload);
  }

  updateTrip(id: string, payload: {
    tripCode: string;
    busId: string;
    routeId: string;
    departureTime: string;
    arrivalTime: string;
    boardingPoints: string;
    droppingPoints: string;
    fare: number;
    tripStatus: string;
  }): Observable<ApiResponse<Trip>> {
    return this.http.put<ApiResponse<Trip>>(`${this.api}/trips/${id}`, payload);
  }

  // Customers
  listCustomers(q = '', page = 0, size = 50): Observable<ApiResponse<PageResponse<Customer>>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (q) params = params.set('q', q);
    return this.http.get<ApiResponse<PageResponse<Customer>>>(`${this.api}/customers`, { params });
  }

  createCustomer(payload: Partial<Customer>): Observable<ApiResponse<Customer>> {
    return this.http.post<ApiResponse<Customer>>(`${this.api}/customers`, payload);
  }

  updateCustomerStatus(id: string, status: string): Observable<ApiResponse<Customer>> {
    return this.http.patch<ApiResponse<Customer>>(`${this.api}/customers/${id}/status`, { status });
  }

  getCustomerBookings(id: string): Observable<ApiResponse<Booking[]>> {
    return this.http.get<ApiResponse<Booking[]>>(`${this.api}/customers/${id}/bookings`);
  }

  // Bookings (Admin & Staff)
  listBookings(q = '', status = '', page = 0, size = 50, staffMode = false): Observable<ApiResponse<PageResponse<Booking>>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (q) params = params.set('q', q);
    if (status) params = params.set('status', status);
    const endpoint = staffMode ? `${this.api}/staff/bookings` : `${this.api}/admin/bookings`;
    return this.http.get<ApiResponse<PageResponse<Booking>>>(endpoint, { params });
  }

  updateBookingStatus(id: string, status: string, staffMode = false): Observable<ApiResponse<Booking>> {
    const endpoint = staffMode ? `${this.api}/staff/bookings/${id}/status` : `${this.api}/bookings/${id}/status`;
    return this.http.patch<ApiResponse<Booking>>(endpoint, { status });
  }

  // Real All-India GTFS Transit Integration
  listIndiaGtfsFeeds(): Observable<ApiResponse<IndiaGtfsFeed[]>> {
    return this.http.get<ApiResponse<IndiaGtfsFeed[]>>(`${this.api}/admin/transit/gtfs-feeds`);
  }

  importGtfsFeed(feedId: string, maxRoutes = 10, maxTripsPerRoute = 2): Observable<ApiResponse<GtfsImportResult>> {
    return this.http.post<ApiResponse<GtfsImportResult>>(`${this.api}/admin/transit/import-gtfs`, {
      feedId,
      maxRoutes,
      maxTripsPerRoute
    });
  }
}
