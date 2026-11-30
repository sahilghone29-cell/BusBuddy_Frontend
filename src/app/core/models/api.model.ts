export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export type RoleName = 'ADMIN' | 'STAFF' | 'CUSTOMER';

export interface UserSummary {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: RoleName;
  status: string;
  customerId?: string | null;
  demo: boolean;
  emailVerified?: boolean;
  preferredLanguage?: string;
  city?: string | null;
  dateOfBirth?: string | null;
}

export interface SavedPassenger {
  id: string;
  fullName: string;
  age: number;
  gender: 'MALE' | 'FEMALE' | 'OTHER' | string;
  phone: string;
  email: string;
}

export interface CouponItem {
  id: string;
  code: string;
  title: string;
  description?: string;
  discountPercent: number;
  maxDiscount: number;
  minOrderAmount: number;
  validFrom: string;
  validUntil: string;
  usageLimit: number;
  usedCount: number;
  active: boolean;
}

export interface CouponValidation {
  valid: boolean;
  code: string;
  discountAmount: number;
  message: string;
}

export interface RefundItem {
  id: string;
  bookingId: string;
  bookingPnr: string;
  paymentId?: string | null;
  amount: number;
  reason: string;
  status: string;
  gatewayRefundId?: string | null;
  processedBy?: string | null;
  processedAt?: string | null;
  createdAt: string;
}

export interface ReviewItem {
  id: string;
  bookingId: string;
  operatorName: string;
  reviewerName: string;
  rating: number;
  comment: string;
  verifiedBooking: boolean;
  status: string;
  createdAt: string;
}

export interface PaymentConfig {
  razorpayConfigured: boolean;
  razorpayKeyId: string;
  paymentMode: string;
  manualUpiEnabled: boolean;
  manualUpiId: string;
  manualUpiName: string;
}

export interface RazorpayOrderResponse {
  configured: boolean;
  keyId: string;
  orderId: string;
  amountPaise: number;
  currency: string;
  bookingPnr: string;
  message: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  expiresInMs: number;
  user: UserSummary;
}

export interface Bus {
  id: string;
  busCode: string;
  registrationNumber: string;
  operatorName: string;
  busName: string;
  busType: string;
  acType: 'AC' | 'NON_AC';
  seatLayoutType: 'SLEEPER' | 'SEATER' | 'SEATER_SLEEPER';
  seatingCapacity: number;
  amenities: string[];
  operationalStatus: 'ACTIVE' | 'MAINTENANCE' | 'INACTIVE';
  demo: boolean;
  createdAt: string;
  dataSource?: string;
  operatorCategory?: string;
  stateName?: string;
  sourceAttribution?: string;
}

export interface RouteStop {
  id?: string;
  stopOrder: number;
  stopName: string;
  cityName: string;
  latitude: number;
  longitude: number;
  arrivalOffsetMinutes: number;
  boardingPoint: boolean;
  droppingPoint: boolean;
}

export interface Route {
  id: string;
  routeCode: string;
  sourceCity: string;
  destinationCity: string;
  sourceLat: number;
  sourceLng: number;
  destLat: number;
  destLng: number;
  distanceKm: number;
  estimatedDurationMinutes: number;
  status: 'ACTIVE' | 'INACTIVE';
  demo: boolean;
  stops: RouteStop[];
  dataSource?: string;
  stateName?: string;
  sourceAttribution?: string;
}

export interface Trip {
  id: string;
  tripCode: string;
  bus: Bus;
  route: Route;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  boardingPoints: string[];
  droppingPoints: string[];
  fare: number;
  totalSeats: number;
  availableSeats: number;
  tripStatus: 'SCHEDULED' | 'BOARDING' | 'DEPARTED' | 'COMPLETED' | 'CANCELLED';
  demo: boolean;
  dataSource?: string;
  sourceType?: 'LIVE_EXTERNAL' | 'STATIC_SCHEDULE' | 'BOOKABLE_OPERATOR' | 'BOOKABLE_DEMO' | string;
  fareStatus?: 'VERIFIED_LISTED' | 'ESTIMATED' | 'NOT_PUBLISHED' | 'DEMO' | string;
  externalBookingUrl?: string | null;
  sourceAttribution?: string | null;
  priceNote?: string | null;
  external?: boolean;
}

export interface IndianCity {
  id: string;
  cityName: string;
  stateName: string;
  citySlug: string;
  latitude: number;
  longitude: number;
  majorHub: boolean;
}

export interface TransitOperator {
  id: string;
  operatorCode: string;
  operatorName: string;
  operatorCategory: 'GOVT_RTC' | 'PRIVATE' | 'CITY_BUS' | 'DEMO' | string;
  stateName?: string;
  websiteUrl?: string;
  logoUrl?: string;
  registrationNumber?: string;
  contactEmail?: string;
  contactPhone?: string;
  officeAddress?: string;
  cancellationPolicy?: string;
  dataSource: string;
  licenseNote?: string;
  verified: boolean;
  verificationStatus?: string;
  createdAt?: string;
}

