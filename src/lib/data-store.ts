import { seedClients, seedOrders, seedInvoices, seedTrucks, seedTrailers, seedFuelCards, seedEmployees, seedFuelTransactions, seedBusinessTrips, seedFuelWriteoffs, seedReminders, seedIntegrations, seedMigrationPackages, seedPalletMovements, seedPalletBalances, seedHookMovements, seedFerryPrices, seedFuelSuppliers, seedFuelSupplierInvoices, seedFuelImportFiles, seedMonthlyFuelBalances, seedFuelNormSettings, seedFuelNormsByModel } from './seed-data';
import type {
  Client,
  Order,
  Invoice,
  Truck,
  Trailer,
  FuelCard,
  Employee,
  FuelTransaction,
  BusinessTrip,
  FuelWriteoff,
  Reminder,
  IntegrationConfig,
  MigrationPackage,
  PalletMovement,
  PalletBalance,
  HookMovement,
  FerryPrice,
  FuelSupplier,
  FuelSupplierInvoice, FuelImportFile,
  MonthlyFuelBalance,
  FuelNormSettings,
  FuelNormByModel,
} from './types';

class DataStore {
  clients: Client[] = [...seedClients];
  orders: Order[] = [...seedOrders];
  invoices: Invoice[] = [...seedInvoices];
  trucks: Truck[] = [...seedTrucks];
  trailers: Trailer[] = [...seedTrailers];
  fuelCards: FuelCard[] = [...seedFuelCards];
  employees: Employee[] = [...seedEmployees];
  fuelTransactions: FuelTransaction[] = [...seedFuelTransactions];
  businessTrips: BusinessTrip[] = [...seedBusinessTrips];
  fuelWriteoffs: FuelWriteoff[] = [...seedFuelWriteoffs];
  reminders: Reminder[] = [...seedReminders];
  integrations: IntegrationConfig[] = [...seedIntegrations];
  migrationPackages: MigrationPackage[] = [...seedMigrationPackages];
  palletMovements: PalletMovement[] = [...seedPalletMovements];
  palletBalances: PalletBalance[] = [...seedPalletBalances];
  hookMovements: HookMovement[] = [...seedHookMovements];
  ferryPrices: FerryPrice[] = [...seedFerryPrices];
  fuelSuppliers: FuelSupplier[] = [...seedFuelSuppliers];
  fuelSupplierInvoices: FuelSupplierInvoice[] = [...seedFuelSupplierInvoices];
  fuelImportFiles: FuelImportFile[] = [...seedFuelImportFiles];
  monthlyFuelBalances: MonthlyFuelBalance[] = [...seedMonthlyFuelBalances];
  fuelNormSettings: FuelNormSettings = { ...seedFuelNormSettings };
  fuelNormsByModel: FuelNormByModel[] = [...seedFuelNormsByModel];
  palletTypes: string[] = ['EUR', 'Kiti'];

  private readGeneratedReminders = new Set<string>();

  getReminders(): Reminder[] {
    const personnel = this.employees.filter(employee => employee.active).flatMap(employee =>
      employee.documents.filter(document => document.validTo).map(document => {
        const id = `emp-document:${employee.id}:${document.id}:${document.validTo}`;
        return {
          id, type: document.type, relatedObjectId: employee.id,
          relatedObjectName: `${employee.firstName} ${employee.lastName}`,
          deadline: document.validTo, responsiblePerson: document.responsiblePerson,
          read: this.readGeneratedReminders.has(id), category: 'document' as const, sourceDocumentId: document.id,
        };
      }));
    return [...this.reminders.filter(reminder => reminder.category !== 'document' || !reminder.relatedObjectId.startsWith('emp-')), ...personnel];
  }

  markGeneratedReminderRead(id: string) {
    this.readGeneratedReminders.add(id);
  }

  private listeners: Set<() => void> = new Set();

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    this.listeners.forEach((l) => l());
  }

  delay(ms = 200): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  nextId(prefix: string): string {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  }
}

export const dataStore = new DataStore();
