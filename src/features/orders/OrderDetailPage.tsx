import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  Group, Box, Text, Tabs, Stack, Alert, ActionIcon, SimpleGrid, Badge, Button,
  Modal, TextInput, Textarea, Select, NumberInput, Checkbox,
} from '@mantine/core';
import {
  FloppyDisk, X, Truck, Receipt, Warning, Plus, Trash, ArrowRight,
  DotsThree, Pencil, XCircle, ArrowUp, ArrowDown, AirplaneTilt,
  MapPin, FileText, Download, Eye, Upload, ArrowClockwise, Copy,
  PaperPlaneTilt, Check,
} from '@phosphor-icons/react';
import { useGetOrderById, useCreateOrder, useUpdateOrder, useAssignTransport, useCheckAssignmentConflict, useCancelOrder, useMarkExecutionStep } from './api/hooks';
import { useGetClients, useGetTrucks, useGetTrailers, useGetEmployees, useGetInvoices, useGetOrders, useGetFerryPrices, useGetFuelSupplierInvoices, useGetPalletTypes } from '@/lib/hooks';
import { PageHeader, Card, DetailGrid, SectionTitle, ListRow } from '@/components/ui';
import { TextField, TextAreaField, SelectField, NumberField, DateField, DateTimeField } from '@/components/ui';
import { StatusBadge } from '@/components/common/StatusBadge';
import { orderDocumentUrl, routeValidationErrors } from './order-details';
import { formatDate, formatDateTime, formatCurrency } from '@/utils/format';
import { notifications } from '@mantine/notifications';
import { DataTable } from '@/components/data-table';
import type { ColumnDef } from '@tanstack/react-table';
import { EXECUTION_STEPS } from '@/lib/types';
import type { RoutePoint, Order, TransportLeg, PalletCounts, OrderDocument, Ferry, FerryType } from '@/lib/types';
import { dataStore } from '@/lib/data-store';
import { DriverMessageCard } from './components/DriverMessageCard';

interface Props {
  mode?: 'create' | 'edit';
}

