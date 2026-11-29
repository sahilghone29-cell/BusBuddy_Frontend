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
  paymentStatus: 'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED';
  demo: boolean;
  paidAt?: string | null;
  refundedAt?: string | null;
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
  bookingStatus: 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';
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
