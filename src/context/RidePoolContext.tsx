import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { getOffsetDateString, formatReadableDate } from '@/lib/utils';
import type {
  DemoSession,
  PoolBooking,
  PoolMode,
  PoolPayment,
  PoolPaymentMethod,
  PoolTrip,
  UserGender,
} from '@/types';

const STORAGE_KEYS = {
  ROLE: 'ridesync_selected_role_v1',
  DEMO_SESSION: 'ridesync_demo_session_v1',
  GENDER: 'ridesync_user_gender_v1',
  NAME: 'ridesync_user_name_v1',
  VERIFIED: 'ridesync_user_verified_v1',
  TRIPS: 'ridesync_pool_trips_v3',
  BOOKINGS: 'ridesync_pool_bookings_v3',
  PAYMENTS: 'ridesync_pool_payments_v1',
} as const;

function buildSeededPayments(): PoolPayment[] {
  return [
    {
      id: 'seed-pay-1',
      date: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
      passengerName: 'Ananya Reddy',
      route: 'Suchitra → Kandlakoya',
      mode: 'city_lift',
      amount: 55,
      paymentMethod: 'UPI',
    },
    {
      id: 'seed-pay-2',
      date: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(),
      passengerName: 'Priya Sharma',
      route: 'Metpally → Hyderabad',
      mode: 'outstation',
      amount: 350,
      paymentMethod: 'Cash',
    },
  ];
}

function buildSeededTrips(): PoolTrip[] {
  const tomorrow = getOffsetDateString(1);
  const dayAfter = getOffsetDateString(2);

  return [
    {
      id: 'seed-city-1',
      mode: 'city_lift',
      from: 'Suchitra',
      to: 'Kandlakoya',
      departureLabel: 'Leaving in 10 mins',
      seatsTotal: 3,
      seatsAvailable: 3,
      farePerSeat: 55,
      driverName: 'Ananya Reddy',
      driverGender: 'Female',
      driverVerified: true,
      vehicleType: 'Maruti Baleno (White)',
      womenOnly: true,
      status: 'LIVE',
      createdAt: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    },
    {
      id: 'seed-city-2',
      mode: 'city_lift',
      from: 'Suchitra',
      to: 'Kandlakoya',
      departureLabel: 'Leaving in 15 mins',
      seatsTotal: 3,
      seatsAvailable: 2,
      farePerSeat: 50,
      driverName: 'Karthik Rao',
      driverGender: 'Male',
      driverVerified: true,
      vehicleType: 'Honda City (Silver)',
      womenOnly: false,
      status: 'LIVE',
      createdAt: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
    },
    {
      id: 'seed-city-3',
      mode: 'city_lift',
      from: 'Kukatpally',
      to: 'Hitech City',
      departureLabel: 'Leaving in 8 mins',
      seatsTotal: 4,
      seatsAvailable: 3,
      farePerSeat: 70,
      driverName: 'Vikram Nair',
      driverGender: 'Male',
      driverVerified: true,
      vehicleType: 'Tata Nexon EV',
      womenOnly: false,
      status: 'LIVE',
      createdAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    },
    {
      id: 'seed-city-4',
      mode: 'city_lift',
      from: 'Madhapur',
      to: 'Gachibowli',
      departureLabel: 'Leaving in 12 mins',
      seatsTotal: 3,
      seatsAvailable: 2,
      farePerSeat: 45,
      driverName: 'Sneha Verma',
      driverGender: 'Female',
      driverVerified: true,
      vehicleType: 'Hyundai Grand i10',
      womenOnly: true,
      status: 'LIVE',
      createdAt: new Date(Date.now() - 1000 * 60 * 24).toISOString(),
    },
    {
      id: 'seed-out-1',
      mode: 'outstation',
      from: 'Metpally',
      to: 'Hyderabad',
      date: tomorrow,
      departureLabel: `${formatReadableDate(tomorrow)} • 07:30 AM`,
      seatsTotal: 4,
      seatsAvailable: 4,
      farePerSeat: 350,
      driverName: 'Priya Sharma',
      driverGender: 'Female',
      driverVerified: true,
      vehicleType: 'Kia Seltos',
      womenOnly: true,
      status: 'LIVE',
      createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    },
    {
      id: 'seed-out-2',
      mode: 'outstation',
      from: 'Metpally',
      to: 'Hyderabad',
      date: tomorrow,
      departureLabel: `${formatReadableDate(tomorrow)} • 09:00 AM`,
      seatsTotal: 6,
      seatsAvailable: 5,
      farePerSeat: 320,
      driverName: 'Ramesh Goud',
      driverGender: 'Male',
      driverVerified: true,
      vehicleType: 'Toyota Innova Crysta',
      womenOnly: false,
      status: 'LIVE',
      createdAt: new Date(Date.now() - 1000 * 60 * 40).toISOString(),
    },
    {
      id: 'seed-out-3',
      mode: 'outstation',
      from: 'Warangal',
      to: 'Hyderabad',
      date: tomorrow,
      departureLabel: `${formatReadableDate(tomorrow)} • 08:15 AM`,
      seatsTotal: 4,
      seatsAvailable: 4,
      farePerSeat: 380,
      driverName: 'Arjun Deshmukh',
      driverGender: 'Male',
      driverVerified: true,
      vehicleType: 'Mahindra XUV700',
      womenOnly: false,
      status: 'LIVE',
      createdAt: new Date(Date.now() - 1000 * 60 * 50).toISOString(),
    },
    {
      id: 'seed-out-4',
      mode: 'outstation',
      from: 'Metpally',
      to: 'Hyderabad',
      date: dayAfter,
      departureLabel: `${formatReadableDate(dayAfter)} • 06:45 AM`,
      seatsTotal: 5,
      seatsAvailable: 4,
      farePerSeat: 340,
      driverName: 'Divya Krishnan',
      driverGender: 'Female',
      driverVerified: true,
      vehicleType: 'Maruti Ertiga',
      womenOnly: true,
      status: 'LIVE',
      createdAt: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
    },
  ];
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in demo mode
  }
}