export default function OrderDetailPage({ mode }: Props) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isCreate = mode === 'create' || !id;
  const isEditing = isCreate || searchParams.get('edit') === 'true';

  const { data: order, isLoading } = useGetOrderById(isCreate ? undefined : id);
  const { data: clients } = useGetClients();
  const { data: trucks } = useGetTrucks();
  const { data: trailers } = useGetTrailers();
  const { data: employees } = useGetEmployees();
  const { data: invoices } = useGetInvoices();
  const { data: orders } = useGetOrders();
  const createMut = useCreateOrder();
  const updateMut = useUpdateOrder();
  const assignMut = useAssignTransport();
  const conflictMut = useCheckAssignmentConflict();
  const cancelMut = useCancelOrder();
  const markStepMut = useMarkExecutionStep();
  const { data: fuelSupplierInvoices } = useGetFuelSupplierInvoices();

  const [form, setForm] = useState<Partial<Order>>({});
  const [routePoints, setRoutePoints] = useState<RoutePoint[]>([]);
  const [isRouteEditing, setIsRouteEditing] = useState(false);
  const [conflicts, setConflicts] = useState<{ type: string; orderNumber: string; dates: string }[]>([]);
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') ?? 'general');
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [markStepOpen, setMarkStepOpen] = useState<number | null>(null);
  const [stepComment, setStepComment] = useState('');
  const [logSourceFilter, setLogSourceFilter] = useState('');
  const [legModalOpen, setLegModalOpen] = useState(false);
  const [legForm, setLegForm] = useState<Partial<TransportLeg>>({});
  const [palletEditOpen, setPalletEditOpen] = useState(false);
  const [palletEditForm, setPalletEditForm] = useState<Partial<PalletCounts> & { hooksReceived?: number | null }>({});
  const [renamingDoc, setRenamingDoc] = useState<OrderDocument | null>(null);
  const [documentName, setDocumentName] = useState('');
  const [docPreview, setDocPreview] = useState<OrderDocument | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [ferryModalOpen, setFerryModalOpen] = useState(false);
  const [ferryEditMode, setFerryEditMode] = useState(false);
  const [ferryForm, setFerryForm] = useState<{ route: string; date: string; type: FerryType; price: number; invoiceNumber: string }>({ route: '', date: '', type: 'Komplektas', price: 800, invoiceNumber: '' });
  const [editingFerryId, setEditingFerryId] = useState<string | null>(null);

  const { data: ferryPrices } = useGetFerryPrices();
  const { data: palletTypes } = useGetPalletTypes();

  useEffect(() => {
    if (order) {
      setForm(order);
      if (isEditing) setRoutePoints(order.routePoints);
    } else if (isCreate) {
      setForm({
        clientId: '', clientOrderNumber: '', status: 'Juodraštis', currency: 'EUR',
        price: 0, paymentTermDays: 30, cargoDescription: '', weightKg: undefined, pallets: undefined,
        temperatureRequirement: null, extraServiceLines: '', invoiceNotes: '', internalNote: '',
        truckId: null, trailerId: null, driverId: null,
        palletExchange: 'Neutralus', palletType: 'EUR', hookCount: null,
      });
      setRoutePoints([
        { id: 'rp-1', type: 'Pakrovimas', country: '', city: '', address: '', date: '', timeWindow: '', contact: '', note: '' },
      ]);
    }
  }, [order, isCreate, isEditing]);

  useEffect(() => {
    setIsRouteEditing(false);
    setValidationErrors({});
  }, [id]);

  const presetClient = clients?.find(client => client.id === searchParams.get('clientId'));
  useEffect(() => {
    if (isCreate && presetClient) {
      setForm(current => current.clientId ? current : {
        ...current, clientId: presetClient.id, clientName: presetClient.name,
        invoiceRecipientId: presetClient.id, priceIncludesVat: presetClient.country === 'Lietuva',
      });
    }
  }, [isCreate, presetClient]);

  useEffect(() => {
    if (form.clientOrderNumber && orders) {
      const dup = orders.find(o => o.clientOrderNumber === form.clientOrderNumber && o.id !== id);
      setDuplicateWarning(dup ? `Užsakymas su kliento nr. „${form.clientOrderNumber}“ jau egzistuoja (${dup.internalNumber}). Patikrinkite, ar nekuriate dublikato.` : null);
    } else {
      setDuplicateWarning(null);
    }
  }, [form.clientOrderNumber, orders, id]);

  const validate = (): boolean => {
    const errors: Record<string, string> = {};
    if (!form.clientId) errors.clientId = 'Privalomas laukas';
    if (!form.clientOrderNumber) errors.clientOrderNumber = 'Privalomas laukas';
    if (!form.receivedDate) errors.receivedDate = 'Privalomas laukas';
    if (!form.price || form.price <= 0) errors.price = 'Privalomas laukas';
    if (form.palletExchange === 'Su kabliais' && (!form.hookCount || form.hookCount < 1)) errors.hookCount = 'Privalomas laukas (min. 1)';
    Object.assign(errors, routeValidationErrors(routePoints));
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const checkConflicts = (truckId: string | null, trailerId: string | null, driverId: string | null, start: string, end: string) => {
    if (!start || !end) return;
    conflictMut.mutateAsync({ orderId: id ?? '', truckId, trailerId, driverId, start, end }).then(setConflicts);
  };

  const addRoutePoint = (type: RoutePoint['type']) => {
    const point: RoutePoint = { id: crypto.randomUUID(), type, country: '', city: '', address: '', date: '', timeWindow: '', contact: '', note: '' };
    setRoutePoints(points => {
      const firstUnload = type === 'Pakrovimas' ? points.findIndex(item => item.type === 'Iškrovimas') : -1;
      const index = firstUnload < 0 ? points.length : firstUnload;
      return [...points.slice(0, index), point, ...points.slice(index)];
    });
    setValidationErrors({});
  };

  const moveRoutePoint = (index: number, offset: number) => {
    const target = index + offset;
    setRoutePoints(points => {
      if (target < 0 || target >= points.length) return points;
      const reordered = [...points];
      const [point] = reordered.splice(index, 1);
      reordered.splice(target, 0, point);
      return reordered;
    });
    setValidationErrors({});
  };

  const removeRoutePoint = (pointId: string) => {
    setRoutePoints(points => points.filter(point => point.id !== pointId));
    setValidationErrors({});
  };

  const saveRoute = () => {
    if (!order || updateMut.isPending) return;
    const errors = routeValidationErrors(routePoints, order.status !== 'Juodraštis');
    setValidationErrors(errors);
    if (Object.keys(errors).length) return;
    updateMut.mutate({ id: order.id, data: { routePoints }, action: 'Atnaujintas maršrutas' }, {
      onSuccess: () => {
        setIsRouteEditing(false);
        notifications.show({ message: 'Maršrutas išsaugotas', color: 'green' });
      },
    });
  };

  const handleSaveDraft = () => {
    const data = { ...form, routePoints, status: form.status ?? 'Juodraštis' };
    if (isCreate) {
      createMut.mutateAsync(data).then((o) => { notifications.show({ message: 'Juodraštis išsaugotas', color: 'green' }); navigate(`/uzsakymai/${o.id}`); });
    } else if (id) {
      updateMut.mutateAsync({ id, data, action: 'Atnaujintas užsakymas' }).then(() => { notifications.show({ message: 'Juodraštis išsaugotas', color: 'green' }); navigate(`/uzsakymai/${id}`); });
    }
  };

  const handleConfirm = () => {
    if (!validate()) {
      notifications.show({ message: 'Užpildykite privalomus laukus', color: 'red' });
      setTimeout(() => { document.querySelector('[data-error="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 100);
      return;
    }
    const data = { ...form, routePoints, status: 'Suplanuotas' as const };
    if (isCreate) {
      createMut.mutateAsync(data).then((o) => { notifications.show({ message: 'Užsakymas sukurtas', color: 'green' }); navigate(`/uzsakymai/${o.id}`); });
    } else if (id) {
      updateMut.mutateAsync({ id, data, action: 'Pakeista būsena', comment: '→ Suplanuotas' }).then(() => { notifications.show({ message: 'Išsaugota', color: 'green' }); navigate(`/uzsakymai/${id}`); });
    }
  };



  const buildValidationErrorsFromOrder = (): Record<string, string> => {
    const errors: Record<string, string> = {};
    if (!order?.clientId) errors.clientId = 'Privalomas laukas';
    if (!order?.clientOrderNumber) errors.clientOrderNumber = 'Privalomas laukas';
    if (!order?.receivedDate) errors.receivedDate = 'Privalomas laukas';
    if (!order?.price || order.price <= 0) errors.price = 'Privalomas laukas';
    if (order?.palletExchange === 'Su kabliais' && (!order?.hookCount || order.hookCount < 1)) errors.hookCount = 'Privalomas laukas (min. 1)';
    Object.assign(errors, routeValidationErrors(order?.routePoints ?? []));
    return errors;
  };

  const changeStatus = (newStatus: Order['status']) => {
    if (!id) return;
    if (newStatus === 'Vykdomas' && (!order?.truckId || !order?.driverId)) {
      notifications.show({ message: 'Negalima pradėti vykdymo be vilkiko ir vairuotojo', color: 'red' });
      return;
    }
    if (newStatus === 'Naujas' && order?.status === 'Juodraštis') {
      const errors = buildValidationErrorsFromOrder();
      if (Object.keys(errors).length > 0) {
        setValidationErrors(errors);
        setForm(order ?? {});
        setRoutePoints(order?.routePoints ?? []);
        notifications.show({ message: 'Užpildykite privalomus laukus', color: 'red' });
        navigate(`/uzsakymai/${id}?edit=true`);
        return;
      }
    }
    updateMut.mutateAsync({ id, data: { status: newStatus }, action: 'Pakeista būsena', comment: `→ ${newStatus}` }).then(() => {
      notifications.show({ message: `Būsena pakeista: ${newStatus}`, color: 'green' });
    });
  };

  const handleMarkStep = () => {
    if (!id || markStepOpen === null) return;
    if (!stepComment.trim()) {
      notifications.show({ message: 'Komentaras privalomas', color: 'red' });
      return;
    }
    markStepMut.mutateAsync({ orderId: id, stepIndex: markStepOpen, comment: stepComment }).then(() => {
      setMarkStepOpen(null);
      setStepComment('');
    });
  };

  const handleSaveFerry = () => {
    if (!id || !order) return;
    if (!ferryForm.route || !ferryForm.date) {
      notifications.show({ message: 'Užpildykite maršrutą ir datą', color: 'red' });
      return;
    }
    const ferries = [...(order.ferries ?? [])];
    if (ferryEditMode && editingFerryId) {
      const idx = ferries.findIndex(f => f.id === editingFerryId);
      if (idx >= 0) ferries[idx] = { ...ferries[idx], route: ferryForm.route, date: ferryForm.date, type: ferryForm.type, price: ferryForm.price, invoiceNumber: ferryForm.invoiceNumber || null };
    } else {
      ferries.push({ id: `fr-${Date.now()}`, orderId: id, route: ferryForm.route, date: ferryForm.date, type: ferryForm.type, price: ferryForm.price, currency: 'EUR', invoiceNumber: ferryForm.invoiceNumber || null });
    }
    const newFerryCost = ferries.reduce((sum, f) => sum + f.price, 0);
    updateMut.mutateAsync({ id, data: { ferries, history: [...(order.history ?? []), { id: `h-${Date.now()}`, timestamp: new Date().toISOString(), user: 'Vadybininkas', action: ferryEditMode ? 'Atnaujintas keltas' : 'Pridėtas keltas', comment: ferryForm.route }] } }).then(() => {
      setFerryModalOpen(false);
      setFerryForm({ route: '', date: '', type: 'Komplektas', price: 800, invoiceNumber: '' });
      setFerryEditMode(false);
      setEditingFerryId(null);
      notifications.show({ message: 'Keltas išsaugotas. Papildomos išlaidos (keltai): ' + newFerryCost.toFixed(2).replace('.', ',') + ' €', color: 'green' });
    });
  };

  const handleDeleteFerry = (ferryId: string) => {
    if (!id || !order) return;
    const ferry = order.ferries?.find(f => f.id === ferryId);
    const ferries = (order.ferries ?? []).filter(f => f.id !== ferryId);
    const newFerryCost = ferries.reduce((sum, f) => sum + f.price, 0);
    updateMut.mutateAsync({ id, data: { ferries, history: [...(order.history ?? []), { id: `h-${Date.now()}`, timestamp: new Date().toISOString(), user: 'Vadybininkas', action: 'Pašalintas keltas', comment: ferry?.route ?? '' }] } }).then(() => {
      notifications.show({ message: 'Keltas pašalintas. Papildomos išlaidos (keltai): ' + (newFerryCost > 0 ? newFerryCost.toFixed(2).replace('.', ',') + ' €' : '0,00 €'), color: 'green' });
    });
  };

  const openFerryModal = () => {
    setFerryEditMode(false);
    setEditingFerryId(null);
    const komplektasPrice = ferryPrices?.find(p => p.type === 'Komplektas')?.price ?? 800;
    setFerryForm({ route: '', date: '', type: 'Komplektas', price: komplektasPrice, invoiceNumber: '' });
    setFerryModalOpen(true);
  };

  const openFerryEditModal = (ferry: Ferry) => {
    setFerryEditMode(true);
    setEditingFerryId(ferry.id);
    setFerryForm({ route: ferry.route, date: ferry.date, type: ferry.type, price: ferry.price, invoiceNumber: ferry.invoiceNumber ?? '' });
    setFerryModalOpen(true);
  };

  const handleAddLeg = () => {
    if (!id || !order) return;
    if (!legForm.truckId || !legForm.fromLocation || !legForm.toLocation) {
      notifications.show({ message: 'Užpildykite vilkiką, nuo ir iki vietas', color: 'red' });
      return;
    }
    const truck = trucks?.find(t => t.id === legForm.truckId);
    const trailer = legForm.trailerId ? trailers?.find(t => t.id === legForm.trailerId) : undefined;
    const drv = legForm.driverId ? employees?.find(e => e.id === legForm.driverId) : undefined;
    const newLeg: TransportLeg = {
      id: `tl-${Date.now()}`,
      orderId: id,
      truckId: legForm.truckId,
      truckPlate: truck?.plate ?? '',
      trailerId: legForm.trailerId ?? null,
      trailerPlate: trailer?.plate ?? null,
      driverId: legForm.driverId ?? null,
      driverName: drv ? `${drv.firstName} ${drv.lastName}` : null,
      fromLocation: legForm.fromLocation,
      fromTime: legForm.fromTime ?? '',
      toLocation: legForm.toLocation,
      toTime: legForm.toTime ?? '',
    };
    updateMut.mutateAsync({ id, data: { transportLegs: [...(order.transportLegs ?? []), newLeg] }, action: 'Pridėtas vilkiko keitimas' }).then(() => {
      setLegModalOpen(false);
      setLegForm({});
      notifications.show({ message: 'Vilkiko keitimas pridėtas', color: 'green' });
    });
  };

  const allTrucks = order?.transportLegs?.length
    ? order.transportLegs.map(l => l.truckPlate).join(' → ')
    : order?.truckId ? trucks?.find(t => t.id === order.truckId)?.plate ?? '—' : '—';

  const allDrivers = order?.transportLegs?.length
    ? order.transportLegs.map(l => l.driverName ?? '—').join(' → ')
    : order?.driverId ? (employees?.find(e => e.id === order.driverId) ? `${employees.find(e => e.id === order.driverId)!.firstName} ${employees.find(e => e.id === order.driverId)!.lastName}` : '—') : '—';

  const ferryCost = order?.ferries?.reduce((sum, f) => sum + f.price, 0) ?? 0;
  const avgFuelPrice = fuelSupplierInvoices && fuelSupplierInvoices.length > 0
    ? fuelSupplierInvoices.reduce((s, i) => s + i.amountExclVat, 0) / fuelSupplierInvoices.reduce((s, i) => s + i.litres, 0)
    : 1.5;
  const estimateDistance = (from: string, to: string): number => {
    const known: Record<string, number> = { 'Vilnius→Poznanė': 600, 'Poznanė→Berlynas': 300 };
    return known[`${from}→${to}`] ?? 500;
  };
  const totalKm = order?.transportLegs?.reduce((s, leg) => s + estimateDistance(leg.fromLocation, leg.toLocation), 0) ?? 0;
  const truckNorm = order?.truckId ? trucks?.find(t => t.id === order.truckId)?.fuelNorm ?? 30 : 30;
  const fuelLitres = totalKm > 0 ? (totalKm * truckNorm) / 100 : 0;
  const fuelCost = fuelLitres * avgFuelPrice;

  if (isLoading && !isCreate) {
    return <Text c="var(--color-text-muted)">Kraunama...</Text>;
  }

  const renderRouteEditor = () => (
    <Stack gap={16}>
      {validationErrors.route && <Alert color="red" role="alert">{validationErrors.route}</Alert>}
      {routePoints.map((rp, idx) => (
        <Box key={rp.id} style={{ border: '1px solid var(--color-border)', borderRadius: 8, padding: 16 }}>
          <Group justify="space-between" mb={16}>
            <Text fw={500} fz="15px" c="var(--color-text-strong)">{rp.type} #{idx + 1}</Text>
            <Group gap={4}>
              <ActionIcon aria-label={`Perkelti tašką ${idx + 1} aukštyn`} disabled={idx === 0} onClick={() => moveRoutePoint(idx, -1)} variant="subtle"><ArrowUp size={16} /></ActionIcon>
              <ActionIcon aria-label={`Perkelti tašką ${idx + 1} žemyn`} disabled={idx === routePoints.length - 1} onClick={() => moveRoutePoint(idx, 1)} variant="subtle"><ArrowDown size={16} /></ActionIcon>
            </Group>
            {routePoints.length > 1 && (
              <ActionIcon variant="subtle" color="red" size={28} aria-label={`Pašalinti tašką ${idx + 1}`} onClick={() => removeRoutePoint(rp.id)}>
                <Trash size={14} />
              </ActionIcon>
            )}
          </Group>
          <SimpleGrid cols={{ base: 1, md: 3 }} spacing={16}>
            <Box data-error={!!validationErrors[`rp-${idx}-type`]}><SelectField label="Tipas" required error={validationErrors[`rp-${idx}-type`]} value={rp.type} onChange={(v) => { const pts = [...routePoints]; pts[idx] = { ...rp, type: (v ?? rp.type) as RoutePoint['type'] }; setRoutePoints(pts); }} data={['Pakrovimas', 'Iškrovimas']} /></Box>
            <Box data-error={!!validationErrors[`rp-${idx}-country`]}><SelectField label="Šalis" required error={validationErrors[`rp-${idx}-country`]} value={rp.country || null} onChange={(v) => { const pts = [...routePoints]; pts[idx] = { ...rp, country: v ?? '' }; setRoutePoints(pts); }} data={['Lietuva', 'Vokietija', 'Švedija', 'Lenkija', 'Estija', 'Latvija', 'Suomija', 'Čekija', 'Nyderlandai']} /></Box>
            <Box data-error={!!validationErrors[`rp-${idx}-city`]}><TextField label="Miestas" required error={validationErrors[`rp-${idx}-city`]} value={rp.city} onChange={(v) => { const pts = [...routePoints]; pts[idx] = { ...rp, city: v }; setRoutePoints(pts); }} /></Box>
          </SimpleGrid>
          <SimpleGrid cols={{ base: 1, md: 3 }} spacing={16} mt={16}>
            <Box data-error={!!validationErrors[`rp-${idx}-address`]}><TextField label="Adresas" required error={validationErrors[`rp-${idx}-address`]} value={rp.address} onChange={(v) => { const pts = [...routePoints]; pts[idx] = { ...rp, address: v }; setRoutePoints(pts); }} /></Box>
            <Box data-error={!!validationErrors[`rp-${idx}-date`]}><DateField label="Data" required error={validationErrors[`rp-${idx}-date`]} value={rp.date || null} onChange={(v) => { const pts = [...routePoints]; pts[idx] = { ...rp, date: v ?? '' }; setRoutePoints(pts); }} clearable /></Box>
            <TextField label="Laiko langas" value={rp.timeWindow} onChange={(v) => { const pts = [...routePoints]; pts[idx] = { ...rp, timeWindow: v }; setRoutePoints(pts); }} placeholder="pvz. 08:00-12:00" />
          </SimpleGrid>
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing={16} mt={16}>
            <TextField label="Koordinatės" value={rp.coordinates ?? ''} placeholder="54.6872, 25.2797" error={validationErrors[`rp-${idx}-coordinates`]} onChange={value => setRoutePoints(points => points.map(point => point.id === rp.id ? { ...point, coordinates: value } : point))} />
            <TextField label="Kontaktas" value={rp.contact} onChange={(v) => { const pts = [...routePoints]; pts[idx] = { ...rp, contact: v }; setRoutePoints(pts); }} />
            <TextField label="Pastaba" value={rp.note} onChange={(v) => { const pts = [...routePoints]; pts[idx] = { ...rp, note: v }; setRoutePoints(pts); }} />
          </SimpleGrid>
        </Box>
      ))}
      <Group>
        <Button size="sm" variant="light" leftSection={<Plus size={16} />} onClick={() => addRoutePoint('Pakrovimas')}>Pridėti pakrovimą</Button>
        <Button size="sm" variant="light" leftSection={<Plus size={16} />} onClick={() => addRoutePoint('Iškrovimas')}>Pridėti iškrovimą</Button>
      </Group>
    </Stack>
  );

  if (isEditing) {
    return (
      <div>
        <PageHeader
          title={isCreate ? 'Naujas užsakymas' : `Redaguoti – ${order?.internalNumber ?? ''}`}
          code="E05"
          showBack
          breadcrumbs={isCreate ? [{ label: 'Užsakymai', href: '/uzsakymai' }, { label: 'Naujas' }] : [{ label: 'Užsakymai', href: '/uzsakymai' }, { label: order?.internalNumber ?? '', href: `/uzsakymai/${id}` }, { label: 'Redaguoti' }]}
          actions={[
            { label: 'Atšaukti', icon: <X size={16} />, variant: 'tertiary', onClick: () => navigate(isCreate ? '/uzsakymai' : `/uzsakymai/${id}`) },
            { label: 'Išsaugoti juodraštį', icon: <FloppyDisk size={16} />, variant: 'secondary', onClick: handleSaveDraft },
            { label: 'Patvirtinti', icon: <ArrowRight size={16} />, variant: 'primary', onClick: handleConfirm },
          ]}
        />
        <Stack gap={24}>
          {duplicateWarning && (
            <Alert icon={<Warning size={16} />} color="orange" variant="light">{duplicateWarning}</Alert>
          )}
          <Stack gap={24}>

            <div>
              <Card>
                <Stack gap={24}>
                  <div>
                    <SectionTitle>Klientas ir užsakymas</SectionTitle>
                    <SimpleGrid cols={{ base: 1, md: 2, lg: 3 }} spacing={16}>
                      <Box data-error={!!validationErrors.clientId}><SelectField label="Klientas" required error={validationErrors.clientId} value={form.clientId ?? null} onChange={(v) => {
                        const next = clients?.find(c => c.id === v);
                        setForm(current => ({ ...current, clientId: v ?? '', clientName: next?.name ?? '',
                          invoiceRecipientId: !current.invoiceRecipientId || current.invoiceRecipientId === current.clientId ? v : current.invoiceRecipientId,
                          priceIncludesVat: next?.country === 'Lietuva' }));
                      }} data={clients?.map(c => ({ value: c.id, label: c.name })) ?? []} searchable /></Box>
                      <Box data-error={!!validationErrors.clientOrderNumber}><TextField label="Kliento užsakymo nr." required error={validationErrors.clientOrderNumber} value={form.clientOrderNumber ?? ''} onChange={(v) => setForm({ ...form, clientOrderNumber: v })} /></Box>
                      <Box data-error={!!validationErrors.receivedDate}><DateField label="Gavimo data" required error={validationErrors.receivedDate} value={form.receivedDate ?? null} onChange={(v) => setForm({ ...form, receivedDate: v ?? undefined })} clearable /></Box>
                    </SimpleGrid>
                  </div>
                  <div>
                    <SectionTitle>Padėklų keitimas</SectionTitle>
                    <SimpleGrid cols={{ base: 1, md: 2 }} spacing={16}>
                      <SelectField label="Padėklų keitimas" value={form.palletExchange ?? 'Neutralus'} onChange={(v) => setForm({ ...form, palletExchange: (v ?? 'Neutralus') as 'Su padėklų keitimu' | 'Neutralus' | 'Su kabliais' })} data={['Su padėklų keitimu', 'Neutralus', 'Su kabliais']} />
                      {form.palletExchange === 'Su padėklų keitimu' && (
                        <SelectField label="Padėklų tipas" value={form.palletType ?? 'EUR'} onChange={(v) => setForm({ ...form, palletType: (v ?? 'EUR') as string })} data={palletTypes ?? ['EUR', 'Kiti']} />
                      )}
                      {form.palletExchange === 'Su kabliais' && (
                        <Box data-error={!!validationErrors.hookCount}><NumberField label="Kablių kiekis (pakrauta)" required error={validationErrors.hookCount} value={form.hookCount ?? undefined} onChange={(v) => setForm({ ...form, hookCount: v, hooksLoaded: v })} min={1} /></Box>
                      )}
                      {form.palletExchange === 'Su kabliais' && <NumberField label="Kablių kiekis (atiduota)" value={form.hooksDelivered ?? 0} onChange={v => setForm({ ...form, hooksDelivered: v })} min={0} />}
                    </SimpleGrid>
                  </div>
                  <div>
                    <SectionTitle>Pastabos</SectionTitle>
                    <TextAreaField label="Vidinė pastaba" value={form.internalNote ?? ''} onChange={(v) => setForm({ ...form, internalNote: v })} minRows={2} />
                  </div>
                </Stack>
              </Card>
            </div>

            <div>
              <Card>
                <Stack gap={16}>
                  <SectionTitle>Maršrutas</SectionTitle>
                  {renderRouteEditor()}
                </Stack>
              </Card>
            </div>

            <div>
              <Card>
                <Stack gap={24}>
                  <div>
                    <SectionTitle>Krovinys</SectionTitle>
                    <SimpleGrid cols={{ base: 1, md: 3 }} spacing={16}>
                      <NumberField label="Svoris" value={form.weightKg} onChange={(v) => setForm({ ...form, weightKg: v })} unit="kg" />
                      <NumberField label="Paletės" value={form.pallets} onChange={(v) => setForm({ ...form, pallets: v })} min={0} />
                      <TextField label="Temperatūros reikalavimas" value={form.temperatureRequirement ?? ''} onChange={(v) => setForm({ ...form, temperatureRequirement: v || null })} placeholder="pvz. +2°C iki +6°C" />
                    </SimpleGrid>
                  </div>
                  <div>
                    <SectionTitle>Aprašymas</SectionTitle>
                    <Box><TextAreaField label="Krovinio aprašymas" value={form.cargoDescription ?? ''} onChange={(v) => setForm({ ...form, cargoDescription: v })} minRows={2} /></Box>
                  </div>
                </Stack>
              </Card>
            </div>

            <div>
              <Card>
                <Stack gap={24}>
                  <div>
                    <SectionTitle>Komerciniai duomenys</SectionTitle>
                    <SimpleGrid cols={{ base: 1, md: 3 }} spacing={16}>
                      <Box data-error={!!validationErrors.price}><NumberField label="Sutarta kaina" required error={validationErrors.price} value={form.price ?? 0} onChange={(v) => setForm({ ...form, price: v })} unit="€" min={0} /></Box>
                      <Checkbox label="Kaina su PVM" checked={form.priceIncludesVat ?? false} onChange={event => setForm({ ...form, priceIncludesVat: event.currentTarget.checked })} />
                      <SelectField label="Valiuta" required value={form.currency ?? 'EUR'} onChange={(v) => setForm({ ...form, currency: v ?? 'EUR' })} data={['EUR', 'USD', 'SEK', 'PLN']} />
                      <NumberField label="Mokėjimo terminas" value={form.paymentTermDays ?? 30} onChange={(v) => setForm({ ...form, paymentTermDays: v })} unit="d." min={0} />
                    </SimpleGrid>
                  </div>
                  <div>
                    <SectionTitle>Sąskaitos duomenys</SectionTitle>
                    <SimpleGrid cols={{ base: 1, md: 2 }} spacing={16}>
                      <SelectField label="Sąskaitos gavėjas" value={form.invoiceRecipientId || form.clientId || null} onChange={(v) => setForm({ ...form, invoiceRecipientId: v })} data={clients?.map(c => ({ value: c.id, label: c.name })) ?? []} clearable />
                      <TextAreaField label="Papildomos paslaugos" value={form.extraServiceLines ?? ''} onChange={(v) => setForm({ ...form, extraServiceLines: v })} minRows={1} />
                    </SimpleGrid>
                  </div>
                  <TextAreaField label="Sąskaitos pastabos" value={form.invoiceNotes ?? ''} onChange={(v) => setForm({ ...form, invoiceNotes: v })} minRows={1} />
                </Stack>
              </Card>
            </div>

            <div>
              <Card>
                <Stack gap={24}>
                  <div>
                    <SectionTitle>Transporto priskyrimas</SectionTitle>
                    <SimpleGrid cols={{ base: 1, md: 3 }} spacing={16}>
                      <SelectField label="Vilkikas" value={form.truckId ?? null} onChange={(v) => { setForm({ ...form, truckId: v }); checkConflicts(v, form.trailerId ?? null, form.driverId ?? null, form.assignmentStart ?? '', form.assignmentEnd ?? ''); }} data={trucks?.filter(t => t.active).map(t => ({ value: t.id, label: t.plate })) ?? []} searchable clearable />
                      <SelectField label="Puspriekabė" value={form.trailerId ?? null} onChange={(v) => { setForm({ ...form, trailerId: v }); checkConflicts(form.truckId ?? null, v, form.driverId ?? null, form.assignmentStart ?? '', form.assignmentEnd ?? ''); }} data={trailers?.filter(t => t.active).map(t => ({ value: t.id, label: t.plate })) ?? []} searchable clearable />
                      <SelectField label="Vairuotojas" value={form.driverId ?? null} onChange={(v) => { setForm({ ...form, driverId: v }); checkConflicts(form.truckId ?? null, form.trailerId ?? null, v, form.assignmentStart ?? '', form.assignmentEnd ?? ''); }} data={employees?.filter(e => e.active && e.position === 'Vairuotojas').map(e => ({ value: e.id, label: `${e.firstName} ${e.lastName}` })) ?? []} searchable clearable />
                    </SimpleGrid>
                  </div>
                  <div>
                    <SectionTitle>Priskyrimo laikotarpis</SectionTitle>
                    <Text size="sm" c="dimmed" mb="xs">Vilkiko, puspriekabės ir vairuotojo rezervacija šiam užsakymui. Laikotarpis naudojamas patikrinti, ar priskyrimai nesidubliuoja.</Text>
                    <SimpleGrid cols={{ base: 1, md: 2 }} spacing={16}>
                      <DateTimeField label="Pradžia" value={form.assignmentStart ?? null} onChange={(v) => { setForm({ ...form, assignmentStart: v }); checkConflicts(form.truckId ?? null, form.trailerId ?? null, form.driverId ?? null, v ?? '', form.assignmentEnd ?? ''); }} />
                      <DateTimeField label="Pabaiga" value={form.assignmentEnd ?? null} onChange={(v) => { setForm({ ...form, assignmentEnd: v }); checkConflicts(form.truckId ?? null, form.trailerId ?? null, form.driverId ?? null, form.assignmentStart ?? '', v ?? ''); }} />
                    </SimpleGrid>
                  </div>

                  {conflicts.length > 0 && (
                    <Alert icon={<Warning size={16} />} color="red" variant="light" title="Transporto priskyrimo konfliktas">
                      <Stack gap={4}>
                        {conflicts.map((c, i) => (
                          <Text key={i} fz="13px">
                            {c.type} jau priskirtas užsakymui{' '}
                            <Text component="span" c="var(--color-accent)" fw={500} style={{ textDecoration: 'underline', cursor: 'pointer' }} onClick={() => {
                              const ord = dataStore.orders.find(o => o.internalNumber === c.orderNumber);
                              if (ord) navigate(`/uzsakymai/${ord.id}`);
                            }}>{c.orderNumber}</Text>{' '}({c.dates})
                          </Text>
                        ))}
                      </Stack>
                    </Alert>
                  )}

                  {trucks?.find(t => t.id === form.truckId)?.documents.some(d => d.validTo < (form.assignmentEnd ?? '9999')) && (
                    <Alert icon={<Warning size={16} />} color="orange" variant="light">
                      Pasirinkto vilkiko dokumentas nebegalios priskyrimo laikotarpiu. Patikrinkite techninę apžiūrą.
                    </Alert>
                  )}
                </Stack>
              </Card>
            </div>
          </Stack>
        </Stack>
      </div>
    );
  }

  // View mode (E06)
  const loadPt = order?.routePoints.find(p => p.type === 'Pakrovimas');
  const unloadPt = order?.routePoints.find(p => p.type === 'Iškrovimas');
  const invoice = invoices?.find(i => i.id === order?.invoiceId);
  const driver = order?.driverId ? employees?.find(e => e.id === order.driverId) : undefined;
  const handleCopiedDriverMessage = () => {
    if (!id || !order) return;
    updateMut.mutateAsync({
      id,
      data: {
        history: [
          ...order.history,
          { id: `h-${Date.now()}`, timestamp: new Date().toISOString(), user: 'Vadybininkas', action: 'Žinutė vairuotojui nukopijuota', comment: '' },
        ],
      },
    });
  };

  const statusOrder = ['Juodraštis', 'Naujas', 'Suplanuotas', 'Vykdomas', 'Įvykdytas'] as const;
  const currentStatusIdx = order ? statusOrder.indexOf(order.status as typeof statusOrder[number]) : -1;

  const statusActions: { label: string; icon: React.ReactNode; variant: 'primary' | 'secondary' | 'tertiary' | 'danger'; onClick: () => void }[] = [];
  const moreActions: { label: string; icon: React.ReactNode; variant: 'primary' | 'secondary' | 'tertiary' | 'danger'; onClick: () => void }[] = [];

  if (order?.status === 'Juodraštis') {
    statusActions.push({ label: 'Patvirtinti užsakymą', icon: <ArrowRight size={16} />, variant: 'primary', onClick: () => changeStatus('Naujas') });
  } else if (order?.status === 'Naujas') {
    if (!order.truckId) {
      statusActions.push({ label: 'Priskirti transportą', icon: <Truck size={16} />, variant: 'primary', onClick: () => navigate(`/uzsakymai/${id}?tab=transport`) });
    } else {
      statusActions.push({ label: 'Suplanuoti', icon: <ArrowRight size={16} />, variant: 'primary', onClick: () => changeStatus('Suplanuotas') });
    }
  } else if (order?.status === 'Suplanuotas') {
    if (!order.truckId || !order.driverId) {
      statusActions.push({ label: 'Priskirti transportą', icon: <Truck size={16} />, variant: 'primary', onClick: () => navigate(`/uzsakymai/${id}?tab=transport`) });
    } else if (order.taskSentAt) {
      statusActions.push({ label: 'Pradėti vykdymą', icon: <ArrowRight size={16} />, variant: 'primary', onClick: () => changeStatus('Vykdomas') });
      moreActions.push({ label: 'Siųsti pakartotinai', icon: <PaperPlaneTilt size={16} />, variant: 'tertiary', onClick: () => { setActiveTab('transport'); setTimeout(() => { document.getElementById('zinute-vairuotojui')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 150); } });
    } else {
      statusActions.push({ label: 'Siųsti užduotį vairuotojui', icon: <PaperPlaneTilt size={16} />, variant: 'primary', onClick: () => { setActiveTab('transport'); setTimeout(() => { document.getElementById('zinute-vairuotojui')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 150); } });
    }
  } else if (order?.status === 'Vykdomas') {
    statusActions.push({ label: 'Pažymėti įvykdytu', icon: <ArrowRight size={16} />, variant: 'primary', onClick: () => changeStatus('Įvykdytas') });
  } else if (order?.status === 'Įvykdytas') {
    if (!order.invoiceId) {
      statusActions.push({ label: 'Parengti sąskaitą', icon: <Receipt size={16} />, variant: 'primary', onClick: () => navigate(`/saskaitos/nauja?orderId=${id}`) });
    } else if (invoice) {
      statusActions.push({ label: 'Atidaryti sąskaitą', icon: <Receipt size={16} />, variant: 'primary', onClick: () => navigate(`/saskaitos/${invoice.id}`) });
    }
  }

  if (order?.driverId && order?.status !== 'Atšauktas' && order?.status !== 'Juodraštis') {
    statusActions.push({ label: 'Parengti komandiruotę', icon: <AirplaneTilt size={16} />, variant: 'secondary', onClick: () => navigate(`/komandiruotes/nauja?orderId=${id}&employeeId=${order.driverId}`) });
  }
  if (order?.status !== 'Atšauktas') {
    statusActions.push({ label: 'Redaguoti', icon: <Pencil size={16} />, variant: 'secondary', onClick: () => navigate(`/uzsakymai/${id}?edit=true`) });
  }

  if (order?.status !== 'Atšauktas' && order?.truckId) {
    moreActions.push({ label: 'Keisti transportą', icon: <Truck size={16} />, variant: 'tertiary', onClick: () => navigate(`/uzsakymai/${id}?edit=true`) });
  }
  if (order?.status !== 'Atšauktas' && order?.status !== 'Įvykdytas') {
    for (let i = currentStatusIdx + 1; i < statusOrder.length; i++) {
      const s = statusOrder[i];
      if (s === 'Vykdomas' && (!order?.truckId || !order?.driverId)) continue;
      moreActions.push({ label: `Keisti būseną → ${s}`, icon: <ArrowRight size={16} />, variant: 'tertiary', onClick: () => changeStatus(s) });
    }
  }
  if (order?.status !== 'Atšauktas' && order?.status !== 'Įvykdytas') {
    moreActions.push({ label: 'Atšaukti užsakymą', icon: <XCircle size={16} />, variant: 'danger', onClick: () => { if (id) { cancelMut.mutateAsync(id); notifications.show({ message: 'Užsakymas atšauktas', color: 'green' }); } } });
  }

  const currentStepIdx = order?.executionSteps?.findIndex(s => !s.completed) ?? -1;
  const lastCompletedStep = order?.executionSteps ? [...order.executionSteps].reverse().find(s => s.completed) : undefined;
  const palletDiff = order?.palletCounts ? (order.palletCounts.returnedEmpty ?? 0) - (order.palletCounts.unloaded ?? 0) : 0;

  const filteredLog = order?.history.filter(h => {
    if (!logSourceFilter) return true;
    return h.user.includes(logSourceFilter) || h.action.includes(logSourceFilter);
  }) ?? [];

  return (
    <div>
      <PageHeader
        title={order?.internalNumber ?? ''}
        code="E06"
        showBack
        breadcrumbs={[{ label: 'Užsakymai', href: '/uzsakymai' }, { label: order?.internalNumber ?? '' }]}
        status={order ? <StatusBadge status={order.status} /> : undefined}
        actions={[...statusActions, ...moreActions]}
      />
      <Group gap={24} align="flex-start" wrap="wrap" style={{ flexDirection: 'row' }}>
        <Box style={{ flex: 2, minWidth: 0, flexBasis: 600 }}>
          <Stack gap={24}>
            <Tabs value={activeTab} onChange={(v) => setActiveTab(v ?? 'general')}>
              <Tabs.List>
                <Tabs.Tab value="general">Bendra informacija</Tabs.Tab>
                <Tabs.Tab value="route">Maršrutas</Tabs.Tab>
                <Tabs.Tab value="transport">Transportas</Tabs.Tab>
                <Tabs.Tab value="execution">Vykdymas</Tabs.Tab>
                <Tabs.Tab value="documents">Dokumentai</Tabs.Tab>
                <Tabs.Tab value="pallets">Padėklai</Tabs.Tab>
                <Tabs.Tab value="log">Žurnalas</Tabs.Tab>
              </Tabs.List>

              <Tabs.Panel value="general" pt={24}>
                <Card>
                  <Stack gap={24}>
                    <div>
                      <SectionTitle>Užsakymo duomenys</SectionTitle>
                      <DetailGrid items={[
                        { label: 'Klientas', value: <Text component={Link} to={`/klientai/${order?.clientId}`} c="var(--color-accent)" style={{ textDecoration: 'none' }}>{order?.clientName}</Text> },
                        { label: 'Kliento užsakymo nr.', value: order?.clientOrderNumber || '—' },
                        { label: 'Gavimo data', value: formatDate(order?.receivedDate ?? null) },
                        { label: 'Padėklų keitimas', value: <StatusBadge status={order?.palletExchange ?? 'Neutralus'} /> },
                        ...(order?.palletExchange === 'Su padėklų keitimu' ? [{ label: 'Padėklų tipas', value: order?.palletType ?? 'EUR' }] : []),
                        ...(order?.palletExchange === 'Su kabliais' ? [{ label: 'Kablių kiekis', value: order?.hookCount != null ? `${order.hookCount} vnt.` : '—' }] : []),
                      ]} />
                    </div>
                    <div>
                      <SectionTitle>Krovinys</SectionTitle>
                      <DetailGrid items={[
                        { label: 'Krovinys', value: order?.cargoDescription || '—' },
                        { label: 'Svoris', value: order?.weightKg ? `${order.weightKg} kg` : '—' },
                        { label: 'Paletės', value: order?.pallets ? order.pallets : '—' },
                        { label: 'Temperatūros reikalavimas', value: order?.temperatureRequirement || '—', fullWidth: true },
                      ]} />
                    </div>
                    <div>
                      <SectionTitle>Komerciniai duomenys</SectionTitle>
                      <DetailGrid items={[
                        { label: 'Kaina', value: order?.price ? `${formatCurrency(order.price, order.currency)} ${order.priceIncludesVat ? 'su PVM' : 'be PVM'}` : '—' },
                        { label: 'Mokėjimo terminas', value: `${order?.paymentTermDays ?? 0} d.` },
                        { label: 'Sąskaita', value: invoice ? <Text component={Link} to={`/saskaitos/${invoice.id}`} c="var(--color-accent)">{invoice.number}</Text> : '—' },
                        { label: 'Vadybininkas', value: order?.managerName || '—' },
                        { label: 'Papildomos išlaidos (keltai)', value: ferryCost > 0 ? formatCurrency(ferryCost, 'EUR') : '—' },
                        { label: 'Kuro savikaina', value: fuelCost > 0 ? formatCurrency(fuelCost, 'EUR') : '—' },
                        { label: 'Užsakymo savikaina', value: (ferryCost + fuelCost) > 0 ? formatCurrency(ferryCost + fuelCost, 'EUR') : '—' },
                        { label: 'Vidinė pastaba', value: order?.internalNote || '—', fullWidth: true },
                      ]} />
                    </div>
                  </Stack>
                </Card>
              </Tabs.Panel>

              <Tabs.Panel value="route" pt={24}>
                <Stack gap={16}>
                  <Group justify="space-between" align="center">
                    <Text fz="15px" c="var(--color-text-secondary)">
                      {(order?.routePoints.length ?? 0)} taškai
                      {loadPt && unloadPt ? ` · Pakrovimas ${formatDate(loadPt.date)} → Iškrovimas ${formatDate(unloadPt.date)}` : ''}
                    </Text>
                    <Group>
                      {order && order.status !== 'Atšauktas' && !isRouteEditing && (
                        <Button variant="outline" size="sm" leftSection={<Pencil size={16} />} onClick={() => {
                          setRoutePoints(order.routePoints);
                          setValidationErrors({});
                          setIsRouteEditing(true);
                        }}>Redaguoti maršrutą</Button>
                      )}
                      {!isRouteEditing && <Button variant="outline" size="sm" leftSection={<MapPin size={16} />} onClick={() => navigate(`/zemelapis?order=${id}`)} styles={{ root: { height: 36 } }}>Rodyti žemėlapyje</Button>}
                    </Group>
                  </Group>
                  {isRouteEditing ? <Card>
                    {renderRouteEditor()}
                    <Group justify="flex-end" mt="md">
                      <Button variant="subtle" disabled={updateMut.isPending} onClick={() => {
                        setRoutePoints(order?.routePoints ?? []);
                        setValidationErrors({});
                        setIsRouteEditing(false);
                      }}>Atšaukti</Button>
                      <Button loading={updateMut.isPending} onClick={saveRoute}>Išsaugoti maršrutą</Button>
                    </Group>
                  </Card> : <Stack gap={0}>
                    {order?.routePoints.map((rp, idx) => {
                      const isLast = idx === (order?.routePoints.length ?? 0) - 1;
                      return (
                        <Box key={rp.id} style={{ position: 'relative', paddingBottom: isLast ? 0 : 16 }}>
                          <Box style={{ border: '1px solid var(--color-border)', borderRadius: 8, padding: 16, position: 'relative' }}>
                            <Group gap="sm" align="center" mb={12}>
                              <Box style={{ width: 28, height: 28, borderRadius: '50%', backgroundColor: rp.type === 'Pakrovimas' ? 'var(--color-accent)' : 'var(--color-success)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, fontSize: 13, flexShrink: 0 }}>{idx + 1}</Box>
                              <Text fw={500} fz="15px" c="var(--color-text-strong)">{rp.type} · {rp.city}{rp.country ? `, ${rp.country}` : ''}</Text>
                            </Group>
                            <DetailGrid items={[
                              { label: 'Adresas', value: rp.address || '—' },
                              { label: 'Koordinatės', value: rp.coordinates || '—' },
                              { label: 'Data', value: formatDate(rp.date || null) },
                              { label: 'Laiko langas', value: rp.timeWindow || '—' },
                              { label: 'Kontaktas', value: rp.contact || '—' },
                              { label: 'Pastaba', value: rp.note || '—', fullWidth: true },
                            ]} />
                          </Box>
                          {!isLast && <Box style={{ position: 'absolute', left: 30, top: '100%', width: 2, height: 16, backgroundColor: 'var(--color-border)' }} />}
                        </Box>
                      );
                    })}
                  </Stack>}
                </Stack>
              </Tabs.Panel>

              <Tabs.Panel value="transport" pt={24}>
                <Stack gap={16}>
                <Card>
                  <Stack gap={24}>
                    <div>
                      <SectionTitle>Priskirtas transportas</SectionTitle>
                      <DetailGrid items={[
                        { label: 'Vilkikas', value: order?.truckId ? <Group gap="sm"><Text component={Link} to={`/vilkikai/${order.truckId}`} c="var(--color-accent)" fw={500}>{trucks?.find(t => t.id === order.truckId)?.plate}</Text><Text fz="13px" c="var(--color-text-secondary)">{trucks?.find(t => t.id === order.truckId)?.make} {trucks?.find(t => t.id === order.truckId)?.model}</Text></Group> : 'Nepriskirtas' },
                        { label: 'Puspriekabė', value: order?.trailerId ? <Group gap="sm"><Text component={Link} to={`/puspriekabes/${order.trailerId}`} c="var(--color-accent)" fw={500}>{trailers?.find(t => t.id === order.trailerId)?.plate}</Text><Text fz="13px" c="var(--color-text-secondary)">{trailers?.find(t => t.id === order.trailerId)?.make} {trailers?.find(t => t.id === order.trailerId)?.model}</Text></Group> : 'Nepriskirta' },
                        { label: 'Vairuotojas', value: driver ? <Text component={Link} to={`/personalas/${order?.driverId}`} c="var(--color-accent)" fw={500}>{driver.firstName} {driver.lastName}</Text> : 'Nepriskirtas' },
                        { label: 'Priskyrimo pradžia', value: formatDateTime(order?.assignmentStart ?? null) },
                        { label: 'Priskyrimo pabaiga', value: formatDateTime(order?.assignmentEnd ?? null) },
                        { label: 'Vairuotojo kanalas', value: driver?.channel ? `${driver.channel} (${driver.channelStatus})` : '—' },
                      ]} />
                    </div>
                    {!order?.truckId && order?.status !== 'Atšauktas' && (
                      <Alert icon={<Warning size={16} />} color="orange" variant="light">
                        Transportas dar nepriskirtas. Atidarykite redagavimą, kad priskirtumėte vilkiką, puspriekabę ir vairuotoją.
                      </Alert>
                    )}
                  </Stack>
                </Card>

                <Card id="zinute-vairuotojui">
                  {order && (
                    <DriverMessageCard
                      order={order}
                      employees={employees ?? []}
                      trucks={trucks ?? []}
                      trailers={trailers ?? []}
                      onCopy={handleCopiedDriverMessage}
                    />
                  )}
                </Card>

                <Card>
                  <Stack gap={16}>
                    <Group justify="space-between" align="center">
                      <SectionTitle>Maršruto atkarpos</SectionTitle>
                      {order?.status !== 'Atšauktas' && (
                        <Button variant="outline" size="sm" leftSection={<Plus size={16} />} onClick={() => setLegModalOpen(true)} styles={{ root: { height: 36 } }}>Pridėti vilkiko keitimą</Button>
                      )}
                    </Group>
                    {order?.transportLegs && order.transportLegs.length > 0 ? (
                      <Box style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                          <thead>
                            <tr>
                              <th style={{ textAlign: 'left', padding: '8px 12px', fontSize: 13, color: 'var(--color-text-hint)', borderBottom: '1px solid var(--color-border)' }}>Nr.</th>
                              <th style={{ textAlign: 'left', padding: '8px 12px', fontSize: 13, color: 'var(--color-text-hint)', borderBottom: '1px solid var(--color-border)' }}>Vilkikas</th>
                              <th style={{ textAlign: 'left', padding: '8px 12px', fontSize: 13, color: 'var(--color-text-hint)', borderBottom: '1px solid var(--color-border)' }}>Puspriekabė</th>
                              <th style={{ textAlign: 'left', padding: '8px 12px', fontSize: 13, color: 'var(--color-text-hint)', borderBottom: '1px solid var(--color-border)' }}>Vairuotojas</th>
                              <th style={{ textAlign: 'left', padding: '8px 12px', fontSize: 13, color: 'var(--color-text-hint)', borderBottom: '1px solid var(--color-border)' }}>Nuo</th>
                              <th style={{ textAlign: 'left', padding: '8px 12px', fontSize: 13, color: 'var(--color-text-hint)', borderBottom: '1px solid var(--color-border)' }}>Iki</th>
                            </tr>
                          </thead>
                          <tbody>
                            {order.transportLegs.map((leg, idx) => (
                              <tr key={leg.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                                <td style={{ padding: '10px 12px', fontSize: 14 }}>{idx + 1}</td>
                                <td style={{ padding: '10px 12px', fontSize: 14 }}>{leg.truckPlate}</td>
                                <td style={{ padding: '10px 12px', fontSize: 14 }}>{leg.trailerPlate ?? '—'}</td>
                                <td style={{ padding: '10px 12px', fontSize: 14 }}>{leg.driverName ?? '—'}</td>
                                <td style={{ padding: '10px 12px', fontSize: 14 }}>{leg.fromLocation}<br /><Text fz={12} c="var(--color-text-muted)">{formatDateTime(leg.fromTime)}</Text></td>
                                <td style={{ padding: '10px 12px', fontSize: 14 }}>{leg.toLocation}<br /><Text fz={12} c="var(--color-text-muted)">{formatDateTime(leg.toTime)}</Text></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </Box>
                    ) : (
                      <Text c="var(--color-text-muted)">Vilkiko keitimų nėra. Užsakymas vykdomas vienu vilkiku.</Text>
                    )}
                  </Stack>
                </Card>

                <Card>
                  <Stack gap={16}>
                    <Group justify="space-between" align="center">
                      <SectionTitle>Keltai</SectionTitle>
                      {order?.status !== 'Atšauktas' && (
                        <Button variant="outline" size="sm" leftSection={<Plus size={16} />} onClick={openFerryModal} styles={{ root: { height: 36 } }}>Pridėti keltą</Button>
                      )}
                    </Group>
                    {order?.ferries && order.ferries.length > 0 ? (
                      <Box style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                          <thead>
                            <tr>
                              <th style={{ textAlign: 'left', padding: '8px 12px', fontSize: 13, color: 'var(--color-text-hint)', borderBottom: '1px solid var(--color-border)' }}>Maršrutas</th>
                              <th style={{ textAlign: 'left', padding: '8px 12px', fontSize: 13, color: 'var(--color-text-hint)', borderBottom: '1px solid var(--color-border)' }}>Data</th>
                              <th style={{ textAlign: 'left', padding: '8px 12px', fontSize: 13, color: 'var(--color-text-hint)', borderBottom: '1px solid var(--color-border)' }}>Tipas</th>
                              <th style={{ textAlign: 'left', padding: '8px 12px', fontSize: 13, color: 'var(--color-text-hint)', borderBottom: '1px solid var(--color-border)' }}>Kaina</th>
                              <th style={{ textAlign: 'left', padding: '8px 12px', fontSize: 13, color: 'var(--color-text-hint)', borderBottom: '1px solid var(--color-border)' }}>Sąskaita</th>
                              <th style={{ textAlign: 'right', padding: '8px 12px', fontSize: 13, color: 'var(--color-text-hint)', borderBottom: '1px solid var(--color-border)' }}>Veiksmai</th>
                            </tr>
                          </thead>
                          <tbody>
                            {order.ferries.map((ferry) => (
                              <tr key={ferry.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                                <td style={{ padding: '10px 12px', fontSize: 14 }}>{ferry.route}</td>
                                <td style={{ padding: '10px 12px', fontSize: 14 }}>{formatDate(ferry.date)}</td>
                                <td style={{ padding: '10px 12px', fontSize: 14 }}><StatusBadge status={ferry.type} /></td>
                                <td style={{ padding: '10px 12px', fontSize: 14 }}>{formatCurrency(ferry.price, ferry.currency)}</td>
                                <td style={{ padding: '10px 12px', fontSize: 14 }}>{ferry.invoiceNumber ?? '—'}</td>
                                <td style={{ padding: '10px 12px', fontSize: 14, textAlign: 'right' }}>
                                  <Group gap={4} wrap="nowrap" justify="flex-end">
                                    <ActionIcon variant="subtle" size={28} onClick={() => openFerryEditModal(ferry)}><Pencil size={14} /></ActionIcon>
                                    <ActionIcon variant="subtle" color="red" size={28} onClick={() => { if (window.confirm('Pašalinti keltą?')) handleDeleteFerry(ferry.id); }}><Trash size={14} /></ActionIcon>
                                  </Group>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </Box>
                    ) : (
                      <Text c="var(--color-text-muted)">Keltų rezervacijų nėra.</Text>
                    )}
                  </Stack>
                </Card>
                </Stack>
              </Tabs.Panel>

              <Tabs.Panel value="execution" pt={24}>
                <Stack gap={16}>
                  {order?.driverId && order?.status !== 'Atšauktas' && (
                    <Group justify="flex-end">
                      <Button variant="outline" size="sm" leftSection={<Check size={16} />} onClick={() => {
                        const nextIdx = order.executionSteps.findIndex(s => !s.completed);
                        if (nextIdx >= 0) { setMarkStepOpen(nextIdx); }
                      }} styles={{ root: { height: 36 } }}>
                        Pažymėti žingsnį
                      </Button>
                    </Group>
                  )}
                  <Card>
                    <Stack gap={0}>
                      {(order?.executionSteps ?? []).map((step, idx) => {
                        const isCurrent = idx === currentStepIdx && !step.completed;
                        const isFuture = idx > currentStepIdx;
                        return (
                          <Box key={step.step} style={{ position: 'relative', paddingBottom: idx === (order?.executionSteps.length ?? 0) - 1 ? 0 : 16 }}>
                            <Box style={{
                              border: '1px solid var(--color-border)',
                              borderRadius: 8,
                              padding: 16,
                              backgroundColor: isCurrent ? 'var(--color-brandTint50)' : 'transparent',
                              borderColor: isCurrent ? 'var(--color-accent)' : 'var(--color-border)',
                            }}>
                              <Group gap="sm" align="center" mb={step.completed ? 8 : 0}>
                                <Box style={{
                                  width: 28, height: 28, borderRadius: '50%',
                                  backgroundColor: step.completed ? 'var(--color-success)' : isCurrent ? 'var(--color-accent)' : 'var(--color-border)',
                                  color: step.completed || isCurrent ? '#fff' : 'var(--color-text-muted)',
                                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                                  fontWeight: 600, fontSize: 13, flexShrink: 0,
                                }}>
                                  {step.completed ? <Check size={14} /> : idx + 1}
                                </Box>
                                <Text fw={isCurrent ? 600 : 400} fz="15px" c={isFuture ? 'var(--color-text-muted)' : 'var(--color-text-strong)'}>{step.step}</Text>
                                {isCurrent && <Badge variant="light" color="blue" size="sm">Dabar</Badge>}
                              </Group>
                              {step.completed && (
                                <Box ml={36}>
                                  <Group gap="md">
                                    <Text fz="13px" c="var(--color-text-secondary)">{step.timestamp ? formatDateTime(step.timestamp) : '—'}</Text>
                                    {step.location && <Text fz="13px" c="var(--color-text-secondary)">{step.location}</Text>}
                                    {step.source && <Badge variant="light" size="sm" radius="xl">{step.source}</Badge>}
                                  </Group>
                                  {step.comment && <Text fz="13px" c="var(--color-text-muted)" mt={4}>{step.comment}</Text>}
                                </Box>
                              )}
                            </Box>
                            {idx < (order?.executionSteps.length ?? 0) - 1 && (
                              <Box style={{ position: 'absolute', left: 30, top: '100%', width: 2, height: 16, backgroundColor: step.completed ? 'var(--color-success)' : 'var(--color-border)' }} />
                            )}
                          </Box>
                        );
                      })}
                    </Stack>
                  </Card>
                </Stack>
              </Tabs.Panel>

              <Tabs.Panel value="documents" pt={24}>
                <Stack gap={16}>
                  <Group justify="flex-end">
                    <Button variant="outline" size="sm" leftSection={<Upload size={16} />} onClick={() => fileInputRef.current?.click()} styles={{ root: { height: 36 } }}>Įkelti failą</Button>
                    <input ref={fileInputRef} type="file" accept=".pdf,image/*" style={{ display: 'none' }} onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file || !id || !order) return;
                      const isImage = file.type.startsWith('image/');
                      const newDoc: OrderDocument = {
                        id: `od-${Date.now()}`,
                        name: file.name,
                        type: isImage ? 'Nuotrauka' : 'CMR',
                        uploadedAt: new Date().toISOString(),
                        source: 'Vadybininkas',
                        assetUrl: URL.createObjectURL(file),
                      };
                      updateMut.mutateAsync({ id, data: { orderDocuments: [...(order.orderDocuments ?? []), newDoc] }, action: 'Įkeltas dokumentas', comment: file.name }).then(() => {
                        notifications.show({ message: 'Failas įkeltas', color: 'green' });
                      });
                      e.target.value = '';
                    }} />
                  </Group>
                  <Card>
                    <DataTable
                      columns={[
                        { accessorKey: 'name', header: 'Pavadinimas', cell: ({ row }) => (
                          <Group gap="sm">
                            {row.original.type === 'Nuotrauka'
                              ? <img src={orderDocumentUrl(row.original)} alt={row.original.name} style={{ width: 32, height: 32, objectFit: 'cover', borderRadius: 4 }} />
                              : <FileText size={18} color="var(--color-text-muted)" />}
                            <Text fw={500}>{row.original.name}</Text>
                          </Group>
                        )},
                        { accessorKey: 'type', header: 'Tipas', cell: ({ row }) => <Badge variant="light" size="sm" radius="xl">{row.original.type}</Badge> },
                        { accessorKey: 'uploadedAt', header: 'Įkelta', cell: ({ row }) => formatDateTime(row.original.uploadedAt) },
                        { accessorKey: 'source', header: 'Šaltinis', cell: ({ row }) => <Badge variant="light" size="sm" radius="xl">{row.original.source}</Badge> },
                      ] as ColumnDef<OrderDocument, unknown>[]}
                      data={order?.orderDocuments ?? []}
                      isLoading={false}
                      emptyState="Dokumentų nėra. Naudokite Įkelti failą, kad pridėtumėte."
                      rowActions={(row) => (
                        <Group gap={8}>
                          <ActionIcon variant="subtle" size={28} onClick={() => setDocPreview(row)} title="Peržiūrėti"><Eye size={14} /></ActionIcon>
                          <ActionIcon variant="subtle" size={28} aria-label="Pervadinti dokumentą" onClick={() => { setRenamingDoc(row); setDocumentName(row.name); }}><Pencil size={14} /></ActionIcon>
                          <ActionIcon component="a" variant="subtle" size={28} aria-label="Atsisiųsti dokumentą" href={orderDocumentUrl(row)} download={row.name}><Download size={14} /></ActionIcon>
                        </Group>
                      )}
                    />
                  </Card>
                </Stack>
              </Tabs.Panel>

              <Tabs.Panel value="pallets" pt={24}>
                <Card>
                  <Stack gap={24}>
                    <div>
                      <Group justify="space-between" align="center">
                        <SectionTitle>Padėklų keitimas</SectionTitle>
                        {order?.palletExchange === 'Su kabliais' && order.status !== 'Atšauktas' && (
                          <Button variant="outline" size="sm" onClick={() => navigate(`/uzsakymai/${id}?edit=true&tab=pallets`)}>Redaguoti kablių kiekius</Button>
                        )}
                        {order?.palletExchange === 'Su padėklų keitimu' && order?.status !== 'Atšauktas' && (
                          <Button variant="outline" size="sm" leftSection={<Pencil size={16} />} onClick={() => setPalletEditOpen(true)} styles={{ root: { height: 36 } }}>Redaguoti kiekius</Button>
                        )}
                      </Group>
                      <Group gap="md" mb={16}>
                        <StatusBadge status={order?.palletExchange ?? 'Neutralus'} />
                        {order?.palletExchange === 'Su kabliais' && <Text>Pakrauta: {order.hooksLoaded ?? order.hookCount ?? 0} · Atiduota: {order.hooksDelivered ?? 0}</Text>}
                        {order?.palletExchange === 'Su padėklų keitimu' && (
                          <Text fz="15px" c="var(--color-text-secondary)">Tipas: {order?.palletType ?? 'EUR'}</Text>
                        )}
                      </Group>
                      {order?.palletExchange === 'Su padėklų keitimu' ? (
                        <SimpleGrid cols={{ base: 2, md: 3 }} spacing={16}>
                          <Box><Text fz="13px" c="var(--color-text-hint)">Prieš pakrovimą</Text><Text fw={500} fz="20px">{order.palletCounts?.beforeLoading ?? '—'}</Text></Box>
                          <Box><Text fz="13px" c="var(--color-text-hint)">Pakrauta</Text><Text fw={500} fz="20px">{order.palletCounts?.loaded ?? '—'}</Text></Box>
                          <Box><Text fz="13px" c="var(--color-text-hint)">Iškrauta</Text><Text fw={500} fz="20px">{order.palletCounts?.unloaded ?? '—'}</Text></Box>
                          <Box><Text fz="13px" c="var(--color-text-hint)">Grąžinta tuščių</Text><Text fw={500} fz="20px">{order.palletCounts?.returnedEmpty ?? '—'}</Text></Box>
                          <Box>
                            <Text fz="13px" c="var(--color-text-hint)">Skirtumas</Text>
                            <Text fw={500} fz="20px" c={palletDiff !== 0 ? 'var(--color-error)' : 'var(--color-success)'}>
                              {palletDiff > 0 ? '+' : ''}{palletDiff}
                            </Text>
                          </Box>
                        </SimpleGrid>
                      ) : (
                        <Text c="var(--color-text-muted)">Šis užsakymas be padėklų keitimo.</Text>
                      )}
                    </div>
                  </Stack>
                </Card>
              </Tabs.Panel>

              <Tabs.Panel value="log" pt={24}>
                <Stack gap={16}>
                  <Group gap="sm">
                    <Select
                      placeholder="Šaltinis"
                      value={logSourceFilter || null}
                      onChange={(v) => setLogSourceFilter(v ?? '')}
                      clearable
                      data={[
                        { value: 'Vairuotojas', label: 'Vairuotojas' },
                        { value: 'Vadybininkas', label: 'Vadybininkas' },
                        { value: 'Sistema', label: 'Sistema' },
                      ]}
                      size="sm"
                      w={160}
                    />
                  </Group>
                  <Card>
                    <Stack gap={0}>
                      {filteredLog.length === 0 ? (
                        <Text c="var(--color-text-muted)" ta="center" py={24}>Žurnalo įrašų nėra</Text>
                      ) : (
                        filteredLog.slice().reverse().map((h, i) => (
                          <ListRow key={h.id} isLast={i === filteredLog.length - 1}
                            rightSection={<Text fz="13px" c="var(--color-text-muted)">{formatDateTime(h.timestamp)}</Text>}>
                            <Stack gap={2}>
                              <Group gap="sm"><Text fw={500} fz="15px" c="var(--color-text-strong)">{h.action}</Text>{h.comment && <Text fz="13px" c="var(--color-text-secondary)">{h.comment}</Text>}</Group>
                              <Text fz="13px" c="var(--color-text-muted)">{h.user}</Text>
                            </Stack>
                          </ListRow>
                        ))
                      )}
                    </Stack>
                  </Card>
                </Stack>
              </Tabs.Panel>
            </Tabs>
          </Stack>
        </Box>

        <Box className="sl-aside-under-tabs" style={{ flex: 1, minWidth: 300, maxWidth: 420, flexBasis: 320 }}>
          <Stack gap={24}>
            <Card title="Suvestinė">
              <Stack gap={16}>
                <DetailGrid items={[
                  { label: 'Maršrutas', value: (!loadPt && !unloadPt) ? '—' : `${loadPt ? `${loadPt.city}, ${loadPt.country}` : '—'} → ${unloadPt ? `${unloadPt.city}, ${unloadPt.country}` : '—'}`, fullWidth: true },
                  { label: 'Pakrovimas', value: formatDate(loadPt?.date ?? null) },
                  { label: 'Iškrovimas', value: formatDate(unloadPt?.date ?? null) },
                  { label: 'Vilkikas', value: allTrucks },
                  { label: 'Puspriekabė', value: order?.trailerId ? <Text component={Link} to={`/puspriekabes/${order.trailerId}`} c="var(--color-accent)">{trailers?.find(t => t.id === order.trailerId)?.plate}</Text> : '—' },
                  { label: 'Vairuotojas', value: allDrivers !== '—' ? allDrivers : '—' },
                  { label: 'Kaina', value: order?.price ? formatCurrency(order.price, order?.currency ?? 'EUR') : '—' },
                  { label: 'Vadybininkas', value: order?.managerName || '—' },
                  { label: 'Vykdymo žingsnis', value: lastCompletedStep ? <StatusBadge status={lastCompletedStep.step} /> : '—' },
                ]} columns={{ base: 1, md: 1, lg: 1 }} />
              </Stack>
            </Card>
            <Card title="Metaduomenys">
              <Stack gap={16}>
                <DetailGrid items={[
                  { label: 'Sukurta', value: formatDateTime(order?.createdAt ?? null) },
                  { label: 'Atnaujinta', value: formatDateTime(order?.updatedAt ?? null) },
                  { label: 'Duomenų šaltinis', value: 'SALŪNĖ sistema' },
                ]} columns={{ base: 1, md: 1, lg: 1 }} />
              </Stack>
            </Card>
          </Stack>
        </Box>
      </Group>

      {/* Mark Step Modal */}
      <Modal opened={markStepOpen !== null} onClose={() => { setMarkStepOpen(null); setStepComment(''); }} title="Pažymėti žingsnį" size="sm">
        <Stack gap="md">
          {markStepOpen !== null && order?.executionSteps[markStepOpen] && (
            <Text fz="15px">Žingsnis: <strong>{order.executionSteps[markStepOpen].step}</strong></Text>
          )}
          <Textarea label="Komentaras *" required value={stepComment} onChange={(e) => setStepComment(e.currentTarget.value)} placeholder="Paaiškinkite žingsnio pažymėjimo priežastį" />
          <Text fz="13px" c="var(--color-text-muted)">Šaltinis: Vadybininkas</Text>
          <Group justify="flex-end">
            <Button variant="subtle" onClick={() => { setMarkStepOpen(null); setStepComment(''); }}>Atšaukti</Button>
            <Button onClick={handleMarkStep} disabled={!stepComment.trim()}>Patvirtinti</Button>
          </Group>
        </Stack>
      </Modal>

      {/* Vilkiko keitimas Modal */}
      <Modal opened={legModalOpen} onClose={() => { setLegModalOpen(false); setLegForm({}); }} title="Vilkiko keitimas maršrute" size="md">
        <Stack gap="md">
          <Text fz="13px" c="var(--color-text-muted)">Puspriekabė perduodama kitam vilkikui. Nurodykite, kur ir kada perduodama, kuris vilkikas ir vairuotojas perima.</Text>
          <SimpleGrid cols={{ base: 1, md: 3 }} spacing={16}>
            <SelectField label="Vilkikas" required value={legForm.truckId ?? null} onChange={(v) => setLegForm({ ...legForm, truckId: v ?? undefined })} data={trucks?.filter(t => t.active).map(t => ({ value: t.id, label: t.plate })) ?? []} searchable clearable />
            <SelectField label="Puspriekabė" value={legForm.trailerId ?? null} onChange={(v) => setLegForm({ ...legForm, trailerId: v ?? undefined })} data={trailers?.filter(t => t.active).map(t => ({ value: t.id, label: t.plate })) ?? []} searchable clearable />
            <SelectField label="Vairuotojas" value={legForm.driverId ?? null} onChange={(v) => setLegForm({ ...legForm, driverId: v ?? undefined })} data={employees?.filter(e => e.active && e.position === 'Vairuotojas').map(e => ({ value: e.id, label: `${e.firstName} ${e.lastName}` })) ?? []} searchable clearable />
          </SimpleGrid>
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing={16}>
            <TextField label="Nuo vieta" required value={legForm.fromLocation ?? ''} onChange={(v) => setLegForm({ ...legForm, fromLocation: v })} />
            <DateTimeField label="Nuo laikas" value={legForm.fromTime ?? null} onChange={(v) => setLegForm({ ...legForm, fromTime: v ?? undefined })} />
            <TextField label="Iki vieta" required value={legForm.toLocation ?? ''} onChange={(v) => setLegForm({ ...legForm, toLocation: v })} />
            <DateTimeField label="Iki laikas" value={legForm.toTime ?? null} onChange={(v) => setLegForm({ ...legForm, toTime: v ?? undefined })} />
          </SimpleGrid>
          <Group justify="flex-end" mt="md">
            <Button variant="subtle" onClick={() => { setLegModalOpen(false); setLegForm({}); }}>Atšaukti</Button>
            <Button leftSection={<Plus size={16} />} onClick={handleAddLeg}>Pridėti</Button>
          </Group>
        </Stack>
      </Modal>

      {/* Pallet Edit Modal */}
      <Modal opened={palletEditOpen} onClose={() => setPalletEditOpen(false)} title="Redaguoti padėklų kiekius" size="md">
        <Stack gap="md">
          {order && (
            <SimpleGrid cols={{ base: 2, md: 2 }} spacing={16}>
              <NumberInput label="Prieš pakrovimą" value={palletEditForm.beforeLoading ?? order.palletCounts?.beforeLoading ?? undefined} onChange={(v) => setPalletEditForm({ ...palletEditForm, beforeLoading: typeof v === 'number' ? v : null })} min={0} />
              <NumberInput label="Pakrauta" value={palletEditForm.loaded ?? order.palletCounts?.loaded ?? undefined} onChange={(v) => setPalletEditForm({ ...palletEditForm, loaded: typeof v === 'number' ? v : null })} min={0} />
              <NumberInput label="Iškrauta" value={palletEditForm.unloaded ?? order.palletCounts?.unloaded ?? undefined} onChange={(v) => setPalletEditForm({ ...palletEditForm, unloaded: typeof v === 'number' ? v : null })} min={0} />
              <NumberInput label="Grąžinta tuščių" value={palletEditForm.returnedEmpty ?? order.palletCounts?.returnedEmpty ?? undefined} onChange={(v) => setPalletEditForm({ ...palletEditForm, returnedEmpty: typeof v === 'number' ? v : null })} min={0} />
              {order.palletExchange === 'Su kabliais' && (
                <NumberInput label="Gauta kablių" value={palletEditForm.hooksReceived ?? order.hookCount ?? undefined} onChange={(v) => setPalletEditForm({ ...palletEditForm, hooksReceived: typeof v === 'number' ? v : null })} min={0} />
              )}
            </SimpleGrid>
          )}
          <Group justify="flex-end" mt="md">
            <Button variant="subtle" onClick={() => { setPalletEditOpen(false); setPalletEditForm({}); }}>Atšaukti</Button>
            <Button onClick={() => {
              if (!id || !order) return;
              const newCounts = { ...order.palletCounts, ...palletEditForm };
              const returnQty = newCounts.returnedEmpty ?? 0;
              const movements = dataStore.palletMovements.filter(m => m.orderId === id);
              const returnMovement = movements.find(m => m.from === order.clientName && m.to && m.to.startsWith('DEMO'));
              if (returnMovement) {
                returnMovement.quantity = returnQty;
              }
              // Hook movement for "Su kabliais" orders
              const hooksReceived = palletEditForm.hooksReceived;
              const hookChanged = order.palletExchange === 'Su kabliais' && hooksReceived != null && hooksReceived !== order.hookCount;
              if (hookChanged) {
                const truckPlateHook = order.truckId ? dataStore.trucks.find(t => t.id === order.truckId)?.plate ?? '' : '';
                if (truckPlateHook) {
                  dataStore.hookMovements = [...dataStore.hookMovements, {
                    id: dataStore.nextId('hm'),
                    date: new Date().toISOString().slice(0, 10),
                    orderId: order.id,
                    orderNumber: order.internalNumber,
                    from: order.clientName,
                    to: truckPlateHook,
                    quantity: hooksReceived,
                    source: 'Vadybininkas',
                  }];
                }
                order.hookCount = hooksReceived;
              }
              // Recalculate balances for the truck location
              const truckPlate = order.truckId ? dataStore.trucks.find(t => t.id === order.truckId)?.plate ?? '' : '';
              const palletType = order.palletType ?? 'EUR';
              if (truckPlate) {
                const truckBalance = dataStore.palletBalances.find(b => b.location === truckPlate && b.type === palletType);
                if (truckBalance) {
                  // Truck balance = sum of movements to truck - sum of movements from truck
                  const toTruck = dataStore.palletMovements.filter(m => m.to === truckPlate && m.type === palletType).reduce((s, m) => s + m.quantity, 0);
                  const fromTruck = dataStore.palletMovements.filter(m => m.from === truckPlate && m.type === palletType).reduce((s, m) => s + m.quantity, 0);
                  truckBalance.quantity = toTruck - fromTruck;
                }
              }
              // Recalculate client location balance
              const clientBalance = dataStore.palletBalances.find(b => b.location === order.clientName && b.type === palletType);
              if (clientBalance) {
                const toClient = dataStore.palletMovements.filter(m => m.to === order.clientName && m.type === palletType).reduce((s, m) => s + m.quantity, 0);
                const fromClient = dataStore.palletMovements.filter(m => m.from === order.clientName && m.type === palletType).reduce((s, m) => s + m.quantity, 0);
                clientBalance.quantity = toClient - fromClient;
              }
              dataStore.notify();
              const hookLogEntry = hookChanged
                ? [{ id: `h-${Date.now()}`, timestamp: new Date().toISOString(), user: 'Vadybininkas', action: `Gauta kablių: ${hooksReceived}`, comment: '' }]
                : [];
              updateMut.mutateAsync({ id, data: { palletCounts: newCounts, hookCount: order.hookCount, history: [...(order.history ?? []), ...hookLogEntry] }, action: 'Atnaujinti padėklų kiekiai' }).then(() => {
                setPalletEditOpen(false);
                setPalletEditForm({});
                notifications.show({ message: 'Padėklų kiekiai atnaujinti', color: 'green' });
              });
            }}>Išsaugoti</Button>
          </Group>
        </Stack>
      </Modal>

      {/* Document Preview Modal */}
      <Modal opened={renamingDoc !== null} onClose={() => setRenamingDoc(null)} title="Pervadinti dokumentą">
        <Stack>
          <TextInput label="Naujas pavadinimas" value={documentName} onChange={event => setDocumentName(event.currentTarget.value)} />
          <Button disabled={!documentName.trim()} loading={updateMut.isPending} onClick={() => {
            if (!id || !order || !renamingDoc) return;
            const entered = documentName.trim().replace(/[\\/]/g, '-');
            const extension = renamingDoc.name.match(/\.[a-z0-9]+$/i)?.[0] ?? '';
            const name = extension && !entered.toLowerCase().endsWith(extension.toLowerCase()) ? entered + extension : entered;
            updateMut.mutate({ id, data: { orderDocuments: order.orderDocuments.map(doc => doc.id === renamingDoc.id ? { ...doc, name, assetUrl: orderDocumentUrl(doc) } : doc) }, action: 'Pervadintas dokumentas' }, { onSuccess: () => setRenamingDoc(null) });
          }}>Išsaugoti pavadinimą</Button>
        </Stack>
      </Modal>

      <Modal opened={docPreview !== null} onClose={() => setDocPreview(null)} title={docPreview?.name ?? 'Dokumentas'} size="lg">
        {docPreview && (
          <Stack gap="md" align="center">
            {docPreview.type === 'Nuotrauka' ? (
              <img src={orderDocumentUrl(docPreview)} alt={docPreview.name} style={{ maxWidth: '100%', borderRadius: 8 }} />
            ) : (
              <iframe src={orderDocumentUrl(docPreview)} title={docPreview.name} style={{ width: '100%', height: 500, border: '1px solid var(--color-border)', borderRadius: 8 }} />
            )}
            <Text fz="13px" c="var(--color-text-muted)">{docPreview.type} · {formatDateTime(docPreview.uploadedAt)} · {docPreview.source}</Text>
          </Stack>
        )}
      </Modal>

      {/* Ferry Modal */}
      <Modal opened={ferryModalOpen} onClose={() => { setFerryModalOpen(false); setFerryEditMode(false); setEditingFerryId(null); }} title={ferryEditMode ? 'Redaguoti keltą' : 'Pridėti keltą'} size="md" padding={24}>
        <Stack gap="md">
          <TextInput label="Maršrutas" required value={ferryForm.route} onChange={(e) => setFerryForm({ ...ferryForm, route: e.currentTarget.value })} placeholder="pvz. Klaipėda → Mukran" />
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing={16}>
            <TextInput label="Data" required value={ferryForm.date} onChange={(e) => setFerryForm({ ...ferryForm, date: e.currentTarget.value })} placeholder="YYYY-MM-DD" />
            <Select label="Tipas" value={ferryForm.type} onChange={(v) => {
              const t = (v ?? 'Komplektas') as FerryType;
              const priceFromList = ferryPrices?.find(p => p.type === t)?.price ?? (t === 'Komplektas' ? 800 : 700);
              setFerryForm({ ...ferryForm, type: t, price: ferryEditMode ? ferryForm.price : priceFromList });
            }} data={['Komplektas', 'Tik puspriekabė']} />
          </SimpleGrid>
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing={16}>
            <NumberInput label="Kaina (€)" value={ferryForm.price} onChange={(v) => setFerryForm({ ...ferryForm, price: Number(v) ?? 0 })} min={0} step={10} />
            <TextInput label="Sąskaitos Nr." value={ferryForm.invoiceNumber} onChange={(e) => setFerryForm({ ...ferryForm, invoiceNumber: e.currentTarget.value })} />
          </SimpleGrid>
          <Group justify="flex-end" mt="md">
            <Button variant="subtle" onClick={() => { setFerryModalOpen(false); setFerryEditMode(false); setEditingFerryId(null); }}>Atšaukti</Button>
            <Button onClick={handleSaveFerry}>Išsaugoti</Button>
          </Group>
        </Stack>
      </Modal>
    </div>
  );
}
