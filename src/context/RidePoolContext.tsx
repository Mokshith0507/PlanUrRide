import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from '@/context/AuthContext';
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
  LEGACY_GENDER: 'ridesync_user_gender_v1',
  LEGACY_NAME: 'ridesync_user_name_v1',
  LEGACY_VERIFIED: 'ridesync_user_verified_v1',
  TRIPS: 'ridesync_pool_trips_v3',
  BOOKINGS: 'ridesync_pool_bookings_v3',
  PAYMENTS: 'ridesync_pool_payments_v1',
} as const;

export interface UserProfilePrefs {
  fullName: string;
  gender: UserGender;
  verified: boolean;
}

function getProfileStorageKey(accountKey: string): string {
  return `planurride_profile_${accountKey.trim().toLowerCase()}`;
}

function isValidGender(value: unknown): value is UserGender {
  return value === 'Female' || value === 'Male' || value === 'Other';
}

function readScopedProfile(accountKey: string): UserProfilePrefs | null {
  if (!accountKey.trim()) return null;
  const parsed = readJson<Partial<UserProfilePrefs> | null>(
    getProfileStorageKey(accountKey),
    null
  );
  if (!parsed || typeof parsed !== 'object') return null;
  return {
    fullName: typeof parsed.fullName === 'string' ? parsed.fullName : '',
    gender: isValidGender(parsed.gender) ? parsed.gender : 'Female',
    verified: Boolean(parsed.verified),
  };
}

function writeScopedProfile(accountKey: string, prefs: UserProfilePrefs): void {
  if (!accountKey.trim()) return;
  writeJson(getProfileStorageKey(accountKey), prefs);
}

const SYNC_EVENT = 'planurride-sync';

function dispatchSyncEvent(): void {
  window.setTimeout(() => {
    window.dispatchEvent(new CustomEvent(SYNC_EVENT));
  }, 0);
}

function clearLegacyProfileKeys(): void {
  localStorage.removeItem(STORAGE_KEYS.LEGACY_NAME);
  localStorage.removeItem(STORAGE_KEYS.LEGACY_GENDER);
  localStorage.removeItem(STORAGE_KEYS.LEGACY_VERIFIED);
}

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
  getSavedProfile: (accountKey: string) => UserProfilePrefs | null;
  saveProfileForAccount: (accountKey: string, prefs: UserProfilePrefs) => void;
  userName: string;
  setUserName: (name: string) => void;
  userGender: UserGender;
  setUserGender: (gender: UserGender) => void;
  isVerified: boolean;
  setIsVerified: (verified: boolean) => void;
  trips: PoolTrip[];
  bookings: PoolBooking[];
  poolPayments: PoolPayment[];
  syncFromStorage: () => void;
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
  completeOrClearTrip: (
    tripId: string,
    finalStatus?: 'COMPLETED' | 'CANCELLED'
  ) => void;
}

const RidePoolContext = createContext<RidePoolContextValue | undefined>(undefined);

