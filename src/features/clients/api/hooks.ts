import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dataStore } from '@/lib/data-store';
import type { Client } from '@/lib/types';
import { notifications } from '@mantine/notifications';

export function useGetClients() {
  return useQuery({
    queryKey: ['clients'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.clients;
    },
  });
}

export function useGetClientById(id: string | undefined) {
  return useQuery({
    queryKey: ['client', id],
    queryFn: async () => {
      await dataStore.delay();
      const client = dataStore.clients.find((c) => c.id === id);
      if (!client) throw new Error('Klientas nerastas');
      return client;
    },
    enabled: !!id,
  });
}

export function useCreateClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: Omit<Client, 'id' | 'createdAt' | 'updatedAt'>) => {
      await dataStore.delay();
      const client: Client = {
        ...data,
        id: dataStore.nextId('cl'),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      dataStore.clients.unshift(client);
      dataStore.notify();
      return client;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['clients'] });
      notifications.show({ message: 'Klientas sukurtas', color: 'green' });
    },
    onError: () => {
      notifications.show({ message: 'Klaida kuriant klientą', color: 'red' });
    },
  });
}

export function useUpdateClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Client> }) => {
      await dataStore.delay();
      const idx = dataStore.clients.findIndex((c) => c.id === id);
      if (idx === -1) throw new Error('Klientas nerastas');
      dataStore.clients[idx] = { ...dataStore.clients[idx], ...data, updatedAt: new Date().toISOString() };
      dataStore.notify();
      return dataStore.clients[idx];
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['clients'] });
      qc.invalidateQueries({ queryKey: ['client'] });
      notifications.show({ message: 'Klientas atnaujintas', color: 'green' });
    },
    onError: () => {
      notifications.show({ message: 'Klaida atnaujinant klientą', color: 'red' });
    },
  });
}

export function useArchiveClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await dataStore.delay();
      const idx = dataStore.clients.findIndex((c) => c.id === id);
      if (idx === -1) throw new Error('Klientas nerastas');
      dataStore.clients[idx].active = false;
      dataStore.clients[idx].updatedAt = new Date().toISOString();
      dataStore.notify();
      return dataStore.clients[idx];
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['clients'] });
      qc.invalidateQueries({ queryKey: ['client'] });
      notifications.show({ message: 'Klientas archyvuotas', color: 'green' });
    },
  });
}
