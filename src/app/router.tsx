import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { AppShellLayout } from '@/components/layouts/AppShellLayout';
import { DemoProvider } from '@/lib/demo';
import { RouteErrorBoundary } from '@/components/common/RouteErrorBoundary';
import { ROUTES } from '@/config/routes';
import { MapRoute } from '@/features/map/MapRoute';

// Overview
import OverviewPage from '@/features/overview/OverviewPage';

// Clients
import ClientListPage from '@/features/clients/ClientListPage';
import ClientDetailPage from '@/features/clients/ClientDetailPage';

// Orders
import OrderListPage from '@/features/orders/OrderListPage';
import OrderDetailPage from '@/features/orders/OrderDetailPage';

// DI Scan
import DiScanPage from '@/features/di-scan/DiScanPage';
import DiReviewPage from '@/features/di-scan/DiReviewPage';

// Invoices
import InvoiceListPage from '@/features/invoices/InvoiceListPage';
import InvoiceDetailPage from '@/features/invoices/InvoiceDetailPage';

// Trucks
import TruckListPage from '@/features/trucks/TruckListPage';
import TruckDetailPage from '@/features/trucks/TruckDetailPage';

// Trailers
import TrailerListPage from '@/features/trailers/TrailerListPage';
import TrailerDetailPage from '@/features/trailers/TrailerDetailPage';

// Fuel Cards
import FuelCardListPage from '@/features/fuel-cards/FuelCardListPage';

// Personnel
import EmployeeListPage from '@/features/personnel/EmployeeListPage';
import EmployeeDetailPage from '@/features/personnel/EmployeeDetailPage';

// Fuel
import FuelListPage from '@/features/fuel/FuelListPage';
import FuelComparisonPage from '@/features/fuel/FuelComparisonPage';

// Business Trips
import BusinessTripListPage from '@/features/business-trips/BusinessTripListPage';
import BusinessTripDetailPage from '@/features/business-trips/BusinessTripDetailPage';
import BusinessTripFormPage from '@/features/business-trips/BusinessTripFormPage';

// Fuel Write-off
import FuelWriteoffListPage from '@/features/fuel-writeoff/FuelWriteoffListPage';
import FuelWriteoffDetailPage from '@/features/fuel-writeoff/FuelWriteoffDetailPage';
import FuelWriteoffFormPage from '@/features/fuel-writeoff/FuelWriteoffFormPage';

// Reminders
import RemindersPage from '@/features/reminders/RemindersPage';

// Settings
import SettingsPage from '@/features/settings/SettingsPage';
import IntegrationsPage from '@/features/settings/IntegrationsPage';
import MigrationPage from '@/features/settings/MigrationPage';

// Pallets
import PalletListPage from '@/features/pallets/PalletListPage';

const err = <RouteErrorBoundary />;

export const router = createBrowserRouter([
  {
    element: <DemoProvider><AppShellLayout /></DemoProvider>,
    errorElement: err,
    children: [
      { path: ROUTES.OVERVIEW, element: <OverviewPage />, errorElement: err },
      { path: ROUTES.CLIENTS, element: <ClientListPage />, errorElement: err },
      { path: ROUTES.CLIENT_CREATE, element: <ClientDetailPage mode="create" />, errorElement: err },
      { path: ROUTES.CLIENT_DETAIL, element: <ClientDetailPage />, errorElement: err },
      { path: ROUTES.ORDERS, element: <OrderListPage />, errorElement: err },
      { path: ROUTES.ORDER_CREATE, element: <OrderDetailPage mode="create" />, errorElement: err },
      { path: ROUTES.ORDER_DETAIL, element: <OrderDetailPage />, errorElement: err },
      { path: ROUTES.DI_SCAN, element: <DiScanPage />, errorElement: err },
      { path: ROUTES.DI_REVIEW, element: <DiReviewPage />, errorElement: err },
      { path: ROUTES.INVOICES, element: <InvoiceListPage />, errorElement: err },
      { path: ROUTES.INVOICE_CREATE, element: <InvoiceDetailPage mode="create" />, errorElement: err },
      { path: ROUTES.INVOICE_DETAIL, element: <InvoiceDetailPage />, errorElement: err },
      { path: ROUTES.TRUCKS, element: <TruckListPage />, errorElement: err },
      { path: ROUTES.TRUCK_CREATE, element: <TruckDetailPage mode="create" />, errorElement: err },
      { path: ROUTES.TRUCK_DETAIL, element: <TruckDetailPage />, errorElement: err },
      { path: ROUTES.TRAILERS, element: <TrailerListPage />, errorElement: err },
      { path: ROUTES.TRAILER_CREATE, element: <TrailerDetailPage mode="create" />, errorElement: err },
      { path: ROUTES.TRAILER_DETAIL, element: <TrailerDetailPage />, errorElement: err },
      { path: ROUTES.FUEL_CARDS, element: <FuelCardListPage />, errorElement: err },
      { path: ROUTES.FUEL_CARD_DETAIL, element: <FuelCardListPage />, errorElement: err },
      { path: ROUTES.PERSONNEL, element: <EmployeeListPage />, errorElement: err },
      { path: ROUTES.EMPLOYEE_CREATE, element: <EmployeeDetailPage mode="create" />, errorElement: err },
      { path: ROUTES.EMPLOYEE_DETAIL, element: <EmployeeDetailPage />, errorElement: err },
      { path: ROUTES.MAP, element: <MapRoute />, errorElement: err },
      { path: ROUTES.FUEL, element: <FuelListPage />, errorElement: err },
      { path: ROUTES.FUEL_COMPARISON, element: <FuelComparisonPage />, errorElement: err },
      { path: ROUTES.BUSINESS_TRIPS, element: <BusinessTripListPage />, errorElement: err },
      { path: ROUTES.BUSINESS_TRIP_CREATE, element: <BusinessTripFormPage />, errorElement: err },
      { path: ROUTES.BUSINESS_TRIP_DETAIL, element: <BusinessTripDetailPage />, errorElement: err },
      { path: ROUTES.FUEL_WRITEOFF, element: <FuelWriteoffListPage />, errorElement: err },
      { path: ROUTES.FUEL_WRITEOFF_CREATE, element: <FuelWriteoffFormPage />, errorElement: err },
      { path: ROUTES.FUEL_WRITEOFF_DETAIL, element: <FuelWriteoffDetailPage />, errorElement: err },
      { path: ROUTES.REMINDERS, element: <RemindersPage />, errorElement: err },
      { path: ROUTES.SETTINGS, element: <SettingsPage />, errorElement: err },
      { path: ROUTES.SETTINGS_INTEGRATIONS, element: <IntegrationsPage />, errorElement: err },
      { path: ROUTES.SETTINGS_MIGRATION, element: <MigrationPage />, errorElement: err },
      { path: ROUTES.PALLETS, element: <PalletListPage />, errorElement: err },
      { path: '/', element: <OverviewPage />, errorElement: err },
      { path: '*', element: <OverviewPage />, errorElement: err },
    ],
  },
], { basename: import.meta.env.BASE_URL });
