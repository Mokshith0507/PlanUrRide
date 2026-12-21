import type { PoolMode, PoolPaymentMethod } from '@/types';

export interface HistoryDisplayItem {
  id: string;
  code: string;
  route: string;
  mode?: PoolMode;
  counterpartyName: string;
  date: string;
  fare: number;
  status: string;
  paymentMethod?: PoolPaymentMethod;
  source: 'local' | 'supabase';
  rideId?: string;
}

export const DEMO_PAST_RIDES_SEED: HistoryDisplayItem[] = [
  {
    id: 'demo-hist-1',
    code: 'PUR-1042',
    route: 'Suchitra → Kandlakoya',
    mode: 'city_lift',
    counterpartyName: 'Ananya Reddy',
    date: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
    fare: 55,
    status: 'COMPLETED',
    paymentMethod: 'UPI',
    source: 'local',
  },
  {
    id: 'demo-hist-2',
    code: 'PUR-1038',
    route: 'Metpally → Hyderabad',
    mode: 'outstation',
    counterpartyName: 'Priya Sharma',
    date: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(),
    fare: 350,
    status: 'COMPLETED',
    paymentMethod: 'Cash',
    source: 'local',
  },
  {
    id: 'demo-hist-3',
    code: 'PUR-1031',
    route: 'Kukatpally → Hitech City',
    mode: 'city_lift',
    counterpartyName: 'Vikram Nair',
    date: new Date(Date.now() - 1000 * 60 * 60 * 50).toISOString(),
    fare: 70,
    status: 'COMPLETED',
    paymentMethod: 'UPI',
    source: 'local',
  },
];

export function withTimeout<T>(promise: Promise<T>, ms = 4000): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      window.setTimeout(() => reject(new Error('Request timed out')), ms);
    }),
  ]);
}
