import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dataStore } from '@/lib/data-store';
import type { BusinessTrip } from '@/lib/types';
import { notifications } from '@mantine/notifications';
import { useCurrentUserValue } from '@/features/auth/api/hooks';

export function useGetBusinessTrips() {
  return useQuery({
    queryKey: ['business-trips'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.businessTrips;
    },
  });
}

export function useGetBusinessTripById(id: string | undefined) {
  return useQuery({
    queryKey: ['business-trip', id],
    queryFn: async () => {
      await dataStore.delay();
      const bt = dataStore.businessTrips.find((b) => b.id === id);
      if (!bt) throw new Error('Komandiruotė nerasta');
      return bt;
    },
    enabled: !!id,
  });
}

export function useCreateBusinessTrip() {
  const qc = useQueryClient();
  const user = useCurrentUserValue();
  return useMutation({
    mutationFn: async (data: Partial<BusinessTrip>) => {
      await dataStore.delay();
      const maxNum = Math.max(0, ...dataStore.businessTrips.map(b => parseInt(b.documentNumber.replace('KMD-2026-', '')) || 0));
      const bt: BusinessTrip = {
        id: dataStore.nextId('bt'),
        documentNumber: `KMD-2026-${String(maxNum + 1).padStart(3, '0')}`,
        employeeId: data.employeeId ?? '',
        employeeName: (() => { const e = dataStore.employees.find(e => e.id === data.employeeId); return e ? e.firstName + ' ' + e.lastName : ''; })(),
        position: dataStore.employees.find(e => e.id === data.employeeId)?.position ?? 'Vairuotojas',
        departureDate: data.departureDate ?? new Date().toISOString(),
        returnDate: data.returnDate ?? new Date().toISOString(),
        purpose: data.purpose ?? '',
        countries: data.countries ?? [],
        cities: data.cities ?? [],
        route: data.route ?? '',
        linkedOrderIds: data.linkedOrderIds ?? [],
        perDiemByRoutePoint: Object.fromEntries(dataStore.orders
          .filter(order => data.linkedOrderIds?.includes(order.id))
          .map(order => [order.id, Object.fromEntries(order.routePoints.flatMap(point => {
            const amount = data.perDiemByRoutePoint?.[order.id]?.[point.id];
            return typeof amount === 'number' && Number.isFinite(amount) && amount >= 0
              ? [[point.id, Math.round(amount * 100) / 100]]
              : [];
          }))])),
        linkedOrderNumbers: data.linkedOrderIds?.map(oid => dataStore.orders.find(o => o.id === oid)?.internalNumber ?? '') ?? [],
        truckId: data.truckId ?? null,
        truckPlate: dataStore.trucks.find(t => t.id === data.truckId)?.plate ?? '',
        trailerId: data.trailerId ?? null,
        trailerPlate: dataStore.trailers.find(t => t.id === data.trailerId)?.plate ?? '',
        assignmentNotes: data.assignmentNotes ?? '',
        preparerId: user.id,
        preparerName: `${user.firstName} ${user.lastName}`,
        approverId: data.status === 'Patvirtinta' ? user.id : null,
        approverName: data.status === 'Patvirtinta' ? `${user.firstName} ${user.lastName}` : null,
        extraText: data.extraText ?? '',
        attachments: [],
        status: data.status ?? 'Juodraštis',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      dataStore.businessTrips.unshift(bt);
      const emp = dataStore.employees.find(e => e.id === bt.employeeId);
      if (emp) emp.businessTripIds.push(bt.id);
      dataStore.notify();
      return bt;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['business-trips'] });
      notifications.show({ message: 'Komandiruotė sukurta', color: 'green' });
    },
  });
}

export function useApproveBusinessTrip() {
  const qc = useQueryClient();
  const user = useCurrentUserValue();
  return useMutation({
    mutationFn: async (id: string) => {
      await dataStore.delay();
      const bt = dataStore.businessTrips.find((b) => b.id === id);
      if (!bt) throw new Error('Komandiruotė nerasta');
      bt.status = 'Patvirtinta';
      bt.approverId = user.id;
      bt.approverName = `${user.firstName} ${user.lastName}`;
      bt.updatedAt = new Date().toISOString();
      dataStore.notify();
      return bt;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['business-trips'] });
      qc.invalidateQueries({ queryKey: ['business-trip'] });
      notifications.show({ message: 'Komandiruotė patvirtinta', color: 'green' });
    },
  });
}

export function useUpdateTripPerDiem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ tripId, orderId, pointId, amount }: { tripId: string; orderId: string; pointId: string; amount: number }) => {
      const index = dataStore.businessTrips.findIndex(item => item.id === tripId);
      const trip = dataStore.businessTrips[index];
      const order = dataStore.orders.find(item => item.id === orderId);
      if (!trip?.linkedOrderIds.includes(orderId) || !order?.routePoints.some(point => point.id === pointId) || !Number.isFinite(amount) || amount < 0) {
        throw new Error('Netinkama dienpinigių suma');
      }
      dataStore.businessTrips[index] = {
        ...trip, updatedAt: new Date().toISOString(),
        perDiemByRoutePoint: {
          ...trip.perDiemByRoutePoint,
          [orderId]: { ...trip.perDiemByRoutePoint?.[orderId], [pointId]: Math.round(amount * 100) / 100 },
        },
      };
      dataStore.notify();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['business-trip'] });
      qc.invalidateQueries({ queryKey: ['business-trips'] });
      notifications.show({ message: 'Dienpinigių suma išsaugota', color: 'green' });
    },
    onError: () => notifications.show({ message: 'Nepavyko išsaugoti dienpinigių', color: 'red' }),
  });
}