export function RidePoolProvider({ children }: { children: ReactNode }) {
  const { session, profile } = useAuth();

  const [selectedRole, setSelectedRoleState] = useState<'driver' | 'passenger'>(
    () => {
      const stored =
        sessionStorage.getItem(STORAGE_KEYS.ROLE) ||
        localStorage.getItem(STORAGE_KEYS.ROLE);
      return stored === 'driver' ? 'driver' : 'passenger';
    }
  );

  const [demoSession, setDemoSessionState] = useState<DemoSession | null>(() =>
    readJson<DemoSession | null>(STORAGE_KEYS.DEMO_SESSION, null)
  );

  const activeAccountKey = useMemo(() => {
    const authUser = session?.user;
    if (authUser?.id || authUser?.email) {
      return authUser.id || authUser.email || null;
    }
    if (demoSession?.id || demoSession?.email) {
      return demoSession.id || demoSession.email || null;
    }
    if (demoSession?.phone) {
      const cleaned = demoSession.phone.replace(/\D/g, '');
      return cleaned ? `phone:${cleaned}` : null;
    }
    return null;
  }, [session?.user, demoSession?.id, demoSession?.email, demoSession?.phone]);

  const [userName, setUserNameState] = useState<string>('');
  const [userGender, setUserGenderState] = useState<UserGender>('Female');
  const [isVerified, setIsVerifiedState] = useState<boolean>(false);

  // Reload profile scoped to the active authenticated/demo user; clear on logout
  useEffect(() => {
    if (!activeAccountKey) {
      setUserNameState('');
      setUserGenderState('Female');
      setIsVerifiedState(false);
      return;
    }

    const saved = readScopedProfile(activeAccountKey);
    if (saved) {
      setUserNameState(saved.fullName);
      setUserGenderState(saved.gender);
      setIsVerifiedState(saved.verified);
      return;
    }

    // No saved profile for this user yet — fall back to THIS user's own metadata only
    const metaFullName =
      typeof session?.user?.user_metadata?.full_name === 'string'
        ? session.user.user_metadata.full_name
        : '';
    const emailFallback = (
      profile?.email ||
      session?.user?.email ||
      demoSession?.email ||
      ''
    )
      .split('@')[0]
      .trim();
    const fallbackName =
      profile?.full_name ||
      metaFullName ||
      demoSession?.fullName ||
      emailFallback ||
      '';

    setUserNameState(fallbackName);
    setUserGenderState(
      demoSession?.gender && isValidGender(demoSession.gender)
        ? demoSession.gender
        : 'Female'
    );
    setIsVerifiedState(Boolean(demoSession?.verified));
  }, [
    activeAccountKey,
    profile?.full_name,
    profile?.email,
    session?.user?.email,
    session?.user?.user_metadata,
    demoSession?.fullName,
    demoSession?.email,
    demoSession?.gender,
    demoSession?.verified,
  ]);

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

  const syncFromStorage = useCallback(() => {
    const storedTrips = readJson<PoolTrip[] | null>(STORAGE_KEYS.TRIPS, null);
    if (storedTrips && storedTrips.length > 0) {
      setTrips(storedTrips);
    }
    const storedBookings = readJson<PoolBooking[] | null>(
      STORAGE_KEYS.BOOKINGS,
      null
    );
    if (storedBookings) {
      setBookings(storedBookings);
    }
    const storedPayments = readJson<PoolPayment[] | null>(
      STORAGE_KEYS.PAYMENTS,
      null
    );
    if (storedPayments && storedPayments.length > 0) {
      setPoolPayments(storedPayments);
    }
  }, []);

  // Sync across tabs via storage event and same-tab via custom planurride-sync event
  useEffect(() => {
    const activeProfileKey = activeAccountKey
      ? getProfileStorageKey(activeAccountKey)
      : null;

    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.TRIPS && e.newValue) {
        setTrips(JSON.parse(e.newValue) as PoolTrip[]);
      } else if (e.key === STORAGE_KEYS.BOOKINGS && e.newValue) {
        setBookings(JSON.parse(e.newValue) as PoolBooking[]);
      } else if (e.key === STORAGE_KEYS.PAYMENTS && e.newValue) {
        setPoolPayments(JSON.parse(e.newValue) as PoolPayment[]);
      } else if (activeProfileKey && e.key === activeProfileKey && e.newValue) {
        const parsed = JSON.parse(e.newValue) as Partial<UserProfilePrefs>;
        if (typeof parsed.fullName === 'string') {
          setUserNameState(parsed.fullName);
        }
        if (isValidGender(parsed.gender)) {
          setUserGenderState(parsed.gender);
        }
        if (typeof parsed.verified === 'boolean') {
          setIsVerifiedState(parsed.verified);
        }
      } else if (e.key === STORAGE_KEYS.ROLE && e.newValue) {
        setSelectedRoleState(
          e.newValue === 'passenger' ? 'passenger' : 'driver'
        );
      }
    };

    const handleCustomSync = () => {
      syncFromStorage();
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener(SYNC_EVENT, handleCustomSync);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener(SYNC_EVENT, handleCustomSync);
    };
  }, [activeAccountKey, syncFromStorage]);

  const setSelectedRole = useCallback((role: 'driver' | 'passenger') => {
    setSelectedRoleState(role);
    sessionStorage.setItem(STORAGE_KEYS.ROLE, role);
    localStorage.setItem(STORAGE_KEYS.ROLE, role);
  }, []);

  const getSavedProfile = useCallback(
    (accountKey: string): UserProfilePrefs | null =>
      readScopedProfile(accountKey),
    []
  );

  const saveProfileForAccount = useCallback(
    (accountKey: string, prefs: UserProfilePrefs) => {
      writeScopedProfile(accountKey, prefs);
      if (!activeAccountKey || activeAccountKey === accountKey) {
        setUserNameState(prefs.fullName);
        setUserGenderState(prefs.gender);
        setIsVerifiedState(prefs.verified);
      }
    },
    [activeAccountKey]
  );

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
    clearLegacyProfileKeys();
    setUserNameState('');
    setUserGenderState('Female');
    setIsVerifiedState(false);
  }, []);

  const persistCurrentProfile = useCallback(
    (patch: Partial<UserProfilePrefs>) => {
      if (!activeAccountKey) return;
      const existing = readScopedProfile(activeAccountKey);
      const next: UserProfilePrefs = {
        fullName: patch.fullName ?? existing?.fullName ?? userName,
        gender: patch.gender ?? existing?.gender ?? userGender,
        verified: patch.verified ?? existing?.verified ?? isVerified,
      };
      writeScopedProfile(activeAccountKey, next);
    },
    [activeAccountKey, userName, userGender, isVerified]
  );

  const setUserName = useCallback(
    (name: string) => {
      setUserNameState(name);
      persistCurrentProfile({ fullName: name });
    },
    [persistCurrentProfile]
  );

  const setUserGender = useCallback(
    (gender: UserGender) => {
      setUserGenderState(gender);
      persistCurrentProfile({ gender });
      setDemoSessionState((prev) => {
        if (!prev) return prev;
        const updated = { ...prev, gender };
        writeJson(STORAGE_KEYS.DEMO_SESSION, updated);
        return updated;
      });
    },
    [persistCurrentProfile]
  );

  const setIsVerified = useCallback(
    (verified: boolean) => {
      setIsVerifiedState(verified);
      persistCurrentProfile({ verified });
      setDemoSessionState((prev) => {
        if (!prev) return prev;
        const updated = { ...prev, verified };
        writeJson(STORAGE_KEYS.DEMO_SESSION, updated);
        return updated;
      });
    },
    [persistCurrentProfile]
  );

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
    dispatchSyncEvent();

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
      dispatchSyncEvent();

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
      dispatchSyncEvent();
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
      dispatchSyncEvent();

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
          b.status !== 'COMPLETED' &&
          b.status !== 'CANCELLED'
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
      dispatchSyncEvent();

      return newPayment;
    },
    []
  );

  const completeOrClearTrip = useCallback(
    (tripId: string, finalStatus: 'COMPLETED' | 'CANCELLED' = 'COMPLETED') => {
      setTrips((prev) => {
        const next = prev.map((t) =>
          t.id === tripId ? { ...t, status: finalStatus } : t
        );
        writeJson(STORAGE_KEYS.TRIPS, next);
        return next;
      });

      setBookings((prev) => {
        const next = prev.map((b) =>
          b.tripId === tripId &&
          b.status !== 'COMPLETED' &&
          b.status !== 'CANCELLED'
            ? { ...b, status: finalStatus }
            : b
        );
        writeJson(STORAGE_KEYS.BOOKINGS, next);
        return next;
      });
      dispatchSyncEvent();
    },
    []
  );

  return (
    <RidePoolContext.Provider
      value={{
        selectedRole,
        setSelectedRole,
        demoSession,
        setDemoSession,
        clearDemoSession,
        getSavedProfile,
        saveProfileForAccount,
        userName,
        setUserName,
        userGender,
        setUserGender,
        isVerified,
        setIsVerified,
        trips,
        bookings,
        poolPayments,
        syncFromStorage,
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
