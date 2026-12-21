export type UserRole = 'driver' | 'passenger' | 'admin';

export type UserGender = 'Female' | 'Male' | 'Other';

export type PoolMode = 'city_lift' | 'outstation';

export type PoolTripStatus = 'LIVE' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export type PoolBookingStatus =
  | 'BOOKED'
  | 'RIDE_STARTED'
  | 'COMPLETED'
  | 'CANCELLED';

export type PoolPaymentMethod = 'UPI' | 'Cash';

export interface PoolPayment {
  id: string;
  date: string;
  passengerName: string;
  route: string;
  mode: PoolMode;
  amount: number;
  paymentMethod: PoolPaymentMethod;
}

export interface PoolTrip {
  id: string;
  mode: PoolMode;
  from: string;
  to: string;
  departureLabel: string;
  date?: string;
  seatsTotal: number;
  seatsAvailable: number;
  farePerSeat: number;
  driverName: string;
  driverGender: UserGender;
  driverVerified: boolean;
  vehicleType: string;
  womenOnly: boolean;
  status: PoolTripStatus;
  isDriverPosted?: boolean;
  createdAt: string;
}

export interface PoolBooking {
  id: string;
  tripId: string;
  passengerName: string;
  passengerGender: UserGender;
  pickupLocation?: string;
  pickupLat?: number;
  pickupLng?: number;
  pickupAccuracy?: number;
  otp: string;
  status: PoolBookingStatus;
  driverName: string;
  driverGender: UserGender;
  driverVerified: boolean;
  vehicleType: string;
  mode: PoolMode;
  routeLabel: string;
  departureLabel: string;
  fare: number;
  womenOnly: boolean;
  createdAt: string;
}

export interface DemoSession {
  id: string;
  fullName: string;
  phone?: string;
  email?: string;
  role: 'driver' | 'passenger';
  gender: UserGender;
  verified: boolean;
}

export type VerificationStatus = 'PENDING' | 'VERIFIED';

export type RideStatus =
  | 'ACTIVE'
  | 'PASSENGER_VERIFIED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export type PaymentMethod = 'UPI' | 'CASH';

export type PaymentStatus = 'PENDING' | 'COMPLETED' | 'FAILED';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  role: UserRole;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Driver {
  id: string;
  user_id: string;
  bike_number: string;
  bike_model: string;
  verification_status: VerificationStatus;
  rating: number;
  total_rides: number;
  total_earnings: number;
  created_at: string;
  updated_at: string;
}

export interface Passenger {
  id: string;
  user_id: string;
  passenger_display_id: string;
  qr_token: string | null;
  rating: number;
  total_rides: number;
  total_spent: number;
  created_at: string;
  updated_at: string;
}

export interface Ride {
  id: string;
  ride_code: string;
  driver_id: string;
  passenger_id: string | null;
  driver_name: string | null;
  passenger_name: string | null;
  passenger_phone: string | null;
  starting_location: string;
  destination: string;
  fare: number;
  status: RideStatus;
  started_at: string;
  passenger_joined_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Payment {
  id: string;
  payment_code: string;
  ride_id: string;
  passenger_id: string | null;
  driver_id: string;
  amount: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  paid_at: string | null;
  created_at: string;
}

export interface Rating {
  id: string;
  ride_id: string;
  rater_id: string;
  ratee_id: string;
  stars: number;
  review: string | null;
  created_at: string;
}
