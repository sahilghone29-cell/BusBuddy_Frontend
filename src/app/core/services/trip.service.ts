import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, IndianCity, Route, Seat, TransitOperator, Trip, TripAvailability } from '../models/api.model';

export interface TripSearchParams {
  source?: string;
  destination?: string;
  date?: string;
  passengers?: number;
  acType?: string;
  seatLayout?: string;
  operator?: string;
  minFare?: number | null;
  maxFare?: number | null;
  departureSlot?: string;
  sortBy?: string;
  dataSource?: string;
  includeExternal?: boolean;
}

@Injectable({ providedIn: 'root' })
export class TripService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiBaseUrl;

  getCities(): Observable<ApiResponse<string[]>> {
    return this.http.get<ApiResponse<string[]>>(`${this.apiUrl}/public/cities`);
  }

  getCitiesDirectory(state?: string): Observable<ApiResponse<IndianCity[]>> {
    let params = new HttpParams();
    if (state) params = params.set('state', state);
    return this.http.get<ApiResponse<IndianCity[]>>(`${this.apiUrl}/public/cities/directory`, { params });
  }

  getOperators(category?: string): Observable<ApiResponse<TransitOperator[]>> {
    let params = new HttpParams();
    if (category) params = params.set('category', category);
    return this.http.get<ApiResponse<TransitOperator[]>>(`${this.apiUrl}/public/operators`, { params });
  }

  getFeaturedRoutes(): Observable<ApiResponse<Route[]>> {
    return this.http.get<ApiResponse<Route[]>>(`${this.apiUrl}/public/featured-routes`);
  }

  getFeaturedTrips(): Observable<ApiResponse<Trip[]>> {
    return this.http.get<ApiResponse<Trip[]>>(`${this.apiUrl}/public/featured-trips`);
  }

  searchTrips(filters: TripSearchParams): Observable<ApiResponse<Trip[]>> {
    let params = new HttpParams();
    if (filters.source) params = params.set('source', filters.source);
    if (filters.destination) params = params.set('destination', filters.destination);
    if (filters.date) params = params.set('date', filters.date);
    if (filters.passengers) params = params.set('passengers', filters.passengers);
    if (filters.acType) params = params.set('acType', filters.acType);
    if (filters.seatLayout) params = params.set('seatLayout', filters.seatLayout);
    if (filters.operator) params = params.set('operator', filters.operator);
    if (filters.minFare != null) params = params.set('minFare', filters.minFare);
    if (filters.maxFare != null) params = params.set('maxFare', filters.maxFare);
    if (filters.departureSlot) params = params.set('departureSlot', filters.departureSlot);
    if (filters.sortBy) params = params.set('sortBy', filters.sortBy);
    if (filters.dataSource) params = params.set('dataSource', filters.dataSource);
    if (filters.includeExternal !== undefined) params = params.set('includeExternal', String(filters.includeExternal));

    return this.http.get<ApiResponse<Trip[]>>(`${this.apiUrl}/trips/search`, { params });
  }

  getTrip(id: string): Observable<ApiResponse<Trip>> {
    return this.http.get<ApiResponse<Trip>>(`${this.apiUrl}/trips/${id}`);
  }

  getTripSeats(id: string): Observable<ApiResponse<Seat[]>> {
    return this.http.get<ApiResponse<Seat[]>>(`${this.apiUrl}/trips/${id}/seats`);
  }

  getTripAvailability(id: string): Observable<ApiResponse<TripAvailability>> {
    return this.http.get<ApiResponse<TripAvailability>>(`${this.apiUrl}/trips/${id}/availability`);
  }
}
