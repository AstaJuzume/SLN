import { useQuery } from '@tanstack/react-query';
import { dataStore } from '@/lib/data-store';

export function useGetTrucksForMap() {
  return useQuery({
    queryKey: ['trucks'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.trucks;
    },
  });
}

export function useGetTrailersForMap() {
  return useQuery({
    queryKey: ['trailers'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.trailers;
    },
  });
}

export function useGetOrdersForMap() {
  return useQuery({
    queryKey: ['orders'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.orders;
    },
  });
}