interface PublishTripInput {
  mode: PoolMode;
  from: string;
  to: string;
  date?: string;
  seats: number;
  farePerSeat: number;
  driverName: string;
  driverGender: UserGender;
  driverVerified: boolean;
  vehicleType?: string;
  womenOnly: boolean;
}

interface CompleteRidePaymentInput {
  tripId: string;
  passengerName: string;
  route: string;
  mode: PoolMode;
  amount: number;
  paymentMethod: PoolPaymentMethod;
}

interface PickupCoords {
  lat: number;
  lng: number;
  accuracy: number;
}

interface RidePoolContextValue {
  selectedRole: 'driver' | 'passenger';
  setSelectedRole: (role: 'driver' | 'passenger') => void;
  demoSession: DemoSession | null;
  setDemoSession: (session: DemoSession | null) => void;
  clearDemoSession: () => void;
  userName: string;
  setUserName: (name: string) => void;
  userGender: UserGender;
  setUserGender: (gender: UserGender) => void;
  isVerified: boolean;
  setIsVerified: (verified: boolean) => void;
  trips: PoolTrip[];
  bookings: PoolBooking[];
  poolPayments: PoolPayment[];
  publishTrip: (input: PublishTripInput) => PoolTrip;
  bookSeat: (
    tripId: string,
    passengerName: string,
    passengerGender: UserGender,
    pickupLocation?: string,
    pickupCoords?: PickupCoords
  ) => { booking?: PoolBooking; error?: string };
  cancelBooking: (bookingId: string) => void;
  verifyRideOtp: (
    tripId: string,
    enteredOtp: string
  ) => { ok: boolean; error?: string };
  completeRideWithPayment: (input: CompleteRidePaymentInput) => PoolPayment;
  completeOrClearTrip: (tripId: string) => void;
}

const RidePoolContext = createContext<RidePoolContextValue | undefined>(undefined);

