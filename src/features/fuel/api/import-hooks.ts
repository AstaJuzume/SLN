import { useMutation, useQueryClient } from '@tanstack/react-query';
import { dataStore } from '@/lib/data-store';
import type { FuelImportFile, FuelImportPreviewRow, FuelTransaction } from '@/lib/types';
import { notifications } from '@mantine/notifications';

// MOCK: simulated SharePoint folder scan — finds one new Excel file
export function useCheckSharePointFolder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (): Promise<FuelImportFile> => {
      await dataStore.delay();
      const suppliers = ['Circle K', 'CRT', 'DKV', 'EUROWAG', 'AS24'];
      const supplier = suppliers[Math.floor(Math.random() * suppliers.length)];
      const file: FuelImportFile = {
        id: dataStore.nextId('fif'),
        fileName: `${supplier}_2026-10_saskaita_${supplier.toUpperCase().replace(/\s+/g, '')}-${Math.floor(1000 + Math.random() * 9000)}.xlsx`,
        supplierName: supplier,
        invoiceNumber: `${supplier.toUpperCase().slice(0, 4)}-2026-10-${Math.floor(100 + Math.random() * 899)}`,
        periodStart: '2026-10-01',
        periodEnd: '2026-10-31',
        source: 'SharePoint',
        transactionCount: Math.floor(8 + Math.random() * 30),
        duplicateCount: 0,
        unlinkedCount: 0,
        status: 'Nauja',
        uploadedAt: new Date().toISOString(),
      };
      dataStore.fuelImportFiles = [file, ...dataStore.fuelImportFiles];
      dataStore.notify();
      return file;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['fuel-import-files'] });
      notifications.show({ message: 'Rastas 1 naujas failas', color: 'green' });
    },
    onError: () => {
      notifications.show({ message: 'Nepavyko patikrinti SharePoint aplanko', color: 'red' });
    },
  });
}

// MOCK: builds a unified preview for a supplier file
export function buildImportPreview(file: FuelImportFile): FuelImportPreviewRow[] {
  const supplierCode = file.supplierName.toUpperCase().slice(0, 4).replace(/\s+/g, '');
  const base = [
    { card: `${supplierCode}-001`, truckPlate: 'DEMO-01', location: 'Vilnius, Lietuva', product: 'Dyzelinas', litres: 320.45, amount: 504.31, currency: 'EUR', time: '2026-10-02 08:15' },
    { card: `${supplierCode}-002`, truckPlate: 'DEMO-02', location: 'Kaunas, Lietuva', product: 'Dyzelinas', litres: 285.12, amount: 448.86, currency: 'EUR', time: '2026-10-03 11:40' },
    { card: `${supplierCode}-007`, truckPlate: 'DEMO-07', location: 'Poznanė, Lenkija', product: 'Dyzelinas Premium', litres: 410.0, amount: 639.6, currency: 'PLN', time: '2026-10-05 09:05' },
    { card: `${supplierCode}-004`, truckPlate: null, location: 'Berlynas, Vokietija', product: 'AdBlue', litres: 45.5, amount: 54.6, currency: 'EUR', time: '2026-10-06 16:20' },
    { card: `${supplierCode}-008`, truckPlate: 'DEMO-08', location: 'Šiauliai, Lietuva', product: 'Dyzelinas', litres: 180, amount: 283.25, currency: 'EUR', time: '2026-10-07 07:50' },
    { card: `${supplierCode}-010`, truckPlate: 'DEMO-10', location: 'Varšuva, Lenkija', product: 'Dyzelinas', litres: 355.3, amount: 559.86, currency: 'PLN', time: '2026-10-09 13:35' },
  ];
  return base.map((r, i) => ({
    operationId: `${file.invoiceNumber}-${String(i + 1).padStart(4, '0')}`,
    dateTime: r.time,
    card: r.card,
    location: r.location,
    product: r.product,
    litres: r.litres,
    amount: r.amount,
    currency: r.currency,
    truckPlate: r.truckPlate,
    check: i === 2 ? 'Dublikatas' : r.truckPlate === null ? 'Nesusieta' : 'Gerai',
  }));
}

// MOCK: imports checked rows as fuel transactions, skipping duplicates
export function useImportFuelFile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ file, rows }: { file: FuelImportFile; rows: FuelImportPreviewRow[] }) => {
      await dataStore.delay();
      const toImport = rows.filter(r => r.check !== 'Dublikatas');
      const existingKey = (t: FuelTransaction) => `${t.supplier}|${t.originalTransactionId}`;
      const existing = new Set(dataStore.fuelTransactions.map(existingKey));
      const linkedIds: string[] = [];
      const transactions: FuelTransaction[] = toImport.map(r => {
        const card = dataStore.fuelCards.find(c => c.cardIdentifier === r.card);
        const truck = dataStore.trucks.find(t => card && t.fuelCardIds.includes(card.id))
          ?? dataStore.trucks.find(t => t.plate === r.truckPlate);
        const id = dataStore.nextId('ft');
        const tx: FuelTransaction = {
          id,
          date: r.dateTime.slice(0, 10),
          time: r.dateTime.slice(11, 16),
          supplier: file.supplierName,
          cardId: card?.id ?? '',
          cardIdentifier: r.card,
          location: r.location,
          product: r.product,
          litres: r.litres,
          amount: r.amount,
          currency: r.currency,
          vehicleId: truck?.id ?? null,
          vehicleType: truck ? 'Vilkikas' : null,
          vehiclePlate: truck?.plate ?? null,
          assignmentBasis: 'Kuro sąskaita',
          relatedOrderId: null,
          relatedOrderNumber: null,
          originalTransactionId: r.operationId,
          comparisonResult: truck ? 'Trūksta duomenų' : 'Nesusieta operacija',
          reviewProgress: 'Neperžiūrėta',
          telemetrySource: null,
          telemetryFillTime: null,
          telemetryLitres: null,
          telemetryBefore: null,
          telemetryAfter: null,
          telemetryMeasurementTimes: null,
          difference: null,
          reviewNotes: [],
          sourceDocLink: file.invoiceNumber,
        };
        const key = existingKey(tx);
        if (existing.has(key)) return null;
        existing.add(key);
        if (truck) linkedIds.push(id);
        return tx;
      }).filter((t): t is FuelTransaction => t !== null);
      dataStore.fuelTransactions = [...transactions, ...dataStore.fuelTransactions];
      dataStore.fuelImportFiles = dataStore.fuelImportFiles.map(f => f.id === file.id
        ? { ...f, status: 'Importuota', transactionCount: transactions.length, duplicateCount: rows.length - transactions.length, unlinkedCount: transactions.length - linkedIds.length }
        : f);
      dataStore.notify();
      return { imported: transactions.length, skipped: rows.length - transactions.length };
    },
    onSuccess: ({ imported, skipped }) => {
      qc.invalidateQueries({ queryKey: ['fuel-transactions'] });
      qc.invalidateQueries({ queryKey: ['fuel-supplier-invoices'] });
      qc.invalidateQueries({ queryKey: ['fuel-import-files'] });
      notifications.show({ message: `Importuota ${imported} operacijų${skipped > 0 ? `, praleista ${skipped} dublikatų` : ''}`, color: 'green' });
    },
    onError: () => {
      notifications.show({ message: 'Klaida importuojant failą', color: 'red' });
    },
  });
}
