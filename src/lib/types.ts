// Shared domain types for SALŪNĖ system

export type ExecutionStatus = 'Juodraštis' | 'Naujas' | 'Suplanuotas' | 'Vykdomas' | 'Įvykdytas' | 'Atšauktas';
export type InvoiceDocStatus = 'Juodraštis' | 'Išrašyta' | 'Anuliuota';
export type InvoiceSendStatus = 'Neišsiųsta' | 'Išsiųsta' | 'Siuntimo klaida';
export type InvoiceTransferStatus = 'Neperduota' | 'Eksportuota' | 'Perduota apskaitai' | 'Perdavimo klaida';
export type BusinessTripStatus = 'Juodraštis' | 'Patvirtinta' | 'Atšaukta';
export type FuelWriteoffStatus = 'Juodraštis' | 'Patvirtinta' | 'Atšaukta';
export type FuelComparisonResult = 'Sutampa' | 'Kiekio neatitikimas' | 'Nesusieta operacija' | 'Galimas dublikatas' | 'Trūksta duomenų';
export type FuelReviewProgress = 'Neperžiūrėta' | 'Tikrinama' | 'Peržiūrėta';
export type DataFreshness = 'Aktualūs duomenys' | 'Vėluojantys duomenys' | 'Duomenų nėra' | 'Nesusietas objektas';
export type FuelCardStatus = 'Aktyvi' | 'Užblokuota' | 'Nebegalioja';
export type IntegrationStatus = 'Veikia' | 'Klaida' | 'Nekonfigūruota' | 'Galimybės tikslinamos';
export type VehicleType = 'Vilkikas' | 'Puspriekabė';
export type DriverChannel = 'Viber' | 'WhatsApp' | 'SMS';
export type ChannelStatus = 'Prijungtas' | 'Neprijungtas';

export const EXECUTION_STEPS = [
  'Užduotis išsiųsta',
  'Vairuotojas patvirtino',
  'Atvyko pakrauti',
  'Pakrauta',
  'Išvyko',
  'Atvyko iškrauti',
  'Iškrauta',
  'Dokumentai įkelti',
] as const;

export type ExecutionStep = typeof EXECUTION_STEPS[number];
export type StepSource = 'Vairuotojas' | 'Vadybininkas' | 'Sistema';

export interface ExecutionStepRecord {
  step: ExecutionStep;
  completed: boolean;
  timestamp: string | null;
  location: string | null;
  source: StepSource | null;
  comment: string | null;
}

export type PalletExchangeType = 'Su padėklų keitimu' | 'Neutralus' | 'Su kabliais';
export type PalletType = string;

export type FerryType = 'Komplektas' | 'Tik puspriekabė';

export interface TransportLeg {
  id: string;
  orderId: string;
  truckId: string;
  truckPlate: string;
  trailerId: string | null;
  trailerPlate: string | null;
  driverId: string | null;
  driverName: string | null;
  fromLocation: string;
  fromTime: string;
  toLocation: string;
  toTime: string;
}

export interface Ferry {
  id: string;
  orderId: string;
  route: string;
  date: string;
  type: FerryType;
  price: number;
  currency: string;
  invoiceNumber: string | null;
}

export interface FerryPrice {
  id: string;
  type: FerryType;
  price: number;
  currency: string;
}

export type FuelSupplierInvoiceStatus = 'Sutikrinta' | 'Neatitikimas';

export interface FuelSupplier {
  id: string;
  name: string;
  country: string;
  active: boolean;
}

export interface FuelSupplierInvoice {
  id: string;
  number: string;
  supplierId: string;
  supplierName: string;
  periodStart: string;
  periodEnd: string;
  litres: number;
  amountExclVat: number;
  amountInclVat: number;
  currency: string;
  linkedTransactionIds: string[];
  status: FuelSupplierInvoiceStatus;
}

export type FuelImportFileSource = 'SharePoint' | 'Rankiniu būdu';
export type FuelImportFileStatus = 'Nauja' | 'Importuota' | 'Su klaidomis';
export type FuelImportCheckResult = 'Gerai' | 'Dublikatas' | 'Nesusieta';

