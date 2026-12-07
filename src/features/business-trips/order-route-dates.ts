import type { RoutePoint } from '@/lib/types';
import { formatDate } from '@/utils/format';

export function routePointDateAndCountry(point: RoutePoint) {
  return [formatDate(point.date || null), point.country].filter(Boolean).join(' · ');
}