export function RidePoolProvider({ children }: { children: ReactNode }) {
  const [selectedRole, setSelectedRoleState] = useState<'driver' | 'passenger'>(
    () => {
      const stored =
        sessionStorage.getItem(STORAGE_KEYS.ROLE) ||
        localStorage.getItem(STORAGE_KEYS.ROLE);
      return stored === 'passenger' ? 'passenger' : 'driver';
    }
  );

  const [demoSession, setDemoSessionState] = useState<DemoSession | null>(() =>
    readJson<DemoSession | null>(STORAGE_KEYS.DEMO_SESSION, null)
  );

  const [userName, setUserNameState] = useState<string>(() => {
    const stored = localStorage.getItem(STORAGE_KEYS.NAME);
    return stored || '';
  });

  const [userGender, setUserGenderState] = useState<UserGender>(() => {
    const stored = localStorage.getItem(STORAGE_KEYS.GENDER);
    if (stored === 'Female' || stored === 'Male' || stored === 'Other') {
      return stored;
    }
    return 'Female';
  });

  const [isVerified, setIsVerifiedState] = useState<boolean>(() => {
    const stored = localStorage.getItem(STORAGE_KEYS.VERIFIED);
    return stored === 'true';
  });

  const [trips, setTrips] = useState<PoolTrip[]>(() => {
    const stored = readJson<PoolTrip[] | null>(STORAGE_KEYS.TRIPS, null);
    if (stored && stored.length > 0) return stored;
    const seeded = buildSeededTrips();
    writeJson(STORAGE_KEYS.TRIPS, seeded);
    return seeded;
  });

  const [bookings, setBookings] = useState<PoolBooking[]>(() =>
    readJson<PoolBooking[]>(STORAGE_KEYS.BOOKINGS, [])
  );

  const [poolPayments, setPoolPayments] = useState<PoolPayment[]>(() => {
    const stored = readJson<PoolPayment[] | null>(STORAGE_KEYS.PAYMENTS, null);
    if (stored && stored.length > 0) return stored;
    const seeded = buildSeededPayments();
    writeJson(STORAGE_KEYS.PAYMENTS, seeded);
    return seeded;
  });

  // Sync across tabs via storage event
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.TRIPS && e.newValue) {
        setTrips(JSON.parse(e.newValue) as PoolTrip[]);
      } else if (e.key === STORAGE_KEYS.BOOKINGS && e.newValue) {
        setBookings(JSON.parse(e.newValue) as PoolBooking[]);
      } else if (e.key === STORAGE_KEYS.PAYMENTS && e.newValue) {
        setPoolPayments(JSON.parse(e.newValue) as PoolPayment[]);
      } else if (e.key === STORAGE_KEYS.GENDER && e.newValue) {
        if (
          e.newValue === 'Female' ||
          e.newValue === 'Male' ||
          e.newValue === 'Other'
        ) {
          setUserGenderState(e.newValue);
        }
      } else if (e.key === STORAGE_KEYS.VERIFIED && e.newValue !== null) {
        setIsVerifiedState(e.newValue === 'true');
      } else if (e.key === STORAGE_KEYS.NAME && e.newValue !== null) {
        setUserNameState(e.newValue);
      } else if (e.key === STORAGE_KEYS.ROLE && e.newValue) {
        setSelectedRoleState(
          e.newValue === 'passenger' ? 'passenger' : 'driver'
        );
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const setSelectedRole = useCallback((role: 'driver' | 'passenger') => {
    setSelectedRoleState(role);
    sessionStorage.setItem(STORAGE_KEYS.ROLE, role);
    localStorage.setItem(STORAGE_KEYS.ROLE, role);
  }, []);

  const setDemoSession = useCallback((session: DemoSession | null) => {
    setDemoSessionState(session);
    if (session) {
      writeJson(STORAGE_KEYS.DEMO_SESSION, session);
    } else {
      localStorage.removeItem(STORAGE_KEYS.DEMO_SESSION);
    }
  }, []);

  const clearDemoSession = useCallback(() => {
    setDemoSessionState(null);
    localStorage.removeItem(STORAGE_KEYS.DEMO_SESSION);
  }, []);

  const setUserName = useCallback((name: string) => {
    setUserNameState(name);
    localStorage.setItem(STORAGE_KEYS.NAME, name);
  }, []);

  const setUserGender = useCallback((gender: UserGender) => {
    setUserGenderState(gender);
    localStorage.setItem(STORAGE_KEYS.GENDER, gender);
    setDemoSessionState((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, gender };
      writeJson(STORAGE_KEYS.DEMO_SESSION, updated);
      return updated;
    });
  }, []);

  const setIsVerified = useCallback((verified: boolean) => {
    setIsVerifiedState(verified);
    localStorage.setItem(STORAGE_KEYS.VERIFIED, String(verified));
    setDemoSessionState((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, verified };
      writeJson(STORAGE_KEYS.DEMO_SESSION, updated);
      return updated;
    });
  }, []);

  const publishTrip = useCallback((input: PublishTripInput): PoolTrip => {
    const newTrip: PoolTrip = {
      id: `driver-trip-${Date.now()}`,
      mode: input.mode,
      from: input.from,
      to: input.to,
      date: input.date,
      departureLabel:
        input.mode === 'city_lift'
          ? 'Live now · Instant Pickup'
          : `${formatReadableDate(input.date)} • Advance Booking`,
      seatsTotal: input.seats,
      seatsAvailable: input.seats,
      farePerSeat: input.farePerSeat,
      driverName: input.driverName,
      driverGender: input.driverGender,
      driverVerified: input.driverVerified,
      vehicleType: input.vehicleType || 'Sedan / Hatchback',
      womenOnly: input.womenOnly,
      status: 'LIVE',
      isDriverPosted: true,
      createdAt: new Date().toISOString(),
    };

    setTrips((prev) => {
      // Keep seeded + other trips, replace any previous active driver-posted trip or prepend cleanly
      const next = [newTrip, ...prev];
      writeJson(STORAGE_KEYS.TRIPS, next);
      return next;
    });

    return newTrip;
  }, []);

  const bookSeat = useCallback(
    (
      tripId: string,
      passengerName: string,
      passengerGender: UserGender,
      pickupLocation?: string,
      pickupCoords?: PickupCoords
    ): { booking?: PoolBooking; error?: string } => {
      const target = trips.find((t) => t.id === tripId);
      if (!target) {
        return { error: 'Trip is no longer available.' };
      }
      if (target.seatsAvailable <= 0) {
        return { error: 'No seats remaining on this trip.' };
      }
      if (target.womenOnly && passengerGender !== 'Female') {
        return {
          error: 'This ride is restricted to verified female passengers.',
        };
      }

      const otp = String(Math.floor(1000 + Math.random() * 9000));
      const routeLabel = `${target.from} → ${target.to}`;
      const trimmedPickup = pickupLocation?.trim();
      const cleanedPickup = pickupCoords
        ? trimmedPickup || undefined
        : trimmedPickup || target.from;

      const newBooking: PoolBooking = {
        id: `booking-${Date.now()}`,
        tripId: target.id,
        passengerName,
        passengerGender,
        pickupLocation: cleanedPickup,
        ...(pickupCoords
          ? {
              pickupLat: pickupCoords.lat,
              pickupLng: pickupCoords.lng,
              pickupAccuracy: Math.round(pickupCoords.accuracy),
            }
          : {}),
        otp,
        status: 'BOOKED',
        driverName: target.driverName,
        driverGender: target.driverGender,
        driverVerified: target.driverVerified,
        vehicleType: target.vehicleType,
        mode: target.mode,
        routeLabel,
        departureLabel: target.departureLabel,
        fare: target.farePerSeat,
        womenOnly: target.womenOnly,
        createdAt: new Date().toISOString(),
      };

      setTrips((prev) => {
        const next = prev.map((t) =>
          t.id === tripId
            ? { ...t, seatsAvailable: Math.max(0, t.seatsAvailable - 1) }
            : t
        );
        writeJson(STORAGE_KEYS.TRIPS, next);
        return next;
      });

      setBookings((prev) => {
        const next = [newBooking, ...prev];
        writeJson(STORAGE_KEYS.BOOKINGS, next);
        return next;
      });

      return { booking: newBooking };
    },
    [trips]
  );

  const cancelBooking = useCallback(
    (bookingId: string) => {
      const target = bookings.find((b) => b.id === bookingId);
      if (!target || target.status === 'CANCELLED') return;

      setBookings((prev) => {
        const next = prev.map((b) =>
          b.id === bookingId ? { ...b, status: 'CANCELLED' as const } : b
        );
        writeJson(STORAGE_KEYS.BOOKINGS, next);
        return next;
      });

      setTrips((prev) => {
        const next = prev.map((t) =>
          t.id === target.tripId
            ? {
                ...t,
                seatsAvailable: Math.min(t.seatsTotal, t.seatsAvailable + 1),
              }
            : t
        );
        writeJson(STORAGE_KEYS.TRIPS, next);
        return next;
      });
    },
    [bookings]
  );

  const verifyRideOtp = useCallback(
    (tripId: string, enteredOtp: string): { ok: boolean; error?: string } => {
      const cleaned = enteredOtp.trim();
      if (!/^\d{4}$/.test(cleaned)) {
        return { ok: false, error: 'Please enter a valid 4-digit Ride OTP.' };
      }

      const activeBookings = bookings.filter(
        (b) => b.tripId === tripId && b.status === 'BOOKED'
      );

      if (activeBookings.length > 0) {
        const matched = activeBookings.find((b) => b.otp === cleaned);
        if (!matched) {
          return {
            ok: false,
            error:
              'OTP does not match the passenger booking. Check the 4-digit OTP on the Passenger screen.',
          };
        }

        setBookings((prev) => {
          const next = prev.map((b) =>
            b.id === matched.id
              ? { ...b, status: 'RIDE_STARTED' as const }
              : b
          );
          writeJson(STORAGE_KEYS.BOOKINGS, next);
          return next;
        });
      } else if (cleaned !== '1234') {
        return {
          ok: false,
          error:
            'No passenger has booked this trip yet. Book on /passenger first, or enter demo OTP 1234.',
        };
      }

      setTrips((prev) => {
        const next = prev.map((t) =>
          t.id === tripId ? { ...t, status: 'IN_PROGRESS' as const } : t
        );
        writeJson(STORAGE_KEYS.TRIPS, next);
        return next;
      });

      return { ok: true };
    },
    [bookings]
  );

  const completeRideWithPayment = useCallback(
    (input: CompleteRidePaymentInput): PoolPayment => {
      const newPayment: PoolPayment = {
        id: `pay-${Date.now()}`,
        date: new Date().toISOString(),
        passengerName: input.passengerName,
        route: input.route,
        mode: input.mode,
        amount: input.amount,
        paymentMethod: input.paymentMethod,
      };

      setTrips((prev) => {
        const next = prev.map((t) =>
          t.id === input.tripId ? { ...t, status: 'COMPLETED' as const } : t
        );
        writeJson(STORAGE_KEYS.TRIPS, next);
        return next;
      });

      setBookings((prev) => {
        const next = prev.map((b) =>
          b.tripId === input.tripId &&
          (b.status === 'BOOKED' || b.status === 'RIDE_STARTED')
            ? { ...b, status: 'COMPLETED' as const }
            : b
        );
        writeJson(STORAGE_KEYS.BOOKINGS, next);
        return next;
      });

      setPoolPayments((prev) => {
        const next = [newPayment, ...prev];
        writeJson(STORAGE_KEYS.PAYMENTS, next);
        return next;
      });

      return newPayment;
    },
    []
  );

  const completeOrClearTrip = useCallback((tripId: string) => {
    setTrips((prev) => {
      const next = prev.map((t) =>
        t.id === tripId ? { ...t, status: 'COMPLETED' as const } : t
      );
      writeJson(STORAGE_KEYS.TRIPS, next);
      return next;
    });
  }, []);

  return (
    <RidePoolContext.Provider
      value={{
        selectedRole,
        setSelectedRole,
        demoSession,
        setDemoSession,
        clearDemoSession,
        userName,
        setUserName,
        userGender,
        setUserGender,
        isVerified,
        setIsVerified,
        trips,
        bookings,
        poolPayments,
        publishTrip,
        bookSeat,
        cancelBooking,
        verifyRideOtp,
        completeRideWithPayment,
        completeOrClearTrip,
      }}
    >
      {children}
    </RidePoolContext.Provider>
  );
}

export function useRidePool() {
  const ctx = useContext(RidePoolContext);
  if (!ctx) {
    throw new Error('useRidePool must be used within RidePoolProvider');
  }
  return ctx;
}
