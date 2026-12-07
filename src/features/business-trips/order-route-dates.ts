import type { Order } from '@/lib/types';
import { formatDate } from '@/utils/format';

export function orderRouteDates(order: Order | undefined, type: 'Pakrovimas' | 'Iškrovimas') {
  return order?.routePoints.filter(point => point.type === type)
    .map(point => [formatDate(point.date || null), point.country].filter(Boolean).join(' · '))
    .join(', ') || '—';
}
