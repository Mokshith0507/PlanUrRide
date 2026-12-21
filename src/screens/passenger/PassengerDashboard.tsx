import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Car,
  Route,
  MapPin,
  ShieldCheck,
  ShieldAlert,
  Shield,
  Calendar,
  Users,
  IndianRupee,
  BellRing,
  CheckCircle2,
  XCircle,
  History,
  Wallet,
  UserCircle,
  Sparkles,
  LocateFixed,
  Loader2,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useRidePool } from '@/context/RidePoolContext';
import { usePassengerData } from '@/hooks/usePassengerData';
import { AppLayout } from '@/components/AppLayout';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Common';
import { getOffsetDateString } from '@/lib/utils';
import type { PoolMode, PoolTrip, UserGender } from '@/types';

export function PassengerDashboard() {
  const { profile } = useAuth();
  const { loading } = usePassengerData(profile?.id);
  const {
    demoSession,
    userName,
    userGender,
    setUserGender,
    isVerified,
    setIsVerified,
    trips,
    bookings,
    syncFromStorage,
    bookSeat,
    cancelBooking,
  } = useRidePool();
  const navigate = useNavigate();

  // Search Ride state
  const [searchMode, setSearchMode] = useState<PoolMode>('city_lift');
  const [fromQuery, setFromQuery] = useState('');
  const [toQuery, setToQuery] = useState('');
  const [selectedDate, setSelectedDate] = useState(() => getOffsetDateString(1));

  // Women-Only Filter state
  const [womenOnlyFilter, setWomenOnlyFilter] = useState(false);
  const [notifyToast, setNotifyToast] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);

  // Pickup Location confirmation modal state
  const [pendingTrip, setPendingTrip] = useState<PoolTrip | null>(null);
  const [pickupLocation, setPickupLocation] = useState('');
  const [pickupCoords, setPickupCoords] = useState<{
    lat: number;
    lng: number;
    accuracy: number;
  } | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [completedBannerDismissed, setCompletedBannerDismissed] =
    useState(false);
  const [justCompletedRoute, setJustCompletedRoute] = useState<string | null>(
    null
  );
  const prevActiveBookingIdsRef = useRef<Set<string>>(new Set());

  const displayName =
    profile?.full_name || userName || demoSession?.fullName || 'Passenger';

  const activeWomenOnly = userGender === 'Female' && womenOnlyFilter;

  useEffect(() => {
    syncFromStorage();
  }, [syncFromStorage]);

  const activeBookings = useMemo(() => {
    const activeStatuses = new Set([
      'BOOKED',
      'RIDE_STARTED',
      'ACTIVE',
      'PASSENGER_VERIFIED',
      'IN_PROGRESS',
    ]);
    return bookings.filter((b) => {
      if (!activeStatuses.has(b.status)) return false;
      const parentTrip = trips.find((t) => t.id === b.tripId);
      if (
        parentTrip &&
        (parentTrip.status === 'COMPLETED' || parentTrip.status === 'CANCELLED')
      ) {
        return false;
      }
      return true;
    });
  }, [bookings, trips]);

  // Detect when a previously active booking becomes COMPLETED (e.g. driver ended ride)
  useEffect(() => {
    const currentActiveIds = new Set(activeBookings.map((b) => b.id));
    const prevIds = prevActiveBookingIdsRef.current;

    if (prevIds.size > 0) {
      for (const prevId of prevIds) {
        if (!currentActiveIds.has(prevId)) {
          const booking = bookings.find((b) => b.id === prevId);
          const parentTrip = booking
            ? trips.find((t) => t.id === booking.tripId)
            : undefined;
          if (
            booking &&
            (booking.status === 'COMPLETED' ||
              parentTrip?.status === 'COMPLETED')
          ) {
            setJustCompletedRoute(booking.routeLabel);
            setCompletedBannerDismissed(false);
          }
        }
      }
    }

    prevActiveBookingIdsRef.current = currentActiveIds;
  }, [activeBookings, bookings, trips]);

  const lastCompletedBooking = useMemo(() => {
    if (activeBookings.length > 0) return null;
    if (justCompletedRoute) return { routeLabel: justCompletedRoute };
    const completed = bookings.find((b) => {
      const parentTrip = trips.find((t) => t.id === b.tripId);
      return b.status === 'COMPLETED' || parentTrip?.status === 'COMPLETED';
    });
    return completed ? { routeLabel: completed.routeLabel } : null;
  }, [activeBookings.length, justCompletedRoute, bookings, trips]);

  const matchingTrips = useMemo(() => {
    const f = fromQuery.trim().toLowerCase();
    const t = toQuery.trim().toLowerCase();

    return trips.filter((trip: PoolTrip) => {
      if (trip.status !== 'LIVE') return false;
      if (trip.seatsAvailable <= 0) return false;
      if (trip.mode !== searchMode) return false;

      if (trip.womenOnly && userGender !== 'Female') return false;
      if (activeWomenOnly && trip.driverGender !== 'Female') return false;

      if (f && !trip.from.toLowerCase().includes(f)) return false;
      if (t && !trip.to.toLowerCase().includes(t)) return false;

      if (searchMode === 'outstation' && selectedDate && trip.date) {
        if (trip.date !== selectedDate) return false;
      }

      return true;
    });
  }, [
    trips,
    searchMode,
    fromQuery,
    toQuery,
    selectedDate,
    userGender,
    activeWomenOnly,
  ]);

  const handleQuickRoute = (
    mode: PoolMode,
    fromVal: string,
    toVal: string
  ) => {
    setSearchMode(mode);
    setFromQuery(fromVal);
    setToQuery(toVal);
    if (mode === 'outstation' && !selectedDate) {
      setSelectedDate(getOffsetDateString(1));
    }
    setNotifyToast(null);
    setBookingError(null);
  };

  const handleBookSeat = (trip: PoolTrip) => {
    setBookingError(null);
    setNotifyToast(null);
    setPickupLocation(trip.from);
    setPickupCoords(null);
    setGpsLoading(false);
    setGpsError(null);
    setPendingTrip(trip);
  };

  const handleClosePickupModal = () => {
    setPendingTrip(null);
    setPickupCoords(null);
    setGpsLoading(false);
    setGpsError(null);
  };

  const handleCaptureGps = () => {
    setGpsError(null);
    if (!navigator.geolocation) {
      setGpsError(
        'Live GPS is not supported on this browser. You can still enter an optional landmark below and confirm.'
      );
      return;
    }

    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setPickupCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: Math.round(position.coords.accuracy),
        });
        setGpsLoading(false);
        setGpsError(null);
      },
      (err) => {
        setGpsLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError(
            'Location permission denied. No problem — add a landmark below and confirm your booking.'
          );
        } else if (err.code === err.TIMEOUT) {
          setGpsError(
            'GPS timed out. Try stepping near a window or enter a landmark below instead.'
          );
        } else {
          setGpsError(
            'Unable to fetch GPS right now. You can still enter a landmark below and confirm.'
          );
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleConfirmBooking = (e: FormEvent) => {
    e.preventDefault();
    if (!pendingTrip) return;

    const landmark = pickupCoords
      ? pickupLocation.trim()
      : pickupLocation.trim() || pendingTrip.from;
    const result = bookSeat(
      pendingTrip.id,
      displayName,
      userGender,
      landmark,
      pickupCoords ?? undefined
    );
    handleClosePickupModal();
    if (result.error) {
      setBookingError(result.error);
    }
  };

  const handleGenderChange = (g: UserGender) => {
    setUserGender(g);
    if (g !== 'Female') {
      setWomenOnlyFilter(false);
    }
  };

  if (loading) {
    return (
      <AppLayout title="PlanUrRide" roleToggle="passenger" showLogout>
        <Spinner />
      </AppLayout>
    );
  }

  const menuItems = [
    {
      label: 'Ride History',
      icon: History,
      path: '/passenger/history',
      color:
        'text-slate-600 bg-slate-50 dark:text-slate-300 dark:bg-slate-800',
    },
    {
      label: 'Payments',
      icon: Wallet,
      path: '/passenger/payments',
      color:
        'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-950/60',
    },
    {
      label: 'Profile',
      icon: UserCircle,
      path: '/passenger/profile',
      color:
        'text-purple-600 bg-purple-50 dark:text-purple-400 dark:bg-purple-950/60',
    },
  ];

  return (
    <AppLayout title="PlanUrRide" roleToggle="passenger" showLogout>
      <div className="space-y-5">
        {/* Welcome + Gender + Interactive Verification Badge */}
        <Card className="p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Welcome back,
              </p>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white truncate">
                {displayName}
              </h2>

              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mr-0.5">
                  Gender:
                </span>
                {(['Female', 'Male', 'Other'] as UserGender[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => handleGenderChange(g)}
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border transition-colors ${
                      userGender === g
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-700'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            {isVerified ? (
              <div className="flex flex-col items-end gap-1">
                <button
                  type="button"
                  onClick={() => setIsVerified(false)}
                  title="One-time ID verified (click to toggle)"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors cursor-pointer"
                >
                  <ShieldCheck
                    size={16}
                    className="text-emerald-600 dark:text-emerald-400 shrink-0"
                  />
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    Verified ✓
                  </span>
                </button>
                <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 px-1">
                  One-time ID verified
                </span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsVerified(true)}
                title="Click to verify ID for demo"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/60 transition-colors cursor-pointer"
              >
                <ShieldAlert
                  size={16}
                  className="text-amber-600 dark:text-amber-400 shrink-0"
                />
                <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                  Pending Verification
                </span>
              </button>
            )}
          </div>
        </Card>

        {/* Subtle Completed Ride Banner */}
        {lastCompletedBooking && !completedBannerDismissed && (
          <div
            role="status"
            className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-4 py-3 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2
                size={16}
                className="text-emerald-600 dark:text-emerald-400 shrink-0"
              />
              <p className="text-xs font-medium text-emerald-900 dark:text-emerald-200 truncate">
                Your last ride ({lastCompletedBooking.routeLabel}) is completed
                — view it in{' '}
                <button
                  type="button"
                  onClick={() => navigate('/passenger/history')}
                  className="font-bold underline hover:text-emerald-700 dark:hover:text-emerald-100"
                >
                  Ride History
                </button>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCompletedBannerDismissed(true)}
              aria-label="Dismiss notification"
              className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-900 dark:hover:text-emerald-200 p-0.5 shrink-0"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* Confirmed Booking Card(s) with 4-Digit Ride OTP */}
        {activeBookings.length > 0 && (
          <div className="space-y-3">
            {activeBookings.map((booking) => (
              <Card
                key={booking.id}
                className={`p-4 sm:p-5 border-2 ${
                  booking.status === 'RIDE_STARTED'
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/30'
                    : 'border-blue-300 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/30'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          booking.status === 'RIDE_STARTED'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-blue-600 text-white'
                        }`}
                      >
                        <CheckCircle2 size={13} />
                        {booking.status === 'RIDE_STARTED'
                          ? 'Ride Started'
                          : 'Booked'}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200">
                        {booking.mode === 'city_lift'
                          ? 'City Lift'
                          : 'Outstation'}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 dark:text-white mt-2">
                      {booking.routeLabel}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {booking.departureLabel}
                    </p>
                    {typeof booking.pickupLat === 'number' &&
                    typeof booking.pickupLng === 'number' ? (
                      <div className="mt-1.5 space-y-1">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                          <LocateFixed size={12} className="shrink-0" />
                          <span>
                            Exact GPS shared
                            {typeof booking.pickupAccuracy === 'number'
                              ? ` • ±${Math.round(booking.pickupAccuracy)}m`
                              : ''}
                          </span>
                        </span>
                        {booking.pickupLocation && (
                          <p className="text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1">
                            <MapPin
                              size={12}
                              className="text-slate-400 shrink-0"
                            />
                            <span>{booking.pickupLocation}</span>
                          </p>
                        )}
                      </div>
                    ) : (
                      booking.pickupLocation && (
                        <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mt-1.5 inline-flex items-center gap-1">
                          <MapPin
                            size={13}
                            className="text-emerald-600 dark:text-emerald-400 shrink-0"
                          />
                          <span>Pickup: {booking.pickupLocation}</span>
                        </p>
                      )
                    )}
                  </div>

                  {/* Prominent 4-digit Ride OTP */}
                  <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs text-center">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Ride Start OTP
                    </p>
                    <p className="text-xl font-extrabold tracking-[0.25em] text-slate-900 dark:text-white mt-0.5">
                      {booking.otp}
                    </p>
                  </div>
                </div>

                {/* Driver details */}
                <div className="mt-3 p-3 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {booking.driverName}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                        {booking.driverGender}
                      </span>
                      {booking.driverVerified && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          Verified ✓
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {booking.vehicleType} • Fare: ₹{booking.fare}
                    </p>
                  </div>

                  {booking.status === 'BOOKED' && (
                    <button
                      type="button"
                      onClick={() => cancelBooking(booking.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 hover:bg-red-100 dark:hover:bg-red-900/50 text-red-600 dark:text-red-300 text-xs font-semibold transition-colors"
                    >
                      <XCircle size={14} />
                      Cancel
                    </button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Search Ride Card: City Lift | Outstation */}
        <Card className="p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 mb-4">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Search Ride
              </h3>
            </div>

            <div
              role="tablist"
              aria-label="Search ride mode"
              className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 w-full sm:w-auto sm:min-w-[240px]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={searchMode === 'city_lift'}
                onClick={() => {
                  setSearchMode('city_lift');
                  setNotifyToast(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  searchMode === 'city_lift'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                City Lift
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={searchMode === 'outstation'}
                onClick={() => {
                  setSearchMode('outstation');
                  setNotifyToast(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  searchMode === 'outstation'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Outstation
              </button>
            </div>
          </div>

          <div
            className={`grid gap-3 ${
              searchMode === 'outstation'
                ? 'grid-cols-1 sm:grid-cols-3'
                : 'grid-cols-1 sm:grid-cols-2'
            }`}
          >
            <div>
              <label
                htmlFor="search-from"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                From
              </label>
              <input
                id="search-from"
                type="text"
                value={fromQuery}
                onChange={(e) => setFromQuery(e.target.value)}
                placeholder={
                  searchMode === 'city_lift' ? 'Suchitra' : 'Metpally'
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label
                htmlFor="search-to"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                To
              </label>
              <input
                id="search-to"
                type="text"
                value={toQuery}
                onChange={(e) => setToQuery(e.target.value)}
                placeholder={
                  searchMode === 'city_lift' ? 'Kandlakoya' : 'Hyderabad'
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {searchMode === 'outstation' && (
              <div>
                <label
                  htmlFor="search-date"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                >
                  Travel Date
                </label>
                <input
                  id="search-date"
                  type="date"
                  min={getOffsetDateString(0)}
                  max={getOffsetDateString(3)}
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}
          </div>

          {/* Quick-Tap Route Chips */}
          <div className="flex flex-wrap items-center gap-2 mt-3">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Quick routes:
            </span>
            <button
              type="button"
              onClick={() =>
                handleQuickRoute('city_lift', 'Suchitra', 'Kandlakoya')
              }
              className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors"
            >
              Suchitra → Kandlakoya
            </button>
            <button
              type="button"
              onClick={() =>
                handleQuickRoute('outstation', 'Metpally', 'Hyderabad')
              }
              className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors"
            >
              Metpally → Hyderabad
            </button>
            {(fromQuery || toQuery) && (
              <button
                type="button"
                onClick={() => {
                  setFromQuery('');
                  setToQuery('');
                }}
                className="px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white text-xs font-medium"
              >
                Show all
              </button>
            )}
          </div>

          {/* Women-Only Pool Filter Toggle */}
          <div
            className={`mt-4 flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border transition-colors ${
              activeWomenOnly
                ? 'bg-rose-50/80 border-rose-200 dark:bg-rose-950/30 dark:border-rose-900'
                : 'bg-slate-50 border-slate-200/80 dark:bg-slate-800/70 dark:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  activeWomenOnly
                    ? 'bg-rose-100 text-rose-600 dark:bg-rose-900/60 dark:text-rose-300'
                    : 'bg-white text-slate-500 border border-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:border-slate-700'
                }`}
              >
                <Shield size={16} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100">
                    Women-Only Pool
                  </span>
                  {activeWomenOnly && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300">
                      ON
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {userGender === 'Female'
                    ? 'Match only with verified female drivers'
                    : 'Switch Gender to Female above to enable'}
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={activeWomenOnly}
              aria-label="Women-Only Pool"
              disabled={userGender !== 'Female'}
              onClick={() => {
                setWomenOnlyFilter((prev) => !prev);
                setNotifyToast(null);
              }}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                activeWomenOnly
                  ? 'bg-rose-600'
                  : 'bg-slate-300 dark:bg-slate-600'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                  activeWomenOnly ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </Card>

        {bookingError && (
          <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-4 py-3 text-xs font-medium text-amber-800 dark:text-amber-300">
            {bookingError}
          </div>
        )}

        {notifyToast && (
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-xs font-medium text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
            <BellRing
              size={16}
              className="text-emerald-600 dark:text-emerald-400 shrink-0"
            />
            <span>{notifyToast}</span>
          </div>
        )}

        {/* Matching Rides List */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
              Matching Rides ({matchingTrips.length})
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {searchMode === 'city_lift'
                ? 'Instant corridor lifts'
                : 'Advance outstation seats'}
            </span>
          </div>

          {matchingTrips.length > 0 ? (
            matchingTrips.map((trip) => (
              <Card key={trip.id} className="p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                        {trip.driverName}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          trip.driverGender === 'Female'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {trip.driverGender}
                      </span>
                      {trip.driverVerified && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800">
                          Verified ✓
                        </span>
                      )}
                      {trip.isDriverPosted ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800">
                          <Sparkles size={10} />
                          Live Driver
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-500 border border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700">
                          Sample Ride
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-semibold">
                        {trip.mode === 'city_lift' ? 'City Lift' : 'Outstation'}
                      </span>
                      {trip.womenOnly && (
                        <span className="px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-[11px] font-semibold">
                          Women-Only Pool
                        </span>
                      )}
                    </div>

                    <p className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5 pt-0.5">
                      <Route
                        size={15}
                        className="text-blue-600 dark:text-blue-400 shrink-0"
                      />
                      <span>
                        {trip.from} → {trip.to}
                      </span>
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Calendar size={13} />
                        {trip.departureLabel}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Car size={13} />
                        {trip.vehicleType}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users size={13} />
                        {trip.seatsAvailable}{' '}
                        {trip.seatsAvailable === 1 ? 'seat' : 'seats'} left
                      </span>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
                    <div className="flex items-center text-lg font-extrabold text-slate-900 dark:text-white">
                      <IndianRupee
                        size={16}
                        className="text-emerald-600 dark:text-emerald-400"
                      />
                      <span>{trip.farePerSeat}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleBookSeat(trip)}
                      className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 active:scale-[0.98] text-white text-xs sm:text-sm font-semibold transition-all"
                    >
                      Book Seat
                    </button>
                  </div>
                </div>
              </Card>
            ))
          ) : (
            <Card className="p-6 text-center">
              {activeWomenOnly ? (
                <div className="max-w-sm mx-auto space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 flex items-center justify-center mx-auto">
                    <Shield size={24} />
                  </div>
                  <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    No female driver available on this route right now
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    We prioritize your Women-Only Pool preference. You can get
                    an instant alert or view all verified drivers.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        setNotifyToast(
                          'Alert enabled! We will notify you as soon as a verified female driver is available on this route.'
                        )
                      }
                      className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                    >
                      <BellRing size={14} />
                      Notify when female driver is available
                    </button>
                    <button
                      type="button"
                      onClick={() => setWomenOnlyFilter(false)}
                      className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold"
                    >
                      View all verified drivers
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 py-4">
                  <Car
                    size={32}
                    className="text-slate-300 dark:text-slate-600 mx-auto"
                  />
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    No matching rides found
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Try clearing the route filter or switching between City Lift
                    and Outstation.
                  </p>
                </div>
              )}
            </Card>
          )}
        </div>

        {/* Secondary Navigation Tiles */}
        <div className="grid grid-cols-3 gap-3">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <Card
                key={item.label}
                className="p-3.5 flex flex-col items-center justify-center gap-2"
                onClick={() => navigate(item.path)}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center ${item.color}`}
                >
                  <Icon size={18} />
                </div>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 text-center">
                  {item.label}
                </span>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Confirm Pickup Location Modal */}
      {pendingTrip && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pickup-modal-title"
        >
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <MapPin size={18} />
                </div>
                <h3
                  id="pickup-modal-title"
                  className="text-base font-bold text-slate-900 dark:text-white"
                >
                  Confirm Pickup Location
                </h3>
              </div>
              <button
                type="button"
                onClick={handleClosePickupModal}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mb-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 space-y-1">
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {pendingTrip.from} → {pendingTrip.to}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {pendingTrip.driverName} • ₹{pendingTrip.farePerSeat} per seat
              </p>
            </div>

            <form onSubmit={handleConfirmBooking} className="space-y-3.5">
              {/* Exact GPS capture button */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleCaptureGps}
                  disabled={gpsLoading}
                  className="w-full py-2.5 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-70 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-xs"
                >
                  {gpsLoading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      <span>Getting Exact GPS…</span>
                    </>
                  ) : (
                    <>
                      <LocateFixed size={16} />
                      <span>Use My Exact GPS Location</span>
                    </>
                  )}
                </button>

                {pickupCoords && (
                  <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-3 py-2 flex items-center justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <CheckCircle2
                        size={15}
                        className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-200">
                          Exact GPS captured • ±{pickupCoords.accuracy}m
                        </p>
                        <p className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300">
                          {pickupCoords.lat.toFixed(4)},{' '}
                          {pickupCoords.lng.toFixed(4)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPickupCoords(null)}
                      className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 hover:text-emerald-900 dark:hover:text-emerald-100 shrink-0"
                    >
                      Clear
                    </button>
                  </div>
                )}

                {gpsError && (
                  <div
                    role="alert"
                    className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-3 py-2 text-xs text-amber-800 dark:text-amber-300"
                  >
                    {gpsError}
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="pickup-location-input"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Optional landmark
                </label>
                <input
                  id="pickup-location-input"
                  type="text"
                  value={pickupLocation}
                  onChange={(e) => setPickupLocation(e.target.value)}
                  placeholder="Optional landmark, e.g., CMRCET Main Gate"
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white dark:focus:bg-slate-900"
                />
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  {pickupCoords
                    ? 'Optional backup note shown beneath your exact GPS pin.'
                    : 'Used as backup if GPS is unavailable or denied.'}
                </p>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleClosePickupModal}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-sm font-semibold"
                >
                  Confirm Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