export interface FuelImportPreviewRow {
  operationId: string;
  dateTime: string;
  card: string;
  location: string;
  product: string;
  litres: number;
  amount: number;
  currency: string;
  truckPlate: string | null;
  check: FuelImportCheckResult;
}

export interface FuelImportFile {
  id: string;
  fileName: string;
  supplierName: string;
  invoiceNumber: string;
  periodStart: string;
  periodEnd: string;
  source: FuelImportFileSource;
  transactionCount: number;
  duplicateCount: number;
  unlinkedCount: number;
  status: FuelImportFileStatus;
  uploadedAt: string;
}

export type FuelBalanceDataSource = 'FMS' | 'e. transportas + norma';

export interface MonthlyFuelBalance {
  id: string;
  truckId: string;
  truckPlate: string;
  month: string;
  openingLitres: number;
  receivedLitres: number;
  usedLitres: number;
  closingLitres: number | null;
  mileageKm: number;
  actualConsumption: number | null;
  norm: number;
  deviationPercent: number | null;
  dataSource: FuelBalanceDataSource;
}

export interface FuelNormSettings {
  allowedExceedPercent: number;
  winterThreshold: number;
  winterStartMonth: string;
  winterEndMonth: string;
}

export interface FuelNormByModel {
  id: string;
  make: string;
  model: string;
  norm: number;
}

export interface PalletCounts {
  beforeLoading: number | null;
  loaded: number | null;
  unloaded: number | null;
  returnedEmpty: number | null;
}

export interface PalletMovement {
  id: string;
  date: string;
  orderId: string;
  orderNumber: string;
  from: string;
  to: string;
  quantity: number;
  type: PalletType;
  source: StepSource;
}

export interface PalletBalance {
  location: string;
  type: PalletType;
  quantity: number;
}

export interface HookMovement {
  id: string;
  date: string;
  orderId: string;
  orderNumber: string;
  from: string;
  to: string;
  quantity: number;
  source: StepSource;
}

export interface BotMessage {
  id: string;
  timestamp: string;
  sender: 'bot' | 'driver';
  text: string;
  kind: 'text' | 'quick-reply' | 'photo' | 'document' | 'pallet-count' | 'hook-count' | 'hook-question';
  fileName?: string;
  palletField?: string;
  palletValue?: number;
  hookValue?: number;
}

export interface OrderDocument {
  id: string;
  name: string;
  type: string;
  uploadedAt: string;
  source: StepSource;
  assetUrl?: string;
}

