import { useMemo, useState } from 'react';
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

  const displayName =
    profile?.full_name || userName || demoSession?.fullName || 'Passenger';

  const activeWomenOnly = userGender === 'Female' && womenOnlyFilter;

  const activeBookings = useMemo(
    () => bookings.filter((b) => b.status !== 'CANCELLED'),
    [bookings]
  );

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

  const handleBookSeat = (tripId: string) => {
    setBookingError(null);
    setNotifyToast(null);
    const result = bookSeat(tripId, displayName, userGender);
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
      color: 'text-slate-600 bg-slate-50',
    },
    {
      label: 'Payments',
      icon: Wallet,
      path: '/passenger/payments',
      color: 'text-emerald-600 bg-emerald-50',
    },
    {
      label: 'Profile',
      icon: UserCircle,
      path: '/passenger/profile',
      color: 'text-purple-600 bg-purple-50',
    },
  ];

  return (
    <AppLayout title="PlanUrRide" roleToggle="passenger" showLogout>
      <div className="space-y-5">
        {/* Welcome + Gender + Interactive Verification Badge */}
        <Card className="p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm text-slate-500">Welcome back,</p>
              <h2 className="text-xl font-bold text-slate-900 truncate">
                {displayName}
              </h2>

              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                <span className="text-[11px] font-medium text-slate-500 mr-0.5">
                  Gender:
                </span>
                {(['Female', 'Male', 'Other'] as UserGender[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => handleGenderChange(g)}
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border transition-colors ${
                      userGender === g
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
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
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-colors cursor-pointer"
                >
                  <ShieldCheck size={16} className="text-emerald-600 shrink-0" />
                  <span className="text-xs font-semibold text-emerald-700">
                    Verified ✓
                  </span>
                </button>
                <span className="text-[11px] font-medium text-emerald-600 px-1">
                  One-time ID verified
                </span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsVerified(true)}
                title="Click to verify ID for demo"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 hover:bg-amber-100 transition-colors cursor-pointer"
              >
                <ShieldAlert size={16} className="text-amber-600 shrink-0" />
                <span className="text-xs font-semibold text-amber-700">
                  Pending Verification
                </span>
              </button>
            )}
          </div>
        </Card>

        {/* Confirmed Booking Card(s) with 4-Digit Ride OTP */}
        {activeBookings.length > 0 && (
          <div className="space-y-3">
            {activeBookings.map((booking) => (
              <Card
                key={booking.id}
                className={`p-4 sm:p-5 border-2 ${
                  booking.status === 'RIDE_STARTED'
                    ? 'border-emerald-300 bg-emerald-50/50'
                    : 'border-blue-300 bg-blue-50/50'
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
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white border border-slate-200 text-slate-700">
                        {booking.mode === 'city_lift'
                          ? 'City Lift'
                          : 'Outstation'}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 mt-2">
                      {booking.routeLabel}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {booking.departureLabel}
                    </p>
                  </div>

                  {/* Prominent 4-digit Ride OTP */}
                  <div className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 shadow-xs text-center">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      Ride Start OTP
                    </p>
                    <p className="text-xl font-extrabold tracking-[0.25em] text-slate-900 mt-0.5">
                      {booking.otp}
                    </p>
                  </div>
                </div>

                {/* Driver details */}
                <div className="mt-3 p-3 rounded-xl bg-white border border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold text-slate-900">
                        {booking.driverName}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700">
                        {booking.driverGender}
                      </span>
                      {booking.driverVerified && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Verified ✓
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      {booking.vehicleType} • Fare: ₹{booking.fare}
                    </p>
                  </div>

                  {booking.status === 'BOOKED' && (
                    <button
                      type="button"
                      onClick={() => cancelBooking(booking.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold transition-colors"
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
              <MapPin className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-900">Search Ride</h3>
            </div>

            <div
              role="tablist"
              aria-label="Search ride mode"
              className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 w-full sm:w-auto sm:min-w-[240px]"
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
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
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
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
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
                className="block text-xs font-medium text-slate-600 mb-1"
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
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label
                htmlFor="search-to"
                className="block text-xs font-medium text-slate-600 mb-1"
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
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {searchMode === 'outstation' && (
              <div>
                <label
                  htmlFor="search-date"
                  className="block text-xs font-medium text-slate-600 mb-1"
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
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white text-slate-900 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}
          </div>

          {/* Quick-Tap Route Chips */}
          <div className="flex flex-wrap items-center gap-2 mt-3">
            <span className="text-[11px] font-medium text-slate-500">
              Quick routes:
            </span>
            <button
              type="button"
              onClick={() =>
                handleQuickRoute('city_lift', 'Suchitra', 'Kandlakoya')
              }
              className="px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition-colors"
            >
              Suchitra → Kandlakoya
            </button>
            <button
              type="button"
              onClick={() =>
                handleQuickRoute('outstation', 'Metpally', 'Hyderabad')
              }
              className="px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition-colors"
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
                className="px-2.5 py-1 rounded-full border border-slate-200 text-slate-500 hover:text-slate-800 text-xs font-medium"
              >
                Show all
              </button>
            )}
          </div>

          {/* Women-Only Pool Filter Toggle */}
          <div
            className={`mt-4 flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border transition-colors ${
              activeWomenOnly
                ? 'bg-rose-50/80 border-rose-200'
                : 'bg-slate-50 border-slate-200/80'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  activeWomenOnly
                    ? 'bg-rose-100 text-rose-600'
                    : 'bg-white text-slate-500 border border-slate-200'
                }`}
              >
                <Shield size={16} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs sm:text-sm font-semibold text-slate-800">
                    Women-Only Pool
                  </span>
                  {activeWomenOnly && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-rose-100 text-rose-700">
                      ON
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 truncate">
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
                activeWomenOnly ? 'bg-rose-600' : 'bg-slate-300'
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
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs font-medium text-amber-800">
            {bookingError}
          </div>
        )}

        {notifyToast && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-medium text-emerald-800 flex items-center gap-2">
            <BellRing size={16} className="text-emerald-600 shrink-0" />
            <span>{notifyToast}</span>
          </div>
        )}

        {/* Matching Rides List */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-sm font-bold text-slate-800">
              Matching Rides ({matchingTrips.length})
            </h3>
            <span className="text-xs text-slate-500">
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
                      <span className="text-sm sm:text-base font-bold text-slate-900">
                        {trip.driverName}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          trip.driverGender === 'Female'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {trip.driverGender}
                      </span>
                      {trip.driverVerified && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Verified ✓
                        </span>
                      )}
                      {trip.isDriverPosted && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                          <Sparkles size={10} />
                          Live Driver
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                        {trip.mode === 'city_lift' ? 'City Lift' : 'Outstation'}
                      </span>
                      {trip.womenOnly && (
                        <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 text-[11px] font-semibold">
                          Women-Only Pool
                        </span>
                      )}
                    </div>

                    <p className="text-sm font-semibold text-slate-900 flex items-center gap-1.5 pt-0.5">
                      <Route size={15} className="text-blue-600 shrink-0" />
                      <span>
                        {trip.from} → {trip.to}
                      </span>
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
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

                  <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                    <div className="flex items-center text-lg font-extrabold text-slate-900">
                      <IndianRupee size={16} className="text-emerald-600" />
                      <span>{trip.farePerSeat}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleBookSeat(trip.id)}
                      className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-[0.98] text-white text-xs sm:text-sm font-semibold transition-all"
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
                  <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
                    <Shield size={24} />
                  </div>
                  <h4 className="text-sm sm:text-base font-bold text-slate-900">
                    No female driver available on this route right now
                  </h4>
                  <p className="text-xs text-slate-500">
                    We prioritize your Women-Only Pool preference. You can get an instant alert or view all verified drivers.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        setNotifyToast(
                          'Alert enabled! We will notify you as soon as a verified female driver is available on this route.'
                        )
                      }
                      className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                    >
                      <BellRing size={14} />
                      Notify when female driver is available
                    </button>
                    <button
                      type="button"
                      onClick={() => setWomenOnlyFilter(false)}
                      className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
                    >
                      View all verified drivers
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 py-4">
                  <Car size={32} className="text-slate-300 mx-auto" />
                  <p className="text-sm font-semibold text-slate-700">
                    No matching rides found
                  </p>
                  <p className="text-xs text-slate-500">
                    Try clearing the route filter or switching between City Lift and Outstation.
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
                <span className="text-xs font-semibold text-slate-700 text-center">
                  {item.label}
                </span>
              </Card>
            );
          })}
        </div>
      </div>
    </AppLayout>
  );
}
