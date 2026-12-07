import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dataStore } from '@/lib/data-store';
import type { Order, HistoryEntry, ExecutionStepRecord } from '@/lib/types';
import { EXECUTION_STEPS } from '@/lib/types';
import { notifications } from '@mantine/notifications';
import { useCurrentUserValue } from '@/features/auth/api/hooks';

export function useGetOrders() {
  return useQuery({
    queryKey: ['orders'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.orders;
    },
  });
}

export function useGetOrderById(id: string | undefined) {
  return useQuery({
    queryKey: ['order', id],
    queryFn: async () => {
      await dataStore.delay();
      const order = dataStore.orders.find((o) => o.id === id);
      if (!order) throw new Error('Užsakymas nerastas');
      return order;
    },
    enabled: !!id,
  });
}

export function useCreateOrder() {
  const qc = useQueryClient();
  const user = useCurrentUserValue();
  return useMutation({
    mutationFn: async (data: Partial<Order>) => {
      await dataStore.delay();
      const maxNum = Math.max(...dataStore.orders.map(o => parseInt(o.internalNumber.replace('SAL ', '')) || 0));
      const order: Order = {
        id: dataStore.nextId('ord'),
        internalNumber: `SAL ${String(maxNum + 1).padStart(4, '0')}`,
        clientOrderNumber: data.clientOrderNumber ?? '',
        clientId: data.clientId ?? '',
        clientName: dataStore.clients.find(c => c.id === data.clientId)?.name ?? '',
        managerId: user.id,
        managerName: `${user.firstName} ${user.lastName}`,
        routePoints: data.routePoints ?? [],
        cargoDescription: data.cargoDescription ?? '',
        weightKg: data.weightKg ?? 0,
        pallets: data.pallets ?? 0,
        temperatureRequirement: data.temperatureRequirement ?? null,
        price: data.price ?? 0,
        currency: data.currency ?? 'EUR',
        invoiceRecipientId: data.invoiceRecipientId || data.clientId || null,
        priceIncludesVat: data.priceIncludesVat,
        hookCount: data.hookCount,
        hooksLoaded: data.hooksLoaded,
        hooksDelivered: data.hooksDelivered,
        paymentTermDays: data.paymentTermDays ?? 30,
        extraServiceLines: data.extraServiceLines ?? '',
        invoiceNotes: data.invoiceNotes ?? '',
        truckId: data.truckId ?? null,
        trailerId: data.trailerId ?? null,
        driverId: data.driverId ?? null,
        assignmentStart: data.assignmentStart ?? null,
        assignmentEnd: data.assignmentEnd ?? null,
        status: data.status ?? 'Juodraštis',
        invoiceId: null,
        sourceDocument: data.sourceDocument ?? null,
        internalNote: data.internalNote ?? '',
        receivedDate: data.receivedDate ?? new Date().toISOString().slice(0, 10),
        palletExchange: data.palletExchange ?? 'Neutralus',
        palletType: data.palletType ?? 'EUR',
        executionSteps: EXECUTION_STEPS.map(step => ({ step, completed: false, timestamp: null, location: null, source: null, comment: null })) as ExecutionStepRecord[],
        palletCounts: data.palletCounts ?? { beforeLoading: null, loaded: null, unloaded: null, returnedEmpty: null },
        botMessages: [],
        orderDocuments: [],
        transportLegs: [],
        ferries: [],
        taskSentAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        history: [{ id: dataStore.nextId('h'), timestamp: new Date().toISOString(), user: `${user.firstName} ${user.lastName}`, action: 'Sukurtas užsakymas', comment: '' }],
      };
      dataStore.orders.unshift(order);
      dataStore.notify();
      return order;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
    },
    onError: () => {
      notifications.show({ message: 'Klaida kuriant užsakymą', color: 'red' });
    },
  });
}

export function useUpdateOrder() {
  const qc = useQueryClient();
  const user = useCurrentUserValue();
  return useMutation({
    mutationFn: async ({ id, data, action, comment }: { id: string; data: Partial<Order>; action?: string; comment?: string }) => {
      await dataStore.delay();
      const idx = dataStore.orders.findIndex((o) => o.id === id);
      if (idx === -1) throw new Error('Užsakymas nerastas');
      const updated = { ...dataStore.orders[idx], ...data, updatedAt: new Date().toISOString() };
      if (action) {
        const entry: HistoryEntry = {
          id: dataStore.nextId('h'),
          timestamp: new Date().toISOString(),
          user: `${user.firstName} ${user.lastName}`,
          action,
          comment: comment ?? '',
        };
        updated.history = [...updated.history, entry];
      }
      dataStore.orders[idx] = updated;
      dataStore.notify();
      return updated;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['order'] });
    },
    onError: () => {
      notifications.show({ message: 'Klaida atnaujinant užsakymą', color: 'red' });
    },
  });
}