export interface IndiaGtfsFeed {
  id: string;
  name: string;
  state?: string;
  downloadUrl?: string;
  mirrorUrl?: string;
  mapUrl?: string;
  modes: string[];
  agencies: string[];
  routesCount: number;
  stopsCount: number;
  tripsCount: number;
  serviceStart?: string;
  serviceEnd?: string;
  sourceName?: string;
  sourceUrl?: string;
  licence?: string | null;
}

export interface GtfsImportResult {
  feedId: string;
  feedName: string;
  stateName?: string;
  busesCreatedOrUpdated: number;
  routesCreatedOrUpdated: number;
  stopsImported: number;
  tripsImported: number;
  sourceAttribution: string;
  importedAt: string;
}

export interface Seat {
  id: string;
  seatNumber: string;
  seatType: 'SEATER' | 'SLEEPER_LOWER' | 'SLEEPER_UPPER';
  deck: 'LOWER' | 'UPPER';
  rowNo: number;
  colNo: number;
  windowSeat: boolean;
  fare: number;
  status: 'AVAILABLE' | 'BOOKED' | 'LOCKED';
}

export interface TripAvailability {
  tripId: string;
  tripCode: string;
  totalSeats: number;
  availableSeats: number;
  bookedSeats: number;
  checkedAt: string;
}

export interface Customer {
  id: string;
  userId?: string | null;
  fullName: string;
  email: string;
  phone: string;
  age?: number | null;
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | null;
  city?: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  demo: boolean;
  totalBookings: number;
  createdAt: string;
}

export interface BookingPassenger {
  id: string;
  seatId: string;
  seatNumber: string;
  fullName: string;
  age: number;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  phone: string;
  email: string;
  seatFare: number;
  active: boolean;
}

export interface PaymentSummary {
  id: string;
  transactionRef: string;
  paymentMode: string;
  amount: number;
  currency: string;
  paymentStatus: 'PENDING' | 'PENDING_VERIFICATION' | 'SUCCESS' | 'FAILED' | 'REFUNDED';
  demo: boolean;
  paidAt?: string | null;
  refundedAt?: string | null;
}

export interface Payment {
  id: string;
  bookingId: string;
  bookingPnr: string;
  transactionRef: string;
  paymentMode: string;
  amount: number;
  currency: string;
  paymentStatus: 'PENDING' | 'PENDING_VERIFICATION' | 'SUCCESS' | 'FAILED' | 'REFUNDED';
  demo: boolean;
  utrReference?: string | null;
  gatewayOrderId?: string | null;
  paymentMethodDetail?: string | null;
  paidAt?: string | null;
  refundedAt?: string | null;
  createdAt: string;
}

export interface Booking {
  id: string;
  pnr: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  tripId: string;
  tripCode: string;
  operatorName: string;
  busName: string;
  busType: string;
  sourceCity: string;
  destinationCity: string;
  departureTime: string;
  arrivalTime: string;
  bookingDate: string;
  passengerCount: number;
  baseFare: number;
  taxAmount: number;
  totalAmount: number;
  couponCode?: string | null;
  discountAmount?: number;
  bookingStatus: 'PENDING' | 'PENDING_VERIFICATION' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';
  boardingPoint: string;
  droppingPoint: string;
  cancellationReason?: string | null;
  cancelledAt?: string | null;
  demo: boolean;
  passengers: BookingPassenger[];
  payment?: PaymentSummary | null;
}

export interface TrendPoint {
  label: string;
  bookingsCount: number;
  cancelledCount: number;
  revenue: number;
}

export interface RoutePopularity {
  routeCode: string;
  sourceCity: string;
  destinationCity: string;
  totalBookings: number;
  totalPassengers: number;
  totalRevenue: number;
}

export interface BusAvailabilitySummary {
  busId: string;
  busCode: string;
  busName: string;
  operatorName: string;
  operationalStatus: string;
  seatingCapacity: number;
  upcomingTripsCount: number;
  avgUtilizationPercent: number;
}

export interface DashboardSummary {
  totalBuses: number;
  activeBuses: number;
  totalRoutes: number;
  upcomingTrips: number;
  totalCustomers: number;
  totalBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  totalRevenue: number;
  bookingTrends: TrendPoint[];
  monthlyRevenue: TrendPoint[];
  popularRoutes: RoutePopularity[];
  recentBookings: Booking[];
  upcomingTripsList: Trip[];
  busAvailabilitySummary: BusAvailabilitySummary[];
}

export interface ReportFilterSummary {
  period: string;
  fromDate: string;
  toDate: string;
  totalBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  completedBookings: number;
  grossRevenue: number;
  refundedAmount: number;
  netRevenue: number;
  averageOccupancyPercent: number;
  series: TrendPoint[];
  topRoutes: RoutePopularity[];
  busUtilization: BusAvailabilitySummary[];
}

export interface AuditLog {
  id: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
}
