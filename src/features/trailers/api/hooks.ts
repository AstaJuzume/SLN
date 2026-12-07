import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dataStore } from '@/lib/data-store';
import type { Trailer } from '@/lib/types';
import { notifications } from '@mantine/notifications';

export function useGetTrailers() {
  return useQuery({
    queryKey: ['trailers'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.trailers;
    },
  });
}

export function useGetTrailerById(id: string | undefined) {
  return useQuery({
    queryKey: ['trailer', id],
    queryFn: async () => {
      await dataStore.delay();
      const trailer = dataStore.trailers.find((t) => t.id === id);
      if (!trailer) throw new Error('Puspriekabė nerasta');
      return trailer;
    },
    enabled: !!id,
  });
}

export function useCreateTrailer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: Partial<Trailer>) => {
      await dataStore.delay();
      const trailer: Trailer = {
        id: dataStore.nextId('tr'),
        plate: data.plate ?? '',
        vin: data.vin ?? '',
        type: data.type ?? 'Šaldytuvas',
        make: data.make ?? '',
        model: data.model ?? '',
        year: data.year ?? new Date().getFullYear(),
        active: data.active ?? true,
        notes: data.notes ?? '',
        reeferUnitNumber: data.reeferUnitNumber ?? null,
        reeferFuelType: data.reeferFuelType ?? null,
        reeferCapacity: data.reeferCapacity ?? null,
        documents: data.documents ?? [],
        assignments: [],
        tracking: {
          source: 'Schmitz',
          lastLocation: null,
          lastLatitude: null,
          lastLongitude: null,
          lastMeasurementTime: null,
          freshness: 'Nesusietas objektas',
          objectLink: null,
        },
        fuelCardIds: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      dataStore.trailers.unshift(trailer);
      dataStore.notify();
      return trailer;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['trailers'] });
      notifications.show({ message: 'Puspriekabė sukurta', color: 'green' });
    },
    onError: () => {
      notifications.show({ message: 'Klaida kuriant puspriekabę', color: 'red' });
    },
  });
}

export function useUpdateTrailer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Trailer> }) => {
      await dataStore.delay();
      const idx = dataStore.trailers.findIndex((t) => t.id === id);
      if (idx === -1) throw new Error('Puspriekabė nerasta');
      dataStore.trailers[idx] = { ...dataStore.trailers[idx], ...data, updatedAt: new Date().toISOString() };
      dataStore.notify();
      return dataStore.trailers[idx];
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['trailers'] });
      qc.invalidateQueries({ queryKey: ['trailer'] });
      notifications.show({ message: 'Puspriekabė atnaujinta', color: 'green' });
    },
    onError: () => {
      notifications.show({ message: 'Klaida atnaujinant puspriekabę', color: 'red' });
    },
  });
}

export function useUpdateTrailerDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ trailerId, docId, validTo }: { trailerId: string; docId: string; validTo: string }) => {
      await dataStore.delay();
      const trailer = dataStore.trailers.find((t) => t.id === trailerId);
      if (!trailer) throw new Error('Puspriekabė nerasta');
      const doc = trailer.documents.find((d) => d.id === docId);
      if (!doc) throw new Error('Dokumentas nerastas');
      doc.validTo = validTo;
      trailer.updatedAt = new Date().toISOString();
      dataStore.notify();
      return trailer;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['trailers'] });
      qc.invalidateQueries({ queryKey: ['trailer'] });
      qc.invalidateQueries({ queryKey: ['reminders'] });
      notifications.show({ message: 'Dokumento galiojimas atnaujintas', color: 'green' });
    },
  });
}