export function useAssignTransport() {
  const qc = useQueryClient();
  const user = useCurrentUserValue();
  return useMutation({
    mutationFn: async ({ orderId, truckId, trailerId, driverId, start, end }: {
      orderId: string; truckId: string | null; trailerId: string | null; driverId: string | null; start: string; end: string;
    }) => {
      await dataStore.delay();
      const order = dataStore.orders.find((o) => o.id === orderId);
      if (!order) throw new Error('Užsakymas nerastas');
      order.truckId = truckId;
      order.trailerId = trailerId;
      order.driverId = driverId;
      order.assignmentStart = start;
      order.assignmentEnd = end;
      order.updatedAt = new Date().toISOString();
      order.history.push({
        id: dataStore.nextId('h'),
        timestamp: new Date().toISOString(),
        user: `${user.firstName} ${user.lastName}`,
        action: 'Priskirtas transportas',
        comment: truckId ? `Vilkikas: ${dataStore.trucks.find(t => t.id === truckId)?.plate ?? ''}` : 'Transportas atmestas',
      });
      dataStore.notify();
      return order;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['order'] });
      notifications.show({ message: 'Transportas priskirtas', color: 'green' });
    },
  });
}

export function useCancelOrder() {
  const qc = useQueryClient();
  const user = useCurrentUserValue();
  return useMutation({
    mutationFn: async (id: string) => {
      await dataStore.delay();
      const order = dataStore.orders.find((o) => o.id === id);
      if (!order) throw new Error('Užsakymas nerastas');
      order.status = 'Atšauktas';
      order.updatedAt = new Date().toISOString();
      order.history.push({
        id: dataStore.nextId('h'),
        timestamp: new Date().toISOString(),
        user: `${user.firstName} ${user.lastName}`,
        action: 'Pakeistas statusas',
        comment: '→ Atšauktas',
      });
      dataStore.notify();
      return order;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['order'] });
      notifications.show({ message: 'Užsakymas atšauktas', color: 'green' });
    },
  });
}

export function useCheckAssignmentConflict() {
  return useMutation({
    mutationFn: async ({ orderId, truckId, trailerId, driverId, start, end }: {
      orderId: string; truckId: string | null; trailerId: string | null; driverId: string | null; start: string; end: string;
    }) => {
      await dataStore.delay(100);
      const conflicts: { type: string; orderNumber: string; dates: string }[] = [];
      const startDt = new Date(start).getTime();
      const endDt = new Date(end).getTime();

      for (const order of dataStore.orders) {
        if (order.id === orderId) continue;
        if (!order.assignmentStart || !order.assignmentEnd) continue;
        const oStart = new Date(order.assignmentStart).getTime();
        const oEnd = new Date(order.assignmentEnd).getTime();
        const overlaps = startDt < oEnd && endDt > oStart;
        if (!overlaps) continue;
        if (truckId && order.truckId === truckId) {
          conflicts.push({ type: 'Vilkikas', orderNumber: order.internalNumber, dates: `${order.assignmentStart?.slice(0, 10)} – ${order.assignmentEnd?.slice(0, 10)}` });
        }
        if (trailerId && order.trailerId === trailerId) {
          conflicts.push({ type: 'Puspriekabė', orderNumber: order.internalNumber, dates: `${order.assignmentStart?.slice(0, 10)} – ${order.assignmentEnd?.slice(0, 10)}` });
        }
        if (driverId && order.driverId === driverId) {
          conflicts.push({ type: 'Vairuotojas', orderNumber: order.internalNumber, dates: `${order.assignmentStart?.slice(0, 10)} – ${order.assignmentEnd?.slice(0, 10)}` });
        }
      }
      return conflicts;
    },
  });
}

export function useMarkExecutionStep() {
  const qc = useQueryClient();
  const user = useCurrentUserValue();
  return useMutation({
    mutationFn: async ({ orderId, stepIndex, comment }: { orderId: string; stepIndex: number; comment: string }) => {
      await dataStore.delay();
      const order = dataStore.orders.find(o => o.id === orderId);
      if (!order) throw new Error('Užsakymas nerastas');
      const steps = [...order.executionSteps];
      if (stepIndex < 0 || stepIndex >= steps.length) throw new Error('Neteisingas žingsnis');
      steps[stepIndex] = {
        ...steps[stepIndex],
        completed: true,
        timestamp: new Date().toISOString(),
        location: order.routePoints.find(rp => rp.type === (stepIndex <= 3 ? 'Pakrovimas' : 'Iškrovimas'))?.city ?? null,
        source: 'Vadybininkas',
        comment,
      };
      order.executionSteps = steps;
      order.history.push({
        id: dataStore.nextId('h'),
        timestamp: new Date().toISOString(),
        user: `${user.firstName} ${user.lastName}`,
        action: `Pažymėtas žingsnis: ${steps[stepIndex].step}`,
        comment,
      });
      dataStore.notify();
      return order;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['order'] });
      notifications.show({ message: 'Žingsnis pažymėtas', color: 'green' });
    },
  });
}

export function useSendTestMessage() {
  return useMutation({
    mutationFn: async (employeeId: string) => {
      await dataStore.delay(200);
      const emp = dataStore.employees.find(e => e.id === employeeId);
      if (!emp) throw new Error('Darbuotojas nerastas');
      if (emp.channelStatus === 'Neprijungtas') {
        throw new Error(`Kanalas neprijungtas. Vairuotojas nepatvirtino ${emp.channel ?? 'pranešimo'} kanalo.`);
      }
      return emp;
    },
    onSuccess: (emp) => {
      notifications.show({ message: `Žinutė išsiųsta per ${emp.channel}`, color: 'green' });
    },
    onError: (err: Error) => {
      notifications.show({ message: err.message, color: 'red' });
    },
  });
}
