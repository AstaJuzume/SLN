import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dataStore } from '@/lib/data-store';
import type { Employee } from '@/lib/types';
import { notifications } from '@mantine/notifications';

export function useGetEmployees() {
  return useQuery({
    queryKey: ['employees'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.employees;
    },
  });
}

export function useGetEmployeeById(id: string | undefined) {
  return useQuery({
    queryKey: ['employee', id],
    queryFn: async () => {
      await dataStore.delay();
      const emp = dataStore.employees.find((e) => e.id === id);
      if (!emp) throw new Error('Darbuotojas nerastas');
      return emp;
    },
    enabled: !!id,
  });
}

export function useCreateEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: Omit<Employee, 'id' | 'createdAt' | 'updatedAt'>) => {
      await dataStore.delay();
      const emp: Employee = {
        ...data,
        id: dataStore.nextId('emp'),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      dataStore.employees.unshift(emp);
      dataStore.notify();
      return emp;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employees'] });
      notifications.show({ message: 'Darbuotojas sukurtas', color: 'green' });
    },
    onError: () => {
      notifications.show({ message: 'Klaida kuriant darbuotoją', color: 'red' });
    },
  });
}

export function useUpdateEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Employee> }) => {
      await dataStore.delay();
      const idx = dataStore.employees.findIndex((e) => e.id === id);
      if (idx === -1) throw new Error('Darbuotojas nerastas');
      dataStore.employees[idx] = { ...dataStore.employees[idx], ...data, updatedAt: new Date().toISOString() };
      dataStore.notify();
      return dataStore.employees[idx];
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employees'] });
      qc.invalidateQueries({ queryKey: ['employee'] });
      qc.invalidateQueries({ queryKey: ['reminders'] });
      notifications.show({ message: 'Darbuotojas atnaujintas', color: 'green' });
    },
    onError: () => {
      notifications.show({ message: 'Klaida atnaujinant darbuotoją', color: 'red' });
    },
  });
}

export function useArchiveEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await dataStore.delay();
      const idx = dataStore.employees.findIndex((e) => e.id === id);
      if (idx === -1) throw new Error('Darbuotojas nerastas');
      dataStore.employees[idx].active = false;
      dataStore.employees[idx].updatedAt = new Date().toISOString();
      dataStore.notify();
      return dataStore.employees[idx];
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employees'] });
      qc.invalidateQueries({ queryKey: ['employee'] });
      qc.invalidateQueries({ queryKey: ['reminders'] });
      notifications.show({ message: 'Darbuotojas archyvuotas', color: 'green' });
    },
  });
}

export function useUpdateEmployeeDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ employeeId, docId, validTo }: { employeeId: string; docId: string; validTo: string }) => {
      await dataStore.delay();
      const emp = dataStore.employees.find((e) => e.id === employeeId);
      if (!emp) throw new Error('Darbuotojas nerastas');
      const doc = emp.documents.find((d) => d.id === docId);
      if (!doc) throw new Error('Dokumentas nerastas');
      doc.validTo = validTo;
      if (doc.type === 'Vairuotojo pažymėjimas') {
        emp.licenceExpiry = validTo;
      }
      emp.updatedAt = new Date().toISOString();
      dataStore.notify();
      return emp;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employees'] });
      qc.invalidateQueries({ queryKey: ['employee'] });
      qc.invalidateQueries({ queryKey: ['reminders'] });
      notifications.show({ message: 'Dokumento galiojimas atnaujintas', color: 'green' });
    },
  });
}
