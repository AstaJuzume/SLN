import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dataStore } from '@/lib/data-store';
import type { FuelTransaction } from '@/lib/types';
import { notifications } from '@mantine/notifications';
import { useCurrentUserValue } from '@/features/auth/api/hooks';

export function useGetFuelTransactions() {
  return useQuery({
    queryKey: ['fuel-transactions'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.fuelTransactions;
    },
  });
}

export function useGetFuelTransactionById(id: string | undefined) {
  return useQuery({
    queryKey: ['fuel-transaction', id],
    queryFn: async () => {
      await dataStore.delay();
      const ft = dataStore.fuelTransactions.find((t) => t.id === id);
      if (!ft) throw new Error('Operacija nerasta');
      return ft;
    },
    enabled: !!id,
  });
}

export function useUpdateFuelTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<FuelTransaction> }) => {
      await dataStore.delay();
      const idx = dataStore.fuelTransactions.findIndex((t) => t.id === id);
      if (idx === -1) throw new Error('Operacija nerasta');
      dataStore.fuelTransactions[idx] = { ...dataStore.fuelTransactions[idx], ...data };
      dataStore.notify();
      return dataStore.fuelTransactions[idx];
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['fuel-transactions'] });
      qc.invalidateQueries({ queryKey: ['fuel-transaction'] });
    },
  });
}

export function useStartReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await dataStore.delay();
      const ft = dataStore.fuelTransactions.find((t) => t.id === id);
      if (!ft) throw new Error('Operacija nerasta');
      ft.reviewProgress = 'Tikrinama';
      dataStore.notify();
      return ft;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['fuel-transactions'] });
      qc.invalidateQueries({ queryKey: ['fuel-transaction'] });
      notifications.show({ message: 'Tikrinimas pradėtas', color: 'blue' });
    },
  });
}

export function useSaveReviewNote() {
  const qc = useQueryClient();
  const user = useCurrentUserValue();
  return useMutation({
    mutationFn: async ({ id, note }: { id: string; note: string }) => {
      await dataStore.delay();
      const ft = dataStore.fuelTransactions.find((t) => t.id === id);
      if (!ft) throw new Error('Operacija nerasta');
      ft.reviewNotes.push({
        id: dataStore.nextId('rn'),
        user: `${user.firstName} ${user.lastName}`,
        timestamp: new Date().toISOString(),
        note,
      });
      ft.reviewProgress = 'Peržiūrėta';
      dataStore.notify();
      return ft;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['fuel-transactions'] });
      qc.invalidateQueries({ queryKey: ['fuel-transaction'] });
      notifications.show({ message: 'Pastaba išsaugota. Skirtumas neištrintas.', color: 'green' });
    },
  });
}

export function useLinkTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, vehicleId, vehicleType, vehiclePlate }: {
      id: string; vehicleId: string; vehicleType: 'Vilkikas' | 'Puspriekabė'; vehiclePlate: string;
    }) => {
      await dataStore.delay();
      const ft = dataStore.fuelTransactions.find(t => t.id === id);
      if (!ft || ft.vehicleId !== null) throw new Error('Operacija nerasta arba jau susieta');
      const updated: FuelTransaction = { ...ft, vehicleId, vehicleType, vehiclePlate, assignmentBasis: 'Rankinis susiejimas', comparisonResult: 'Trūksta duomenų' };
      dataStore.fuelTransactions = dataStore.fuelTransactions.map(item => item.id === id ? updated : item);
      dataStore.notify();
      return updated;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['fuel-transactions'] });
      qc.invalidateQueries({ queryKey: ['fuel-transaction'] });
      notifications.show({ message: 'Operacija susieta su transportu', color: 'green' });
    },
    onError: () => notifications.show({ message: 'Nepavyko susieti operacijos su transportu', color: 'red' }),
  });
}

export function useMoveFuelToTrailer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, trailerId, litres }: { id: string; trailerId: string; litres: number }) => {
      await dataStore.delay(100);
      const index = dataStore.fuelTransactions.findIndex(item => item.id === id);
      const source = dataStore.fuelTransactions[index];
      const trailer = dataStore.trailers.find(item => item.id === trailerId && item.active);
      if (!source || source.vehicleType !== 'Vilkikas' || !trailer || !Number.isFinite(litres) || litres <= 0 || litres > source.litres) {
        throw new Error('Netinkamas kuro perskirstymas');
      }
      const round = (quantity: number) => Math.round(quantity * 100) / 100;
      const full = round(source.litres - litres) === 0;
      const allocated = full ? source.amount : round(source.amount * litres / source.litres);
      const target: FuelTransaction = {
        ...source, id: full ? source.id : dataStore.nextId('ft'),
        originalTransactionId: full ? source.originalTransactionId : `${source.originalTransactionId} (perskirta)`,
        vehicleType: 'Puspriekabė', vehicleId: trailer.id, vehiclePlate: trailer.plate,
        assignmentBasis: 'Rankinis perskirstymas', litres: full ? source.litres : round(litres), amount: allocated,
        comparisonResult: 'Trūksta duomenų', reviewProgress: 'Neperžiūrėta',
        telemetrySource: null, telemetryFillTime: null, telemetryLitres: null, telemetryBefore: null, telemetryAfter: null, telemetryMeasurementTimes: null, difference: null,
      };
      const replacement = full ? [target] : [{ ...source, litres: round(source.litres - litres), amount: round(source.amount - allocated) }, target];
      dataStore.fuelTransactions = [...dataStore.fuelTransactions.slice(0, index), ...replacement, ...dataStore.fuelTransactions.slice(index + 1)];
      dataStore.notify();
      return target;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['fuel-transactions'] });
      qc.invalidateQueries({ queryKey: ['fuel-transaction'] });
      notifications.show({ message: 'Kuras perskirstytas', color: 'green' });
    },
    onError: () => notifications.show({ message: 'Nepavyko perskirstyti kuro', color: 'red' }),
  });
}
