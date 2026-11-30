import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ApiResponse,
  CouponItem,
  CouponValidation,
  Payment,
  PaymentConfig,
  RazorpayOrderResponse,
  RefundItem,
  ReviewItem,
  SavedPassenger,
  TransitOperator,
  UserSummary
} from '../models/api.model';

@Injectable({ providedIn: 'root' })
export class PlatformService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiBaseUrl;

  // Public Catalog & Verification
  getPublicCoupons(): Observable<ApiResponse<CouponItem[]>> {
    return this.http.get<ApiResponse<CouponItem[]>>(`${this.api}/public/coupons`);
  }

  validateCoupon(code: string, amount: number): Observable<ApiResponse<CouponValidation>> {
    const params = new HttpParams().set('code', code).set('amount', amount);
    return this.http.get<ApiResponse<CouponValidation>>(`${this.api}/public/coupons/validate`, { params });
  }

  getPublicReviews(operator?: string): Observable<ApiResponse<ReviewItem[]>> {
    let params = new HttpParams();
    if (operator) params = params.set('operator', operator);
    return this.http.get<ApiResponse<ReviewItem[]>>(`${this.api}/public/reviews`, { params });
  }

  getPaymentConfig(): Observable<ApiResponse<PaymentConfig>> {
    return this.http.get<ApiResponse<PaymentConfig>>(`${this.api}/public/payments/config`);
  }

  // Payments & Refunds
  createRazorpayOrder(bookingId: string): Observable<ApiResponse<RazorpayOrderResponse>> {
    return this.http.post<ApiResponse<RazorpayOrderResponse>>(`${this.api}/payments/razorpay/order`, { bookingId });
  }

  verifyRazorpayPayment(payload: {
    bookingId: string;
    paymentMode: string;
    gatewayOrderId: string;
    gatewayPaymentId: string;
    gatewaySignature: string;
  }): Observable<ApiResponse<Payment>> {
    return this.http.post<ApiResponse<Payment>>(`${this.api}/payments/razorpay/verify`, payload);
  }

  submitManualUpi(bookingId: string, utrReference: string): Observable<ApiResponse<Payment>> {
    return this.http.post<ApiResponse<Payment>>(`${this.api}/payments/manual-upi`, { bookingId, utrReference });
  }

  verifyManualPayment(paymentId: string, approved: boolean): Observable<ApiResponse<Payment>> {
    return this.http.patch<ApiResponse<Payment>>(`${this.api}/payments/${paymentId}/verify-manual`, { approved });
  }

  submitReview(bookingId: string, rating: number, comment: string): Observable<ApiResponse<ReviewItem>> {
    return this.http.post<ApiResponse<ReviewItem>>(`${this.api}/reviews`, { bookingId, rating, comment });
  }

  requestRefund(bookingId: string, reason: string): Observable<ApiResponse<RefundItem>> {
    return this.http.post<ApiResponse<RefundItem>>(`${this.api}/refunds`, { bookingId, reason });
  }

  // Auth OTP & Customer Profile Dashboard
  sendVerificationOtp(email: string): Observable<ApiResponse<{ emailSent: boolean; smtpConfigured: boolean; message: string }>> {
    return this.http.post<ApiResponse<{ emailSent: boolean; smtpConfigured: boolean; message: string }>>(`${this.api}/auth/send-otp`, { email });
  }

  verifyOtp(email: string, otp: string): Observable<ApiResponse<void>> {
    return this.http.post<ApiResponse<void>>(`${this.api}/auth/verify-otp`, { email, otp });
  }

  getProfile(): Observable<ApiResponse<UserSummary>> {
    return this.http.get<ApiResponse<UserSummary>>(`${this.api}/profile`);
  }

  updateProfile(payload: {
    fullName: string;
    phone: string;
    city?: string;
    dateOfBirth?: string;
    preferredLanguage?: string;
  }): Observable<ApiResponse<UserSummary>> {
    return this.http.put<ApiResponse<UserSummary>>(`${this.api}/profile`, payload);
  }

  listSavedPassengers(): Observable<ApiResponse<SavedPassenger[]>> {
    return this.http.get<ApiResponse<SavedPassenger[]>>(`${this.api}/profile/passengers`);
  }

  addSavedPassenger(payload: Omit<SavedPassenger, 'id'>): Observable<ApiResponse<SavedPassenger>> {
    return this.http.post<ApiResponse<SavedPassenger>>(`${this.api}/profile/passengers`, payload);
  }

  deleteSavedPassenger(id: string): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.api}/profile/passengers/${id}`);
  }

  myPayments(): Observable<ApiResponse<Payment[]>> {
    return this.http.get<ApiResponse<Payment[]>>(`${this.api}/profile/payments`);
  }

  myRefunds(): Observable<ApiResponse<RefundItem[]>> {
    return this.http.get<ApiResponse<RefundItem[]>>(`${this.api}/profile/refunds`);
  }

  myNotifications(): Observable<ApiResponse<Array<{ id: string; channel: string; title: string; message: string; read: boolean; createdAt: string }>>> {
    return this.http.get<ApiResponse<Array<{ id: string; channel: string; title: string; message: string; read: boolean; createdAt: string }>>>(`${this.api}/profile/notifications`);
  }

  // Admin Management Extensions
  listAdminOperators(): Observable<ApiResponse<TransitOperator[]>> {
    return this.http.get<ApiResponse<TransitOperator[]>>(`${this.api}/admin/operators`);
  }

  createOperator(payload: Partial<TransitOperator>): Observable<ApiResponse<TransitOperator>> {
    return this.http.post<ApiResponse<TransitOperator>>(`${this.api}/admin/operators`, payload);
  }

  verifyOperator(id: string, verificationStatus: string): Observable<ApiResponse<TransitOperator>> {
    return this.http.patch<ApiResponse<TransitOperator>>(`${this.api}/admin/operators/${id}/verify`, { verificationStatus });
  }

  listAdminCoupons(): Observable<ApiResponse<CouponItem[]>> {
    return this.http.get<ApiResponse<CouponItem[]>>(`${this.api}/admin/coupons`);
  }

  createCoupon(payload: {
    code: string;
    title: string;
    description?: string;
    discountPercent: number;
    maxDiscount: number;
    minOrderAmount: number;
    usageLimit: number;
    active: boolean;
  }): Observable<ApiResponse<CouponItem>> {
    return this.http.post<ApiResponse<CouponItem>>(`${this.api}/admin/coupons`, payload);
  }

  toggleCoupon(id: string): Observable<ApiResponse<CouponItem>> {
    return this.http.patch<ApiResponse<CouponItem>>(`${this.api}/admin/coupons/${id}/toggle`, {});
  }

  listAdminRefunds(): Observable<ApiResponse<RefundItem[]>> {
    return this.http.get<ApiResponse<RefundItem[]>>(`${this.api}/admin/refunds`);
  }

  processRefund(id: string, status: string, gatewayRefundId?: string): Observable<ApiResponse<RefundItem>> {
    return this.http.patch<ApiResponse<RefundItem>>(`${this.api}/admin/refunds/${id}/process`, { status, gatewayRefundId });
  }

  listAdminReviews(): Observable<ApiResponse<ReviewItem[]>> {
    return this.http.get<ApiResponse<ReviewItem[]>>(`${this.api}/admin/reviews`);
  }

  moderateReview(id: string, status: string): Observable<ApiResponse<ReviewItem>> {
    return this.http.patch<ApiResponse<ReviewItem>>(`${this.api}/admin/reviews/${id}/status?status=${status}`, {});
  }
}
