import { useQuery } from '@tanstack/react-query';
import { dataStore } from './data-store';

export function useGetOrders() {
  return useQuery({
    queryKey: ['orders'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.orders;
    },
  });
}

export function useGetInvoices() {
  return useQuery({
    queryKey: ['invoices'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.invoices;
    },
  });
}

export function useGetTrucks() {
  return useQuery({
    queryKey: ['trucks'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.trucks;
    },
  });
}

export function useGetTrailers() {
  return useQuery({
    queryKey: ['trailers'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.trailers;
    },
  });
}

export function useGetEmployees() {
  return useQuery({
    queryKey: ['employees'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.employees;
    },
  });
}

export function useGetFuelTransactions() {
  return useQuery({
    queryKey: ['fuel-transactions'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.fuelTransactions;
    },
  });
}

export function useGetReminders() {
  return useQuery({
    queryKey: ['reminders'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.getReminders();
    },
  });
}

export function useGetBusinessTrips() {
  return useQuery({
    queryKey: ['business-trips'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.businessTrips;
    },
  });
}

export function useGetFuelWriteoffs() {
  return useQuery({
    queryKey: ['fuel-writeoffs'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.fuelWriteoffs;
    },
  });
}

export function useGetClients() {
  return useQuery({
    queryKey: ['clients'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.clients;
    },
  });
}

export function useGetFuelCards() {
  return useQuery({
    queryKey: ['fuel-cards'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.fuelCards;
    },
  });
}

export function useGetFerryPrices() {
  return useQuery({
    queryKey: ['ferry-prices'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.ferryPrices;
    },
  });
}

export function useGetFuelSuppliers() {
  return useQuery({
    queryKey: ['fuel-suppliers'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.fuelSuppliers;
    },
  });
}

export function useGetFuelImportFiles() {
  return useQuery({
    queryKey: ['fuel-import-files'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.fuelImportFiles;
    },
  });
}

export function useGetFuelSupplierInvoices() {
  return useQuery({
    queryKey: ['fuel-supplier-invoices'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.fuelSupplierInvoices;
    },
  });
}

export function useGetMonthlyFuelBalances() {
  return useQuery({
    queryKey: ['monthly-fuel-balances'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.monthlyFuelBalances;
    },
  });
}

export function useGetFuelNormSettings() {
  return useQuery({
    queryKey: ['fuel-norm-settings'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.fuelNormSettings;
    },
  });
}

export function useGetFuelNormsByModel() {
  return useQuery({
    queryKey: ['fuel-norms-by-model'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.fuelNormsByModel;
    },
  });
}

export function useGetPalletTypes() {
  return useQuery({
    queryKey: ['pallet-types'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.palletTypes;
    },
  });
}
