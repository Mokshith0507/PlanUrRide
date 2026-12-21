import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  History,
  MapPin,
  IndianRupee,
  ChevronRight,
  Clock,
  User,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useRidePool } from '@/context/RidePoolContext';
import { supabase } from '@/lib/supabase';
import { AppLayout } from '@/components/AppLayout';
import { Card } from '@/components/ui/Card';
import { StatusBadge, EmptyState } from '@/components/ui/Common';
import { formatCurrency, formatDate } from '@/lib/utils';
import {
  DEMO_PAST_RIDES_SEED,
  withTimeout,
  type HistoryDisplayItem,
} from '@/lib/rideHistory';
import type { Ride } from '@/types';

export function DriverHistory() {
  const { profile } = useAuth();
  const { trips, poolPayments, syncFromStorage } = useRidePool();
  const navigate = useNavigate();
  const [supabaseRides, setSupabaseRides] = useState<Ride[]>([]);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    syncFromStorage();
  }, [syncFromStorage]);

  useEffect(() => {
    if (!profile?.id) {
      setSyncing(false);
      return;
    }

    let active = true;
    const fetchRides = async () => {
      setSyncing(true);
      try {
        const result = await withTimeout(
          Promise.resolve(
            supabase
              .from('rides')
              .select('*')
              .eq('driver_id', profile.id)
              .order('created_at', { ascending: false })
          ),
          4000
        );

        if (active && !result.error && Array.isArray(result.data)) {
          setSupabaseRides(result.data as Ride[]);
        }
      } catch {
        // Ignore Supabase errors/timeouts so localStorage history renders cleanly
      } finally {
        if (active) {
          setSyncing(false);
        }
      }
    };

    fetchRides();
    return () => {
      active = false;
    };
  }, [profile?.id]);

  const historyItems = useMemo<HistoryDisplayItem[]>(() => {
    const items: HistoryDisplayItem[] = [];
    const seenPaymentRoutes = new Set<string>();

    for (const p of poolPayments) {
      seenPaymentRoutes.add(`${p.route}|${p.amount}`);
      items.push({
        id: `pay-${p.id}`,
        code: p.id.startsWith('seed-')
          ? `PUR-${p.id.replace(/\D/g, '').padStart(4, '104')}`
          : `PUR-${p.id.slice(-4).toUpperCase()}`,
        route: p.route,
        mode: p.mode,
        counterpartyName: p.passengerName,
        date: p.date,
        fare: p.amount,
        status: 'COMPLETED',
        paymentMethod: p.paymentMethod,
        source: 'local',
      });
    }

    for (const trip of trips) {
      if (
        !trip.isDriverPosted ||
        (trip.status !== 'COMPLETED' && trip.status !== 'CANCELLED')
      ) {
        continue;
      }
      const route = `${trip.from} → ${trip.to}`;
      if (seenPaymentRoutes.has(`${route}|${trip.farePerSeat}`)) continue;
      items.push({
        id: `trip-${trip.id}`,
        code: `PUR-${trip.id.slice(-4).toUpperCase()}`,
        route,
        mode: trip.mode,
        counterpartyName: 'Co-Passenger',
        date: trip.createdAt,
        fare: trip.farePerSeat,
        status: trip.status,
        source: 'local',
      });
    }

    for (const ride of supabaseRides) {
      items.push({
        id: `sb-${ride.id}`,
        code: ride.ride_code,
        route: `${ride.starting_location} → ${ride.destination}`,
        counterpartyName: ride.passenger_name || 'No passenger',
        date: ride.created_at,
        fare: ride.fare,
        status: ride.status,
        source: 'supabase',
        rideId: ride.id,
      });
    }

    for (const seed of DEMO_PAST_RIDES_SEED) {
      const alreadyPresent = items.some(
        (item) => item.route === seed.route && item.fare === seed.fare
      );
      if (!alreadyPresent) {
        items.push(seed);
      }
    }

    return items.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }, [poolPayments, trips, supabaseRides]);

  return (
    <AppLayout title="Ride History" showBack showLogout>
      {historyItems.length === 0 && !syncing ? (
        <EmptyState
          icon={<History size={40} />}
          title="No past rides yet"
          message="Your completed and active rides will appear here."
        />
      ) : (
        <div className="space-y-3">
          {syncing && (
            <p className="text-[11px] text-slate-400 dark:text-slate-500 text-center">
              Syncing latest rides…
            </p>
          )}
          {historyItems.map((item) => (
            <Card
              key={item.id}
              className="p-4"
              onClick={
                item.source === 'supabase' && item.rideId
                  ? () => navigate(`/driver/ride/${item.rideId}`)
                  : undefined
              }
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-slate-900 dark:text-white text-sm">
                    {item.code}
                  </span>
                  {item.mode && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                      {item.mode === 'city_lift' ? 'City Lift' : 'Outstation'}
                    </span>
                  )}
                  {item.paymentMethod && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                        item.paymentMethod === 'UPI'
                          ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                      }`}
                    >
                      {item.paymentMethod}
                    </span>
                  )}
                </div>
                <StatusBadge status={item.status} />
              </div>

              <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200 font-medium mb-2">
                <MapPin
                  size={14}
                  className="text-emerald-600 dark:text-emerald-400 shrink-0"
                />
                <span className="truncate">{item.route}</span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <User size={13} className="text-slate-400 dark:text-slate-500" />
                    {item.counterpartyName}
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-400 dark:text-slate-500">
                    <Clock size={12} />
                    {formatDate(item.date)}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <IndianRupee
                    size={14}
                    className="text-emerald-600 dark:text-emerald-400"
                  />
                  <span className="font-bold text-slate-900 dark:text-white text-sm">
                    {formatCurrency(item.fare)}
                  </span>
                  {item.source === 'supabase' && (
                    <ChevronRight
                      size={16}
                      className="text-slate-300 dark:text-slate-600 ml-0.5"
                    />
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </AppLayout>
  );
}
