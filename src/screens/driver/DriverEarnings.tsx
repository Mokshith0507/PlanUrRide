import { useEffect, useMemo, useState } from 'react';
import {
  TrendingUp,
  IndianRupee,
  Smartphone,
  Banknote,
  Clock,
  Route,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useRidePool } from '@/context/RidePoolContext';
import { useDriverData } from '@/hooks/useDriverData';
import { supabase } from '@/lib/supabase';
import { AppLayout } from '@/components/AppLayout';
import { Card } from '@/components/ui/Card';
import { Spinner, EmptyState } from '@/components/ui/Common';
import { formatCurrency, formatDate } from '@/lib/utils';
import type { Payment, PoolMode, PoolPaymentMethod } from '@/types';

interface EarningsEntry {
  id: string;
  passengerName: string;
  route: string;
  mode: PoolMode;
  date: string;
  amount: number;
  paymentMethod: PoolPaymentMethod;
}

export function DriverEarnings() {
  const { profile } = useAuth();
  const { driver, loading } = useDriverData(profile?.id);
  const { poolPayments } = useRidePool();
  const [supabasePayments, setSupabasePayments] = useState<Payment[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(true);

  useEffect(() => {
    if (!profile?.id) {
      setPaymentsLoading(false);
      return;
    }

    const fetchPayments = async () => {
      try {
        const { data, error } = await supabase
          .from('payments')
          .select('*')
          .eq('driver_id', profile.id)
          .eq('payment_status', 'COMPLETED')
          .order('created_at', { ascending: false });

        if (!error && data) {
          setSupabasePayments(data as Payment[]);
        }
      } catch {
        // Ignore Supabase fetch errors in demo/offline mode
      } finally {
        setPaymentsLoading(false);
      }
    };

    fetchPayments();
  }, [profile?.id]);

  const combinedPayments = useMemo<EarningsEntry[]>(() => {
    const localEntries: EarningsEntry[] = poolPayments.map((p) => ({
      id: p.id,
      passengerName: p.passengerName,
      route: p.route,
      mode: p.mode,
      date: p.date,
      amount: p.amount,
      paymentMethod: p.paymentMethod,
    }));

    const remoteEntries: EarningsEntry[] = supabasePayments.map((p) => ({
      id: `sb-${p.id}`,
      passengerName: p.payment_code,
      route: 'Completed Ride',
      mode: 'city_lift',
      date: p.created_at,
      amount: p.amount,
      paymentMethod: p.payment_method === 'UPI' ? 'UPI' : 'Cash',
    }));

    return [...localEntries, ...remoteEntries].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }, [poolPayments, supabasePayments]);

  const { totalEarnings, upiCollected, cashCollected } = useMemo(() => {
    let upi = 0;
    let cash = 0;
    for (const p of combinedPayments) {
      if (p.paymentMethod === 'UPI') {
        upi += p.amount;
      } else {
        cash += p.amount;
      }
    }
    const baseTotal = upi + cash;
    const total = Math.max(
      baseTotal,
      (driver?.total_earnings ?? 0) +
        poolPayments.reduce((s, p) => s + p.amount, 0)
    );
    return {
      totalEarnings: total,
      upiCollected: upi,
      cashCollected: cash,
    };
  }, [combinedPayments, driver?.total_earnings, poolPayments]);

  if (loading || paymentsLoading) {
    return (
      <AppLayout title="Earnings" showBack showLogout>
        <Spinner />
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Earnings" showBack showLogout>
      <div className="space-y-5">
        {/* Three Summary Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Card className="p-4 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Total Earnings
              </span>
              <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-slate-900 dark:text-slate-100" />
              </div>
            </div>
            <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {formatCurrency(totalEarnings)}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              {combinedPayments.length}{' '}
              {combinedPayments.length === 1 ? 'payment' : 'payments'} recorded
            </p>
          </Card>

          <Card className="p-4 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                UPI Collected
              </span>
              <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 flex items-center justify-center">
                <Smartphone className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">
              {formatCurrency(upiCollected)}
            </p>
            <p className="text-[11px] text-blue-600 dark:text-blue-400 font-medium mt-1">
              Instant digital transfers
            </p>
          </Card>

          <Card className="p-4 border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/40 dark:bg-emerald-950/30">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                Cash Collected
              </span>
              <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-900/60 flex items-center justify-center">
                <Banknote className="w-4 h-4 text-emerald-700 dark:text-emerald-300" />
              </div>
            </div>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">
              {formatCurrency(cashCollected)}
            </p>
            <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium mt-1">
              Paid directly on drop
            </p>
          </Card>
        </div>

        {/* Recent Payments List */}
        <div>
          <div className="flex items-center justify-between mb-3 px-0.5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Recent Payments
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Newest first
            </span>
          </div>

          {combinedPayments.length === 0 ? (
            <Card className="p-5">
              <EmptyState
                icon={<IndianRupee size={40} />}
                title="No payments yet"
                message="Your earnings will appear here after you complete rides."
              />
            </Card>
          ) : (
            <div className="space-y-3">
              {combinedPayments.map((payment) => (
                <Card key={payment.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {payment.passengerName}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                          {payment.mode === 'city_lift'
                            ? 'City Lift'
                            : 'Outstation'}
                        </span>
                      </div>

                      <p className="text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                        <Route size={13} className="text-slate-400 shrink-0" />
                        <span className="truncate">{payment.route}</span>
                      </p>

                      <div className="flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500">
                        <Clock size={12} />
                        <span>{formatDate(payment.date)}</span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <span className="text-base font-extrabold text-slate-900 dark:text-white">
                        {formatCurrency(payment.amount)}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          payment.paymentMethod === 'UPI'
                            ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                        }`}
                      >
                        {payment.paymentMethod === 'UPI' ? (
                          <Smartphone size={11} />
                        ) : (
                          <Banknote size={11} />
                        )}
                        {payment.paymentMethod}
                      </span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
