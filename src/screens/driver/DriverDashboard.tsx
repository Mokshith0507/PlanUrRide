import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Route,
  Car,
  IndianRupee,
  History,
  UserCircle,
  ShieldCheck,
  ShieldAlert,
  TrendingUp,
  MapPin,
  LocateFixed,
  Navigation,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Shield,
  Users,
  KeyRound,
  Smartphone,
  Banknote,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useRidePool } from '@/context/RidePoolContext';
import { useDriverData } from '@/hooks/useDriverData';
import { supabase } from '@/lib/supabase';
import { AppLayout } from '@/components/AppLayout';
import { Card } from '@/components/ui/Card';
import { StatusBadge, Spinner } from '@/components/ui/Common';
import { getOffsetDateString, formatCurrency } from '@/lib/utils';
import type {
  PoolMode,
  PoolPaymentMethod,
  Ride,
  UserGender,
} from '@/types';

interface FeedbackState {
  type: 'success' | 'error';
  title: string;
  detail?: string;
}

export function DriverDashboard() {
  const { profile } = useAuth();
  const { driver, loading } = useDriverData(profile?.id);
  const {
    demoSession,
    userName,
    userGender,
    setUserGender,
    isVerified,
    setIsVerified,
    trips,
    bookings,
    poolPayments,
    publishTrip,
    verifyRideOtp,
    completeRideWithPayment,
    completeOrClearTrip,
  } = useRidePool();
  const navigate = useNavigate();

  const [activeRide, setActiveRide] = useState<Ride | null>(null);
  const [poolMode, setPoolMode] = useState<PoolMode>('city_lift');

  // City Lift state
  const [cityFrom, setCityFrom] = useState('');
  const [cityTo, setCityTo] = useState('');
  const [citySeats, setCitySeats] = useState<number>(2);
  const [cityFare, setCityFare] = useState('60');

  // Outstation state
  const minOutstationDate = getOffsetDateString(0);
  const maxOutstationDate = getOffsetDateString(3);
  const [outstationFrom, setOutstationFrom] = useState('');
  const [outstationTo, setOutstationTo] = useState('');
  const [outstationDate, setOutstationDate] = useState(() =>
    getOffsetDateString(1)
  );
  const [outstationSeats, setOutstationSeats] = useState<number>(3);
  const [outstationFare, setOutstationFare] = useState('350');

  // Safety filter (for Female drivers)
  const [womenOnlyPool, setWomenOnlyPool] = useState(true);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);

  // Active posted pool trip, OTP modal & Payment modal
  const [activePoolTripId, setActivePoolTripId] = useState<string | null>(null);
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [rideOtpInput, setRideOtpInput] = useState('');
  const [otpError, setOtpError] = useState<string | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] =
    useState<PoolPaymentMethod>('UPI');
  const [activeTripsNotice, setActiveTripsNotice] = useState<string | null>(null);
  const [highlightActiveTrip, setHighlightActiveTrip] = useState(false);
  const activeTripCardRef = useRef<HTMLDivElement | null>(null);

  const displayName =
    profile?.full_name || userName || demoSession?.fullName || 'Driver';

  useEffect(() => {
    if (driver?.verification_status === 'VERIFIED') {
      setIsVerified(true);
    }
  }, [driver?.verification_status, setIsVerified]);

  const activePoolTrip = useMemo(() => {
    if (activePoolTripId) {
      return (
        trips.find(
          (t) => t.id === activePoolTripId && t.status !== 'COMPLETED'
        ) ?? null
      );
    }
    return (
      trips.find(
        (t) =>
          t.isDriverPosted &&
          (t.status === 'LIVE' || t.status === 'IN_PROGRESS')
      ) ?? null
    );
  }, [trips, activePoolTripId]);

  const activeTripBookings = useMemo(() => {
    if (!activePoolTrip) return [];
    return bookings.filter(
      (b) =>
        b.tripId === activePoolTrip.id &&
        b.status !== 'CANCELLED' &&
        b.status !== 'COMPLETED'
    );
  }, [bookings, activePoolTrip]);

  const totalPoolEarnings = useMemo(
    () => poolPayments.reduce((sum, p) => sum + p.amount, 0),
    [poolPayments]
  );

  const displayedTotalRides = (driver?.total_rides ?? 0) + poolPayments.length;
  const displayedTotalEarnings =
    (driver?.total_earnings ?? 0) + totalPoolEarnings;

  const paymentSummary = useMemo(() => {
    if (!activePoolTrip) {
      return { passengerName: 'Passenger', route: '', amount: 0 };
    }
    const route = `${activePoolTrip.from} → ${activePoolTrip.to}`;
    if (activeTripBookings.length === 0) {
      return {
        passengerName: 'Demo Passenger',
        route,
        amount: activePoolTrip.farePerSeat,
      };
    }
    const passengerName = activeTripBookings
      .map((b) => b.passengerName)
      .join(', ');
    const amount = activeTripBookings.reduce((sum, b) => sum + b.fare, 0);
    return { passengerName, route, amount };
  }, [activePoolTrip, activeTripBookings]);

  useEffect(() => {
    if (!profile?.id) return;

    const fetchActiveRide = async () => {
      const { data } = await supabase
        .from('rides')
        .select('*')
        .eq('driver_id', profile.id)
        .in('status', ['ACTIVE', 'PASSENGER_VERIFIED', 'IN_PROGRESS'])
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (data) {
        setActiveRide(data as Ride);
      }
    };

    fetchActiveRide();

    const channel = supabase
      .channel('driver-active-ride')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'rides',
          filter: `driver_id=eq.${profile.id}`,
        },
        () => fetchActiveRide()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile?.id]);

  const handleModeChange = (mode: PoolMode) => {
    setPoolMode(mode);
    setFeedback(null);
  };

  const effectiveWomenOnly = userGender === 'Female' ? womenOnlyPool : false;

  const handlePublishTrip = () => {
    setFeedback(null);
    setActiveTripsNotice(null);

    if (poolMode === 'city_lift') {
      const fromVal = cityFrom.trim();
      const toVal = cityTo.trim();
      const parsedFare = Number(cityFare);

      if (!fromVal || !toVal) {
        setFeedback({
          type: 'error',
          title: 'Please enter both From and To locations.',
        });
        return;
      }

      if (Number.isNaN(parsedFare) || parsedFare <= 0) {
        setFeedback({
          type: 'error',
          title: 'Please enter a valid cost-share fare (₹).',
        });
        return;
      }

      const created = publishTrip({
        mode: 'city_lift',
        from: fromVal,
        to: toVal,
        seats: citySeats,
        farePerSeat: parsedFare,
        driverName: displayName,
        driverGender: userGender,
        driverVerified: isVerified,
        vehicleType: driver?.bike_model || 'Hyundai i20 (AC)',
        womenOnly: effectiveWomenOnly,
      });
      setActivePoolTripId(created.id);
      setFeedback({
        type: 'success',
        title: 'Live on corridor — ready for matches',
        detail: `${fromVal} → ${toVal} • ${citySeats} ${
          citySeats === 1 ? 'seat' : 'seats'
        } • ₹${parsedFare}${effectiveWomenOnly ? ' • Women-Only Pool' : ''}`,
      });
      return;
    }

    // Outstation mode
    const fromVal = outstationFrom.trim();
    const toVal = outstationTo.trim();
    const parsedFare = Number(outstationFare);

    if (!fromVal || !toVal) {
      setFeedback({
        type: 'error',
        title: 'Please enter both From and To cities.',
      });
      return;
    }

    if (!outstationDate) {
      setFeedback({
        type: 'error',
        title: 'Please select a travel date.',
      });
      return;
    }

    if (Number.isNaN(parsedFare) || parsedFare <= 0) {
      setFeedback({
        type: 'error',
        title: 'Please enter a valid fare per seat (₹).',
      });
      return;
    }

    const created = publishTrip({
      mode: 'outstation',
      from: fromVal,
      to: toVal,
      date: outstationDate,
      seats: outstationSeats,
      farePerSeat: parsedFare,
      driverName: displayName,
      driverGender: userGender,
      driverVerified: isVerified,
      vehicleType: driver?.bike_model || 'Kia Seltos (AC)',
      womenOnly: effectiveWomenOnly,
    });
    setActivePoolTripId(created.id);
    setFeedback({
      type: 'success',
      title: 'Trip posted for booking',
      detail: `${fromVal} → ${toVal} • ${outstationDate} • ${outstationSeats} ${
        outstationSeats === 1 ? 'seat' : 'seats'
      } • ₹${parsedFare}/seat${effectiveWomenOnly ? ' • Women-Only Pool' : ''}`,
    });
  };

  const handleOpenOtpModal = () => {
    setRideOtpInput('');
    setOtpError(null);
    setShowOtpModal(true);
  };

  const handleVerifyRideOtp = (e: FormEvent) => {
    e.preventDefault();
    if (!activePoolTrip) return;

    const result = verifyRideOtp(activePoolTrip.id, rideOtpInput);
    if (!result.ok) {
      setOtpError(result.error || 'Invalid OTP');
      return;
    }

    setShowOtpModal(false);
    setRideOtpInput('');
    setOtpError(null);
    setFeedback({
      type: 'success',
      title: 'Ride started (IN_PROGRESS)',
      detail: 'OTP verified. Passenger booking status updated live.',
    });
  };

  const handleOpenPaymentModal = () => {
    setSelectedPaymentMethod('UPI');
    setShowPaymentModal(true);
  };

  const handleConfirmPayment = () => {
    if (!activePoolTrip) return;

    const recorded = completeRideWithPayment({
      tripId: activePoolTrip.id,
      passengerName: paymentSummary.passengerName,
      route: paymentSummary.route,
      mode: activePoolTrip.mode,
      amount: paymentSummary.amount,
      paymentMethod: selectedPaymentMethod,
    });

    setShowPaymentModal(false);
    setActivePoolTripId(null);
    setFeedback({
      type: 'success',
      title: `Ride completed • ${formatCurrency(recorded.amount)} collected via ${recorded.paymentMethod}`,
      detail: `${recorded.passengerName} • ${recorded.route}`,
    });
  };

  if (loading) {
    return (
      <AppLayout title="PlanUrRide" roleToggle="driver" showLogout>
        <Spinner />
      </AppLayout>
    );
  }

  const handleActiveTripsClick = () => {
    if (activePoolTrip) {
      setActiveTripsNotice(null);
      activeTripCardRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      setHighlightActiveTrip(true);
      window.setTimeout(() => setHighlightActiveTrip(false), 1500);
      return;
    }

    if (activeRide) {
      navigate(`/driver/ride/${activeRide.id}`);
      return;
    }

    setActiveTripsNotice('No active trips yet — Go Live to start');
  };

  const menuItems = [
    {
      label: 'Ride History',
      icon: History,
      path: '/driver/history',
      color: 'text-slate-600 bg-slate-50',
    },
    {
      label: 'Earnings',
      icon: TrendingUp,
      path: '/driver/earnings',
      color: 'text-emerald-600 bg-emerald-50',
    },
    {
      label: 'Profile',
      icon: UserCircle,
      path: '/driver/profile',
      color: 'text-purple-600 bg-purple-50',
    },
  ];

  return (
    <AppLayout title="PlanUrRide" roleToggle="driver" showLogout>
      <div className="space-y-5">

        {/* Top Dashboard Card */}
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
                    onClick={() => setUserGender(g)}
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

          {/* Clean Two-Mode Card: City Lift | Outstation */}
          <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
              <div className="flex items-center gap-1.5 text-slate-700">
                <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Publish Ride
                </span>
              </div>

              <div
                role="tablist"
                aria-label="Trip mode"
                className="grid grid-cols-2 p-1 rounded-xl bg-slate-200/80 w-full sm:w-auto sm:min-w-[240px]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={poolMode === 'city_lift'}
                  onClick={() => handleModeChange('city_lift')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    poolMode === 'city_lift'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  City Lift
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={poolMode === 'outstation'}
                  onClick={() => handleModeChange('outstation')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    poolMode === 'outstation'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Outstation
                </button>
              </div>
            </div>

            {poolMode === 'city_lift' ? (
              <div className="mt-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="city-from"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      From
                    </label>
                    <input
                      id="city-from"
                      type="text"
                      value={cityFrom}
                      onChange={(e) => setCityFrom(e.target.value)}
                      placeholder="Suchitra"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="city-to"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      To
                    </label>
                    <input
                      id="city-to"
                      type="text"
                      value={cityTo}
                      onChange={(e) => setCityTo(e.target.value)}
                      placeholder="Kandlakoya"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-slate-500">Quick fill:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setCityFrom('Suchitra');
                      setCityTo('Kandlakoya');
                    }}
                    className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-medium text-slate-700 hover:border-slate-400 transition-colors"
                  >
                    Suchitra → Kandlakoya
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="city-seats"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      Seats (1–4)
                    </label>
                    <select
                      id="city-seats"
                      value={citySeats}
                      onChange={(e) => setCitySeats(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {[1, 2, 3, 4].map((count) => (
                        <option key={count} value={count}>
                          {count} {count === 1 ? 'Seat' : 'Seats'}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="city-fare"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      Cost-share Fare (₹)
                    </label>
                    <input
                      id="city-fare"
                      type="number"
                      min={1}
                      inputMode="numeric"
                      value={cityFare}
                      onChange={(e) => setCityFare(e.target.value)}
                      placeholder="60"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-2.5">
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                  <div className="col-span-2 sm:col-span-3">
                    <label
                      htmlFor="outstation-from"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      From
                    </label>
                    <input
                      id="outstation-from"
                      type="text"
                      value={outstationFrom}
                      onChange={(e) => setOutstationFrom(e.target.value)}
                      placeholder="Metpally"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="col-span-2 sm:col-span-3">
                    <label
                      htmlFor="outstation-to"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      To
                    </label>
                    <input
                      id="outstation-to"
                      type="text"
                      value={outstationTo}
                      onChange={(e) => setOutstationTo(e.target.value)}
                      placeholder="Hyderabad"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="col-span-2 sm:col-span-2">
                    <label
                      htmlFor="outstation-date"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      Date (1–3 days)
                    </label>
                    <input
                      id="outstation-date"
                      type="date"
                      min={minOutstationDate}
                      max={maxOutstationDate}
                      value={outstationDate}
                      onChange={(e) => setOutstationDate(e.target.value)}
                      className="w-full px-2.5 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="col-span-1 sm:col-span-2">
                    <label
                      htmlFor="outstation-seats"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      Seats (1–6)
                    </label>
                    <select
                      id="outstation-seats"
                      value={outstationSeats}
                      onChange={(e) => setOutstationSeats(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {[1, 2, 3, 4, 5, 6].map((count) => (
                        <option key={count} value={count}>
                          {count} {count === 1 ? 'Seat' : 'Seats'}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-span-1 sm:col-span-2">
                    <label
                      htmlFor="outstation-fare"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      Fare per seat (₹)
                    </label>
                    <input
                      id="outstation-fare"
                      type="number"
                      min={1}
                      inputMode="numeric"
                      value={outstationFare}
                      onChange={(e) => setOutstationFare(e.target.value)}
                      placeholder="350"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-slate-500">Quick fill:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setOutstationFrom('Metpally');
                      setOutstationTo('Hyderabad');
                    }}
                    className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-medium text-slate-700 hover:border-slate-400 transition-colors"
                  >
                    Metpally → Hyderabad
                  </button>
                </div>
              </div>
            )}

            {/* Safety Filter: Women-Only Pool for Female drivers */}
            <div className="mt-3.5">
              {userGender === 'Female' ? (
                <div
                  className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border transition-colors ${
                    womenOnlyPool
                      ? 'bg-rose-50/80 border-rose-200'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                        womenOnlyPool
                          ? 'bg-rose-100 text-rose-600'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <Shield size={16} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs sm:text-sm font-semibold text-slate-800">
                          Women-Only Pool
                        </span>
                        {womenOnlyPool && (
                          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-rose-100 text-rose-700">
                            ON
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 truncate">
                        {womenOnlyPool
                          ? 'Verified female riders only'
                          : 'Open to all verified riders'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={womenOnlyPool}
                    aria-label="Women-Only Pool"
                    onClick={() => setWomenOnlyPool((prev) => !prev)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 ${
                      womenOnlyPool
                        ? 'bg-rose-600 focus:ring-rose-500'
                        : 'bg-slate-300 focus:ring-slate-400'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                        womenOnlyPool ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white border border-slate-200">
                  <div className="flex items-center gap-2 text-slate-700">
                    <ShieldCheck size={16} className="text-blue-600 shrink-0" />
                    <span className="text-xs font-semibold">
                      Verified Standard Pool
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    Open to verified riders
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handlePublishTrip}
              className="w-full mt-3.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-[0.99] text-white text-sm font-semibold transition-all flex items-center justify-center gap-2"
            >
              {poolMode === 'city_lift' ? (
                <>
                  <Route size={16} />
                  Go Live
                </>
              ) : (
                <>
                  <Car size={16} />
                  Post Trip
                </>
              )}
            </button>

            {feedback && (
              <div
                role="status"
                className={`mt-3 px-3.5 py-2.5 rounded-xl border text-xs flex items-start gap-2 ${
                  feedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-amber-50 border-amber-200 text-amber-800'
                }`}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle2
                    size={16}
                    className="text-emerald-600 shrink-0 mt-0.5"
                  />
                ) : (
                  <AlertCircle
                    size={16}
                    className="text-amber-600 shrink-0 mt-0.5"
                  />
                )}
                <div className="min-w-0">
                  <p className="font-semibold">{feedback.title}</p>
                  {feedback.detail && (
                    <p className="text-[11px] opacity-90 mt-0.5 break-words">
                      {feedback.detail}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Rides + Earnings Stats */}
          <div className="grid grid-cols-2 gap-3 mt-4">
            <div className="text-center p-3 rounded-xl bg-slate-50 border border-slate-100">
              <Car className="w-5 h-5 text-slate-700 mx-auto mb-1" />
              <p className="text-lg font-bold text-slate-900">
                {displayedTotalRides}
              </p>
              <p className="text-xs text-slate-500">Rides</p>
            </div>

            <button
              type="button"
              onClick={() => navigate('/driver/earnings')}
              className="text-center p-3 rounded-xl bg-emerald-50/70 border border-emerald-100 hover:bg-emerald-50 transition-colors cursor-pointer"
            >
              <IndianRupee className="w-5 h-5 text-emerald-600 mx-auto mb-1" />
              <p className="text-lg font-bold text-slate-900">
                {formatCurrency(displayedTotalEarnings)}
              </p>
              <p className="text-xs text-emerald-700 font-medium">Earnings</p>
            </button>
          </div>
        </Card>

        {/* Active Pool Trip Card with OTP Start Ride */}
        {activePoolTrip && (
          <div ref={activeTripCardRef}>
            <Card
              className={`p-4 sm:p-5 border-blue-200 bg-blue-50/60 transition-all ${
                highlightActiveTrip ? 'ring-2 ring-blue-500 ring-offset-2' : ''
              }`}
            >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <Route size={20} />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-white text-slate-800 border border-slate-200">
                      {activePoolTrip.mode === 'city_lift'
                        ? 'City Lift'
                        : 'Outstation'}
                    </span>
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                        activePoolTrip.status === 'IN_PROGRESS'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {activePoolTrip.status === 'IN_PROGRESS'
                        ? 'IN_PROGRESS • Ride Started'
                        : 'LIVE'}
                    </span>
                    {activePoolTrip.womenOnly && (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                        Women-Only Pool
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 mt-1">
                    {activePoolTrip.from} → {activePoolTrip.to}
                  </h3>
                </div>
              </div>

              <div className="text-right">
                <p className="text-base font-bold text-slate-900">
                  ₹{activePoolTrip.farePerSeat}
                </p>
                <p className="text-[11px] text-slate-500">
                  {activePoolTrip.seatsAvailable}/{activePoolTrip.seatsTotal} seats left
                </p>
              </div>
            </div>

            {activeTripBookings.length > 0 && (
              <div className="mt-3 p-3 rounded-xl bg-white border border-slate-200 space-y-2.5">
                <p className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Users size={14} className="text-slate-900" />
                  Booked Co-Passengers ({activeTripBookings.length})
                </p>
                {activeTripBookings.map((b) => {
                  const hasGps =
                    typeof b.pickupLat === 'number' &&
                    typeof b.pickupLng === 'number';
                  const landmark = b.pickupLocation?.trim();
                  const fallbackPickup = landmark || activePoolTrip.from;
                  const directionsUrl = hasGps
                    ? `https://www.google.com/maps/dir/?api=1&destination=${b.pickupLat},${b.pickupLng}`
                    : '';
                  const searchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    fallbackPickup
                  )}`;
                  return (
                    <div
                      key={b.id}
                      className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-slate-900">
                          {b.passengerName}{' '}
                          <span className="font-medium text-slate-500">
                            ({b.passengerGender})
                          </span>
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            b.status === 'RIDE_STARTED'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-blue-100 text-blue-700'
                          }`}
                        >
                          {b.status === 'RIDE_STARTED'
                            ? 'Ride Started ✓'
                            : 'Booked (OTP ready)'}
                        </span>
                      </div>

                      {hasGps ? (
                        <div className="pt-2 border-t border-slate-200/70 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="space-y-1 min-w-0">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                                <LocateFixed size={11} className="shrink-0" />
                                Exact GPS Location
                              </span>
                              <p className="text-xs font-mono font-semibold text-slate-900">
                                {b.pickupLat?.toFixed(4)},{' '}
                                {b.pickupLng?.toFixed(4)}
                                {typeof b.pickupAccuracy === 'number' && (
                                  <span className="font-sans font-medium text-emerald-700 ml-1.5">
                                    ±{Math.round(b.pickupAccuracy)}m
                                  </span>
                                )}
                              </p>
                            </div>

                            <a
                              href={directionsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors shrink-0"
                            >
                              <Navigation size={13} className="text-emerald-400" />
                              <span>Navigate to Passenger</span>
                              <ExternalLink size={11} className="opacity-75" />
                            </a>
                          </div>

                          {landmark && (
                            <p className="text-xs text-slate-600 flex items-center gap-1">
                              <MapPin
                                size={12}
                                className="text-slate-400 shrink-0"
                              />
                              <span className="break-words">
                                Landmark: {landmark}
                              </span>
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-200/70">
                          <div className="flex items-start gap-1.5 min-w-0">
                            <MapPin
                              size={14}
                              className="text-emerald-600 shrink-0 mt-0.5"
                            />
                            <div className="min-w-0">
                              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                                Pickup Location
                              </p>
                              <p className="text-xs font-semibold text-slate-900 break-words">
                                {fallbackPickup}
                              </p>
                            </div>
                          </div>

                          <a
                            href={searchUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50 text-slate-900 text-[11px] font-semibold transition-colors shrink-0"
                          >
                            <MapPin size={12} className="text-emerald-600" />
                            <span>Open in Google Maps</span>
                            <ExternalLink
                              size={11}
                              className="text-slate-400"
                            />
                          </a>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 mt-4">
              {activePoolTrip.status === 'LIVE' ? (
                <button
                  type="button"
                  onClick={handleOpenOtpModal}
                  className="flex-1 min-w-[160px] px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <KeyRound size={16} />
                  Start Ride (Verify OTP)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleOpenPaymentModal}
                  className="flex-1 min-w-[180px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all"
                >
                  <CheckCircle2 size={16} />
                  End Ride & Collect Payment
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  completeOrClearTrip(activePoolTrip.id);
                  setActivePoolTripId(null);
                  setFeedback(null);
                }}
                className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs sm:text-sm font-semibold transition-colors"
              >
                End / New Trip
              </button>
            </div>
            </Card>
          </div>
        )}

        {/* Existing Supabase Active Ride banner */}
        {activeRide && (
          <Card
            className="p-4 border-blue-200 bg-blue-50"
            onClick={() => navigate(`/driver/ride/${activeRide.id}`)}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center">
                  <Route className="w-5 h-5 text-white" />
                </div>

                <div>
                  <p className="font-semibold text-slate-900">
                    Active Ride: {activeRide.ride_code}
                  </p>

                  <p className="text-sm text-slate-600">
                    {activeRide.starting_location} → {activeRide.destination}
                  </p>
                </div>
              </div>

              <StatusBadge status={activeRide.status} />
            </div>
          </Card>
        )}

        {/* Navigation Menu Grid (2x2 balanced) */}
        <div className="grid grid-cols-2 gap-4">
          <Card
            className={`p-5 flex flex-col items-center justify-center gap-2.5 text-center ${
              activePoolTrip || activeRide ? 'border-blue-200 bg-blue-50/30' : ''
            }`}
            onClick={handleActiveTripsClick}
          >
            <div className="relative w-12 h-12 rounded-xl flex items-center justify-center text-blue-600 bg-blue-50">
              <Route size={24} />
              {(activePoolTrip || activeRide) && (
                <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white" />
              )}
            </div>

            <span className="text-sm font-semibold text-slate-700">
              Active Trips
            </span>

            {activeTripsNotice && !activePoolTrip && !activeRide && (
              <span className="text-[11px] font-medium text-slate-500 leading-tight">
                {activeTripsNotice}
              </span>
            )}
          </Card>

          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <Card
                key={item.label}
                className="p-5 flex flex-col items-center justify-center gap-3"
                onClick={() => navigate(item.path)}
              >
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center ${item.color}`}
                >
                  <Icon size={24} />
                </div>

                <span className="text-sm font-semibold text-slate-700">
                  {item.label}
                </span>
              </Card>
            );
          })}
        </div>

      </div>

      {/* 4-Digit Ride OTP Verification Modal */}
      {showOtpModal && activePoolTrip && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="otp-modal-title"
        >
          <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <KeyRound size={18} />
                </div>
                <h3
                  id="otp-modal-title"
                  className="text-base font-bold text-slate-900"
                >
                  Verify Passenger Ride OTP
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowOtpModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-slate-500 mb-4">
              {activeTripBookings.some((b) => b.status === 'BOOKED')
                ? 'Ask the passenger for the 4-digit Ride OTP on their Booking Card to start the ride.'
                : 'No passenger has booked yet. Book a seat on the Passenger view for a live OTP, or enter 1234 for quick demo.'}
            </p>

            <form onSubmit={handleVerifyRideOtp} className="space-y-3">
              <div>
                <label
                  htmlFor="ride-otp-input"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  4-Digit Ride OTP
                </label>
                <input
                  id="ride-otp-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={rideOtpInput}
                  onChange={(e) =>
                    setRideOtpInput(e.target.value.replace(/\D/g, ''))
                  }
                  placeholder="Enter 4-digit OTP"
                  className="w-full px-4 py-2.5 text-center text-lg font-bold tracking-[0.4em] rounded-xl border border-slate-300 bg-slate-50 text-slate-900 outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                  autoFocus
                />
              </div>

              {otpError && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-600">
                  {otpError}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowOtpModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
                >
                  Start Ride
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* End Ride & Record Payment Modal */}
      {showPaymentModal && activePoolTrip && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="payment-modal-title"
        >
          <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <IndianRupee size={18} />
                </div>
                <h3
                  id="payment-modal-title"
                  className="text-base font-bold text-slate-900"
                >
                  Collect Ride Payment
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPaymentModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2 mb-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-500">Passenger</span>
                <span className="font-semibold text-slate-900 text-right">
                  {paymentSummary.passengerName}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-500">Route</span>
                <span className="font-semibold text-slate-900 text-right">
                  {paymentSummary.route}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200">
                <span className="text-xs font-medium text-slate-600">
                  Total Fare
                </span>
                <span className="text-xl font-extrabold text-slate-900">
                  {formatCurrency(paymentSummary.amount)}
                </span>
              </div>
            </div>

            <div className="mb-4">
              <p className="text-xs font-semibold text-slate-700 mb-2">
                Select Payment Method
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedPaymentMethod('UPI')}
                  className={`py-3 px-3 rounded-xl border-2 text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                    selectedPaymentMethod === 'UPI'
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Smartphone size={16} />
                  <span>UPI</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPaymentMethod('Cash')}
                  className={`py-3 px-3 rounded-xl border-2 text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                    selectedPaymentMethod === 'Cash'
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Banknote size={16} />
                  <span>Cash</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleConfirmPayment}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-[0.99] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all"
            >
              <CheckCircle2 size={16} />
              Confirm Payment & Complete Ride
            </button>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
