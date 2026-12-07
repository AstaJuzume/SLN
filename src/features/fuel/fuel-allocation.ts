import type { FuelTransaction } from '@/lib/types';

export const fuelCheckThreshold = 240;

export function needsFuelAllocationReview(transaction: Pick<FuelTransaction, 'vehicleType' | 'litres' | 'product'>) {
  return transaction.vehicleType === 'Vilkikas' && transaction.litres > 0 && transaction.litres < fuelCheckThreshold &&
    !/adblue|plov|tepal/i.test(transaction.product);
}