export interface Client {
  id: string;
  name: string;
  code: string;
  country: string;
  contactPerson: string;
  email: string;
  phone: string;
  paymentTermDays: number;
  active: boolean;
  address: string;
  city: string;
  vatNumber: string;
  defaultCurrency: string;
  notes: string;
  invoiceEmail?: string;
  defaultBankAccountId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RoutePoint {
  id: string;
  type: 'Pakrovimas' | 'Iškrovimas';
  country: string;
  city: string;
  address: string;
  date: string;
  timeWindow: string;
  contact: string;
  note: string;
  coordinates?: string;
}

export interface Order {
  id: string;
  internalNumber: string;
  clientOrderNumber: string;
  clientId: string;
  clientName: string;
  managerId: string;
  managerName: string;
  managerPhone?: string;
  driverMessagesSent?: { at: string; channel: string; manager: string; message: string }[];
  routePoints: RoutePoint[];
  cargoDescription: string;
  weightKg: number;
  pallets: number;
  temperatureRequirement: string | null;
  price: number;
  priceIncludesVat?: boolean;
  currency: string;
  invoiceRecipientId: string | null;
  paymentTermDays: number;
  extraServiceLines: string;
  invoiceNotes: string;
  truckId: string | null;
  trailerId: string | null;
  driverId: string | null;
  assignmentStart: string | null;
  assignmentEnd: string | null;
  status: ExecutionStatus;
  invoiceId: string | null;
  sourceDocument: string | null;
  internalNote: string;
  receivedDate: string;
  palletExchange: PalletExchangeType;
  palletType: PalletType;
  hookCount?: number | null;
  hooksLoaded?: number | null;
  hooksDelivered?: number | null;
  executionSteps: ExecutionStepRecord[];
  palletCounts: PalletCounts;
  botMessages: BotMessage[];
  orderDocuments: OrderDocument[];
  transportLegs: TransportLeg[];
  ferries: Ferry[];
  taskSentAt: string | null;
  createdAt: string;
  updatedAt: string;
  history: HistoryEntry[];
}

export interface DriverSentMessage {
  at: string;
  channel: string;
  manager: string;
  message: string;
}

export interface HistoryEntry {
  id: string;
  timestamp: string;
  user: string;
  action: string;
  comment: string;
}

export interface InvoiceLine {
  id: string;
  orderId: string;
  orderNumber: string;
  description: string;
  quantity: number;
  unitPrice: number;
  vatRate: number;
  amount: number;
}

export interface Invoice {
  id: string;
  number: string;
  clientId: string;
  clientName: string;
  issueDate: string;
  paymentTermDays: number;
  currency: string;
  lines: InvoiceLine[];
  amountExclVat: number;
  vatAmount: number;
  total: number;
  docStatus: InvoiceDocStatus;
  sendStatus: InvoiceSendStatus;
  transferStatus: InvoiceTransferStatus;
  invoiceEmail: string;
  bankAccountId?: string;
  attachmentMode?: 'merged' | 'separate';
  attachments: { name: string; orderId: string; documentId?: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface VehicleDocument {
  id: string;
  type: string;
  number: string;
  validFrom: string;
  validTo: string;
  fileName: string | null;
  responsiblePerson: string;
  assetUrl?: string;
}

export interface VehicleAssignment {
  id: string;
  orderId: string;
  orderNumber: string;
  driverId: string | null;
  driverName: string;
  trailerId: string | null;
  trailerPlate: string | null;
  start: string;
  end: string;
}

export interface TrackingData {
  source: string;
  lastLocation: string | null;
  lastLatitude: number | null;
  lastLongitude: number | null;
  lastMeasurementTime: string | null;
  freshness: DataFreshness;
  objectLink: string | null;
}

export interface Truck {
  id: string;
  plate: string;
  vin: string;
  make: string;
  model: string;
  year: number;
  fuelType: string;
  tankCapacity: number | null;
  active: boolean;
  notes: string;
  documents: VehicleDocument[];
  assignments: VehicleAssignment[];
  tracking: TrackingData;
  fuelCardIds: string[];
  fuelNorm: number;
  fuelNormOverride: boolean;
  hasFms: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Trailer {
  id: string;
  plate: string;
  vin: string;
  type: string;
  make: string;
  model: string;
  year: number;
  active: boolean;
  notes: string;
  reeferUnitNumber: string | null;
  reeferFuelType: string | null;
  reeferCapacity: number | null;
  documents: VehicleDocument[];
  assignments: VehicleAssignment[];
  tracking: TrackingData;
  fuelCardIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface FuelCardAssignment {
  id: string;
  vehicleId: string;
  vehicleType: VehicleType | null;
  vehiclePlate: string;
  start: string;
  end: string | null;
  responsibleEmployeeId: string;
  responsibleEmployeeName: string;
}

export interface FuelCardHistoryEntry {
  id: string;
  timestamp: string;
  action: string;
  user: string;
}

export interface FuelCard {
  id: string;
  supplier: string;
  cardIdentifier: string;
  maskedNumber: string;
  expiryDate: string;
  status: FuelCardStatus;
  allowedProducts: string[];
  demoPinSet?: boolean;
  assignments: FuelCardAssignment[];
  history: FuelCardHistoryEntry[];
  transactions: FuelTransaction[];
}

export interface EmployeeDocument {
  id: string;
  type: string;
  number: string;
  validFrom: string;
  validTo: string;
  fileName: string | null;
  responsiblePerson: string;
}

export interface EmployeeAssignment {
  id: string;
  truckId: string;
  truckPlate: string;
  start: string;
  end: string | null;
  orderId: string | null;
  orderNumber: string | null;
}

export interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  employeeCode: string;
  position: string;
  phone: string;
  email: string;
  employmentStart: string;
  employmentEnd: string | null;
  active: boolean;
  driverLicenceNumber: string | null;
  licenceCategories: string[];
  licenceExpiry: string | null;
  documents: EmployeeDocument[];
  assignments: EmployeeAssignment[];
  businessTripIds: string[];
  channel: DriverChannel | null;
  channelStatus: ChannelStatus;
  createdAt: string;
  updatedAt: string;
}

export interface FuelTransaction {
  id: string;
  date: string;
  time: string;
  supplier: string;
  cardId: string;
  cardIdentifier: string;
  location: string;
  product: string;
  litres: number;
  amount: number;
  currency: string;
  vehicleId: string | null;
  vehicleType: VehicleType | null;
  vehiclePlate: string | null;
  assignmentBasis: string;
  relatedOrderId: string | null;
  relatedOrderNumber: string | null;
  originalTransactionId: string;
  comparisonResult: FuelComparisonResult;
  reviewProgress: FuelReviewProgress;
  telemetrySource: string | null;
  telemetryFillTime: string | null;
  telemetryLitres: number | null;
  telemetryBefore: number | null;
  telemetryAfter: number | null;
  telemetryMeasurementTimes: string | null;
  difference: number | null;
  reviewNotes: { id: string; user: string; timestamp: string; note: string }[];
  sourceDocLink: string | null;
}

export interface BusinessTrip {
  id: string;
  documentNumber: string;
  employeeId: string;
  employeeName: string;
  position: string;
  departureDate: string;
  returnDate: string;
  purpose: string;
  countries: string[];
  cities: string[];
  route: string;
  linkedOrderIds: string[];
  linkedOrderNumbers: string[];
  perDiemByOrder?: Record<string, number>;
  perDiemByRoutePoint?: Record<string, Record<string, number>>;
  truckId: string | null;
  truckPlate: string;
  trailerId: string | null;
  trailerPlate: string;
  assignmentNotes: string;
  preparerId: string;
  preparerName: string;
  approverId: string | null;
  approverName: string | null;
  extraText: string;
  attachments: string[];
  status: BusinessTripStatus;
  createdAt: string;
  updatedAt: string;
}

export interface FuelWriteoff {
  id: string;
  number: string;
  periodStart: string;
  periodEnd: string;
  vehicleId: string;
  vehiclePlate: string;
  vehicleType: VehicleType;
  fuelProduct: string;
  openingBalance: number | null;
  openingBalanceDate: string | null;
  openingBalanceSource: string;
  openingBalanceExplanation: string;
  fuelReceived: number;
  closingBalance: number | null;
  closingBalanceDate: string | null;
  closingBalanceSource: string;
  writeoffQuantity: number | null;
  notes: string;
  preparerId: string;
  preparerName: string;
  approverId: string | null;
  approverName: string | null;
  status: FuelWriteoffStatus;
  transactionRows: { id: string; date: string; litres: number; supplier: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface Reminder {
  id: string;
  type: string;
  relatedObjectId: string;
  relatedObjectName: string;
  deadline: string;
  responsiblePerson: string;
  read: boolean;
  category: 'document' | 'fuel' | 'invoice';
  sourceDocumentId?: string;
}

export interface IntegrationConfig {
  id: string;
  name: string;
  type: string;
  status: IntegrationStatus;
  lastFetch: string | null;
  processedRecords: number;
  errorExplanation: string | null;
  mappings: { externalObject: string; internalId: string; internalName: string; active: boolean }[];
  columnMappings?: { target: string; sourceColumn: string }[];
}

export interface MigrationPackage {
  id: string;
  fileName: string;
  objectGroups: string[];
  found: number;
  valid: number;
  duplicates: number;
  errors: number;
  errorRows: { object: string; field: string; reason: string }[];
  status: 'Patikrinimas' | 'Patvirtinta' | 'Atmesta';
  importedAt: string | null;
}
