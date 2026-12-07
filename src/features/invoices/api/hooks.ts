import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dataStore } from '@/lib/data-store';
import type { Invoice, InvoiceLine } from '@/lib/types';
import { notifications } from '@mantine/notifications';
import { useCurrentUserValue } from '@/features/auth/api/hooks';

export function useGetInvoices() {
  return useQuery({
    queryKey: ['invoices'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.invoices;
    },
  });
}

export function useGetInvoiceById(id: string | undefined) {
  return useQuery({
    queryKey: ['invoice', id],
    queryFn: async () => {
      await dataStore.delay();
      const inv = dataStore.invoices.find((i) => i.id === id);
      if (!inv) throw new Error('Sąskaita nerasta');
      return inv;
    },
    enabled: !!id,
  });
}

export function useCreateInvoice() {
  const qc = useQueryClient();
  const user = useCurrentUserValue();
  return useMutation({
    mutationFn: async (data: {
      clientId: string;
      clientName: string;
      currency: string;
      paymentTermDays: number;
      invoiceEmail: string;
      bankAccountId: string;
      lines: Omit<InvoiceLine, 'id'>[];
      orderIds: string[];
      attachments: Invoice['attachments'];
    }) => {
      await dataStore.delay();
      if (data.orderIds.some(id => dataStore.orders.find(order => order.id === id)?.invoiceId)) {
        throw new Error('Pasirinktas užsakymas jau turi sąskaitą');
      }
      const maxNum = Math.max(0, ...dataStore.invoices.map(i => parseInt(i.number.replace('SSG-2026-', '')) || 0));
      const number = `SSG-2026-${String(maxNum + 1).padStart(3, '0')}`;
      const lines: InvoiceLine[] = data.lines.map(l => ({ ...l, id: dataStore.nextId('il') }));
      const amountExclVat = lines.reduce((s, l) => s + l.amount, 0);
      const vatAmount = lines.reduce((s, l) => s + Math.round(l.amount * l.vatRate) / 100, 0);
      const invoice: Invoice = {
        id: dataStore.nextId('inv'),
        number,
        clientId: data.clientId,
        clientName: data.clientName,
        issueDate: new Date().toISOString().slice(0, 10),
        paymentTermDays: data.paymentTermDays,
        currency: data.currency,
        lines,
        amountExclVat,
        vatAmount,
        total: Math.round((amountExclVat + vatAmount) * 100) / 100,
        docStatus: 'Juodraštis',
        sendStatus: 'Neišsiųsta',
        transferStatus: 'Neperduota',
        invoiceEmail: data.invoiceEmail,
        bankAccountId: data.bankAccountId,
        attachments: data.attachments,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      dataStore.invoices.unshift(invoice);
      const clientIndex = dataStore.clients.findIndex(client => client.id === data.clientId);
      const client = dataStore.clients[clientIndex];
      if (client && !client.defaultBankAccountId && data.bankAccountId) {
        dataStore.clients[clientIndex] = { ...client, defaultBankAccountId: data.bankAccountId };
      }
      for (const orderId of data.orderIds) {
        const order = dataStore.orders.find(o => o.id === orderId);
        if (order) {
          order.invoiceId = invoice.id;
          order.history.push({
            id: dataStore.nextId('h'),
            timestamp: new Date().toISOString(),
            user: `${user.firstName} ${user.lastName}`,
            action: 'Sąskaita parengta',
            comment: `Sąskaita nr. ${number}`,
          });
        }
      }
      dataStore.notify();
      return invoice;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['invoices'] });
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['clients'] });
      qc.invalidateQueries({ queryKey: ['client'] });
      notifications.show({ message: 'Sąskaita parengta', color: 'green' });
    },
    onError: () => {
      notifications.show({ message: 'Klaida rengiant sąskaitą', color: 'red' });
    },
  });
}

export function useUpdateInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Invoice> }) => {
      await dataStore.delay();
      const idx = dataStore.invoices.findIndex((i) => i.id === id);
      if (idx === -1) throw new Error('Sąskaita nerasta');
      dataStore.invoices[idx] = { ...dataStore.invoices[idx], ...data, updatedAt: new Date().toISOString() };
      dataStore.notify();
      return dataStore.invoices[idx];
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['invoices'] });
      qc.invalidateQueries({ queryKey: ['invoice'] });
      notifications.show({ message: 'Sąskaita atnaujinta', color: 'green' });
    },
  });
}

export function useIssueInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await dataStore.delay();
      const idx = dataStore.invoices.findIndex((i) => i.id === id);
      if (idx === -1) throw new Error('Sąskaita nerasta');
      dataStore.invoices[idx].docStatus = 'Išrašyta';
      dataStore.invoices[idx].updatedAt = new Date().toISOString();
      dataStore.notify();
      return dataStore.invoices[idx];
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['invoices'] });
      qc.invalidateQueries({ queryKey: ['invoice'] });
      notifications.show({ message: 'Sąskaita išrašyta', color: 'green' });
    },
  });
}

export function useSendInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await dataStore.delay();
      const idx = dataStore.invoices.findIndex((i) => i.id === id);
      if (idx === -1) throw new Error('Sąskaita nerasta');
      dataStore.invoices[idx].sendStatus = 'Išsiųsta';
      dataStore.invoices[idx].updatedAt = new Date().toISOString();
      dataStore.notify();
      return dataStore.invoices[idx];
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['invoices'] });
      qc.invalidateQueries({ queryKey: ['invoice'] });
      notifications.show({ message: 'Sąskaita išsiųsta klientui', color: 'green' });
    },
  });
}

export function useExportInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await dataStore.delay();
      const idx = dataStore.invoices.findIndex((i) => i.id === id);
      if (idx === -1) throw new Error('Sąskaita nerasta');
      dataStore.invoices[idx].transferStatus = 'Eksportuota';
      dataStore.invoices[idx].updatedAt = new Date().toISOString();
      dataStore.notify();
      return dataStore.invoices[idx];
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['invoices'] });
      qc.invalidateQueries({ queryKey: ['invoice'] });
      notifications.show({ message: 'Sąskaita eksportuota buhalterijai', color: 'green' });
    },
  });
}
