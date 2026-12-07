import type { FuelCard } from '@/lib/types';

export function fuelCardAssignment(card: FuelCard, day = new Date().toISOString().slice(0, 10)) {
  return card.assignments.filter(item => item.start.slice(0, 10) <= day && (!item.end || item.end.slice(0, 10) > day))
    .sort((a, b) => b.start.localeCompare(a.start))[0];
}
