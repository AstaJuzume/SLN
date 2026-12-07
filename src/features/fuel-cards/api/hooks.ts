import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dataStore } from '@/lib/data-store';
import type { FuelCard } from '@/lib/types';
import { notifications } from '@mantine/notifications';

export function useGetFuelCards() {
  return useQuery({
    queryKey: ['fuel-cards'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.fuelCards;
    },
  });
}

export function useGetFuelCardById(id: string | undefined) {
  return useQuery({
    queryKey: ['fuel-card', id],
    queryFn: async () => {
      await dataStore.delay();
      const card = dataStore.fuelCards.find((c) => c.id === id);
      if (!card) throw new Error('Kuro kortelė nerasta');
      return card;
    },
    enabled: !!id,
  });
}

export function useCreateFuelCard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { supplier: string; cardIdentifier: string; maskedNumber: string; expiryDate: string; allowedProducts: string[]; demoPinSet?: boolean }) => {
      await dataStore.delay();
      const card: FuelCard = {
        id: dataStore.nextId('fc'),
        supplier: data.supplier,
        cardIdentifier: data.cardIdentifier,
        maskedNumber: data.maskedNumber,
        expiryDate: data.expiryDate,
        status: 'Aktyvi',
        allowedProducts: data.allowedProducts,
        demoPinSet: data.demoPinSet,
        assignments: [],
        history: [{
          id: dataStore.nextId('fch'),
          timestamp: new Date().toISOString(),
          action: 'Kortelė sukurta',
          user: 'Transporto administratorius',
        }],
        transactions: [],
      };
      dataStore.fuelCards.unshift(card);
      dataStore.notify();
      return card;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['fuel-cards'] });
      notifications.show({ message: 'Kuro kortelė sukurta', color: 'green' });
    },
    onError: () => {
      notifications.show({ message: 'Klaida kuriant kuro kortelę', color: 'red' });
    },
  });
}

export function useAssignFuelCard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ cardId, vehicleId, vehicleType, vehiclePlate, employeeId, employeeName, start, end }: {
      cardId: string; vehicleId: string; vehicleType: 'Vilkikas' | 'Puspriekabė' | null; vehiclePlate: string; employeeId: string; employeeName: string; start: string; end?: string | null;
    }) => {
      await dataStore.delay();
      const card = dataStore.fuelCards.find((c) => c.id === cardId);
      if (!card) throw new Error('Kuro kortelė nerasta');
      if (end && end <= start) throw new Error('Neteisingas priskyrimo laikotarpis');
      const later = card.assignments.map(item => item.start).filter(date => date > start).sort()[0];
      const until = [end, later].filter(Boolean).sort()[0] ?? null;
      card.assignments = card.assignments.filter(item => item.start !== start).map(item =>
        item.start < start && (!item.end || item.end > start) ? { ...item, end: start } : item);

      card.assignments.push({
        id: dataStore.nextId('fca'),
        vehicleId,
        vehicleType,
        vehiclePlate,
        start,
        end: until,
        responsibleEmployeeId: employeeId,
        responsibleEmployeeName: employeeName,
      });
      card.history.push({
        id: dataStore.nextId('fch'),
        timestamp: new Date().toISOString(),
        action: `Kortelė priskirta ${vehiclePlate || employeeName}`,
        user: 'Transporto administratorius',
      });
      dataStore.notify();
      return card;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['fuel-cards'] });
      notifications.show({ message: 'Kortelė priskirta', color: 'green' });
    },
  });
}

export function useSetFuelCardDemoPin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const card = dataStore.fuelCards.find(item => item.id === id);
      if (!card) throw new Error('Kuro kortelė nerasta');
      card.demoPinSet = true;
      dataStore.notify();
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['fuel-cards'] }); },
  });
}
