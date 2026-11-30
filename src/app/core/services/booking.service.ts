import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, Booking, Seat, Trip } from '../models/api.model';

export interface BookingDraft {
  trip: Trip;
  selectedSeats: Seat[];
  passengerCount: number;
  customerId?: string;
}

@Injectable({ providedIn: 'root' })
export class BookingService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/bookings`;

  readonly activeDraft = signal<BookingDraft | null>(null);

  setDraft(draft: BookingDraft): void {
    this.activeDraft.set(draft);
  }

  clearDraft(): void {
    this.activeDraft.set(null);
  }

  createBooking(payload: {
    tripId: string;
    customerId?: string;
    boardingPoint: string;
    droppingPoint: string;
    passengers: Array<{
      seatId: string;
      fullName: string;
      age: number;
      gender: string;
      phone: string;
      email: string;
    }>;
    paymentMode: string;
    autoConfirmDemoPayment: boolean;
    couponCode?: string;
  }): Observable<ApiResponse<Booking>> {
    return this.http.post<ApiResponse<Booking>>(this.baseUrl, payload);
  }

  getMyBookings(): Observable<ApiResponse<Booking[]>> {
    return this.http.get<ApiResponse<Booking[]>>(`${this.baseUrl}/my`);
  }

  getBooking(id: string): Observable<ApiResponse<Booking>> {
    return this.http.get<ApiResponse<Booking>>(`${this.baseUrl}/${id}`);
  }

  getByPnr(pnr: string): Observable<ApiResponse<Booking>> {
    return this.http.get<ApiResponse<Booking>>(`${this.baseUrl}/pnr/${encodeURIComponent(pnr)}`);
  }

  cancelBooking(id: string, reason: string): Observable<ApiResponse<Booking>> {
    return this.http.post<ApiResponse<Booking>>(`${this.baseUrl}/${id}/cancel`, { reason });
  }
}
