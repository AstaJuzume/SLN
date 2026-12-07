import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dataStore } from '@/lib/data-store';
import type { Truck } from '@/lib/types';
import { notifications } from '@mantine/notifications';

export function useGetTrucks() {
  return useQuery({
    queryKey: ['trucks'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.trucks;
    },
  });
}

export function useGetTruckById(id: string | undefined) {
  return useQuery({
    queryKey: ['truck', id],
    queryFn: async () => {
      await dataStore.delay();
      const truck = dataStore.trucks.find((t) => t.id === id);
      if (!truck) throw new Error('Vilkikas nerastas');
      return truck;
    },
    enabled: !!id,
  });
}

export function useCreateTruck() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: Partial<Truck>) => {
      await dataStore.delay();
      const truck: Truck = {
        id: dataStore.nextId('tr'),
        plate: data.plate ?? '',
        vin: data.vin ?? '',
        make: data.make ?? '',
        model: data.model ?? '',
        year: data.year ?? new Date().getFullYear(),
        fuelType: data.fuelType ?? 'Dyzelinas',
        tankCapacity: data.tankCapacity ?? null,
        active: data.active ?? true,
        notes: data.notes ?? '',
        documents: data.documents ?? [],
        assignments: [],
        tracking: {
          source: 'e. transportas',
          lastLocation: null,
          lastLatitude: null,
          lastLongitude: null,
          lastMeasurementTime: null,
          freshness: 'Nesusietas objektas',
          objectLink: null,
        },
        fuelCardIds: [],
        fuelNorm: data.fuelNorm ?? 30,
        fuelNormOverride: data.fuelNormOverride ?? false,
        hasFms: data.hasFms ?? false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      dataStore.trucks.unshift(truck);
      dataStore.notify();
      return truck;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['trucks'] });
      notifications.show({ message: 'Vilkikas sukurtas', color: 'green' });
    },
    onError: () => {
      notifications.show({ message: 'Klaida kuriant vilkiką', color: 'red' });
    },
  });
}

export function useUpdateTruck() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Truck> }) => {
      await dataStore.delay();
      const idx = dataStore.trucks.findIndex((t) => t.id === id);
      if (idx === -1) throw new Error('Vilkikas nerastas');
      dataStore.trucks[idx] = { ...dataStore.trucks[idx], ...data, updatedAt: new Date().toISOString() };
      dataStore.notify();
      return dataStore.trucks[idx];
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['trucks'] });
      qc.invalidateQueries({ queryKey: ['truck'] });
      notifications.show({ message: 'Vilkikas atnaujintas', color: 'green' });
    },
    onError: () => {
      notifications.show({ message: 'Klaida atnaujinant vilkiką', color: 'red' });
    },
  });
}

export function useUpdateTruckDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ truckId, docId, validTo }: { truckId: string; docId: string; validTo: string }) => {
      await dataStore.delay();
      const truck = dataStore.trucks.find((t) => t.id === truckId);
      if (!truck) throw new Error('Vilkikas nerastas');
      const doc = truck.documents.find((d) => d.id === docId);
      if (!doc) throw new Error('Dokumentas nerastas');
      doc.validTo = validTo;
      truck.updatedAt = new Date().toISOString();
      dataStore.notify();
      return truck;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['trucks'] });
      qc.invalidateQueries({ queryKey: ['truck'] });
      qc.invalidateQueries({ queryKey: ['reminders'] });
      notifications.show({ message: 'Dokumento galiojimas atnaujintas', color: 'green' });
    },
  });
}
