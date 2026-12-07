import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dataStore } from '@/lib/data-store';
import { notifications } from '@mantine/notifications';

export function useGetReminders() {
  return useQuery({
    queryKey: ['reminders'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.getReminders();
    },
  });
}

export function useMarkReminderRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await dataStore.delay(100);
      const rm = dataStore.reminders.find((r) => r.id === id) ?? dataStore.getReminders().find(r => r.id === id);
      if (!rm) throw new Error('Priminimas nerastas');
      if (rm.sourceDocumentId) dataStore.markGeneratedReminderRead(id);
      else rm.read = true;
      dataStore.notify();
      return rm;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reminders'] });
    },
  });
}

export function useUpdateReminderDeadline() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, deadline }: { id: string; deadline: string }) => {
      await dataStore.delay(100);
      const rm = dataStore.reminders.find((r) => r.id === id) ?? dataStore.getReminders().find(r => r.id === id);
      if (!rm) throw new Error('Priminimas nerastas');
      if (rm.sourceDocumentId) {
        const employee = dataStore.employees.find(item => item.id === rm.relatedObjectId);
        const document = employee?.documents.find(item => item.id === rm.sourceDocumentId);
        if (!employee || !document) throw new Error('Dokumentas nerastas');
        document.validTo = deadline;
        if (document.type === 'Vairuotojo pažymėjimas') employee.licenceExpiry = deadline;
        employee.updatedAt = new Date().toISOString();
      } else {
        rm.deadline = deadline;
      }
      dataStore.notify();
      return rm;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reminders'] });
      qc.invalidateQueries({ queryKey: ['employees'] });
      qc.invalidateQueries({ queryKey: ['employee'] });
      notifications.show({ message: 'Galiojimo data atnaujinta', color: 'green' });
    },
  });
}
