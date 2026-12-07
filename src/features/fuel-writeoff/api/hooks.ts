import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dataStore } from '@/lib/data-store';
import type { FuelWriteoff } from '@/lib/types';
import { notifications } from '@mantine/notifications';
import { useCurrentUserValue } from '@/features/auth/api/hooks';

export function useGetFuelWriteoffs() {
  return useQuery({
    queryKey: ['fuel-writeoffs'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.fuelWriteoffs;
    },
  });
}

export function useGetFuelWriteoffById(id: string | undefined) {
  return useQuery({
    queryKey: ['fuel-writeoff', id],
    queryFn: async () => {
      await dataStore.delay();
      const fw = dataStore.fuelWriteoffs.find((f) => f.id === id);
      if (!fw) throw new Error('Nurašymo dokumentas nerastas');
      return fw;
    },
    enabled: !!id,
  });
}

export function useCreateFuelWriteoff() {
  const qc = useQueryClient();
  const user = useCurrentUserValue();
  return useMutation({
    mutationFn: async (data: Partial<FuelWriteoff>) => {
      await dataStore.delay();
      const maxNum = Math.max(0, ...dataStore.fuelWriteoffs.map(f => parseInt(f.number.replace('KN-2026-', '')) || 0));
      const fw: FuelWriteoff = {
        id: dataStore.nextId('fw'),
        number: `KN-2026-${String(maxNum + 1).padStart(3, '0')}`,
        periodStart: data.periodStart ?? new Date().toISOString().slice(0, 10),
        periodEnd: data.periodEnd ?? new Date().toISOString().slice(0, 10),
        vehicleId: data.vehicleId ?? '',
        vehiclePlate: dataStore.trucks.find(t => t.id === data.vehicleId)?.plate ?? dataStore.trailers.find(t => t.id === data.vehicleId)?.plate ?? '',
        vehicleType: data.vehicleType ?? 'Vilkikas',
        fuelProduct: data.fuelProduct ?? 'Dyzelinas',
        openingBalance: data.openingBalance ?? null,
        openingBalanceDate: data.openingBalanceDate ?? null,
        openingBalanceSource: data.openingBalanceSource ?? '',
        openingBalanceExplanation: data.openingBalanceExplanation ?? '',
        fuelReceived: data.fuelReceived ?? 0,
        closingBalance: data.closingBalance ?? null,
        closingBalanceDate: data.closingBalanceDate ?? null,
        closingBalanceSource: data.closingBalanceSource ?? '',
        writeoffQuantity: null,
        notes: data.notes ?? '',
        preparerId: user.id,
        preparerName: `${user.firstName} ${user.lastName}`,
        approverId: null,
        approverName: null,
        status: 'Juodraštis',
        transactionRows: data.transactionRows ?? [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      if (fw.openingBalance !== null && fw.closingBalance !== null) {
        fw.writeoffQuantity = fw.openingBalance + fw.fuelReceived - fw.closingBalance;
      }
      dataStore.fuelWriteoffs.unshift(fw);
      dataStore.notify();
      return fw;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['fuel-writeoffs'] });
      notifications.show({ message: 'Nurašymo dokumentas sukurtas', color: 'green' });
    },
  });
}

export function useUpdateFuelWriteoff() {
  const qc = useQueryClient();
  const user = useCurrentUserValue();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<FuelWriteoff> }) => {
      await dataStore.delay();
      const idx = dataStore.fuelWriteoffs.findIndex((f) => f.id === id);
      if (idx === -1) throw new Error('Nurašymo dokumentas nerastas');
      const updated = { ...dataStore.fuelWriteoffs[idx], ...data, updatedAt: new Date().toISOString() };
      if (updated.openingBalance !== null && updated.closingBalance !== null) {
        updated.writeoffQuantity = updated.openingBalance + updated.fuelReceived - updated.closingBalance;
      } else {
        updated.writeoffQuantity = null;
      }
      dataStore.fuelWriteoffs[idx] = updated;
      dataStore.notify();
      return updated;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['fuel-writeoffs'] });
      qc.invalidateQueries({ queryKey: ['fuel-writeoff'] });
      notifications.show({ message: 'Nurašymo dokumentas atnaujintas', color: 'green' });
    },
  });
}

export function useApproveFuelWriteoff() {
  const qc = useQueryClient();
  const user = useCurrentUserValue();
  return useMutation({
    mutationFn: async (id: string) => {
      await dataStore.delay();
      const fw = dataStore.fuelWriteoffs.find((f) => f.id === id);
      if (!fw) throw new Error('Nerašymo dokumentas nerastas');
      if (fw.openingBalance === null || fw.closingBalance === null) {
        throw new Error('Trūksta balanso. Patvirtinimas negalimas.');
      }
      fw.status = 'Patvirtinta';
      fw.approverId = user.id;
      fw.approverName = `${user.firstName} ${user.lastName}`;
      fw.updatedAt = new Date().toISOString();
      dataStore.notify();
      return fw;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['fuel-writeoffs'] });
      qc.invalidateQueries({ queryKey: ['fuel-writeoff'] });
      notifications.show({ message: 'Nurašymo dokumentas patvirtintas', color: 'green' });
    },
    onError: (e) => {
      notifications.show({ message: e.message, color: 'red' });
    },
  });
}
