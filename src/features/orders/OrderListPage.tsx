import { RowActions, RowAction } from '@/components/data-table/RowActions';
import { useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Group, TextInput, Select, Button, Text, Menu, ActionIcon, Stack, SegmentedControl, Badge , Box } from '@mantine/core';
import { Plus, DotsThree, Eye, Pencil, Truck, Receipt, XCircle } from '@phosphor-icons/react';
import { useGetOrders, useCancelOrder } from './api/hooks';
import { useCurrentUser } from '@/features/auth/api/hooks';
import { useGetClients, useGetTrucks, useGetTrailers, useGetEmployees } from '@/lib/hooks';
import { DataTable } from '@/components/data-table';
import { PageHeader, Card } from '@/components/ui';
import { StatusBadge } from '@/components/common/StatusBadge';
import { downloadOrdersWorkbook } from './order-export';
import { formatDate, formatCurrency } from '@/utils/format';
import { notifications } from '@mantine/notifications';
import type { ColumnDef } from '@tanstack/react-table';
import type { Order } from '@/lib/types';

export default function OrderListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: orders, isLoading } = useGetOrders();
  const { data: clients } = useGetClients();
  const { data: trucks } = useGetTrucks();
  const { data: trailers } = useGetTrailers();
  const { data: employees } = useGetEmployees();
  const { data: currentUser } = useCurrentUser();
  const cancelMut = useCancelOrder();

  const search = searchParams.get('q') ?? '';
  const clientFilter = searchParams.get('client') ?? '';
  const statusFilter = searchParams.get('status') ?? '';
  const truckFilter = searchParams.get('truck') ?? '';
  const driverFilter = searchParams.get('driver') ?? '';
  const dateFrom = searchParams.get('from') ?? '';
  const dateTo = searchParams.get('to') ?? '';
  const invalidRange = Boolean(dateFrom && dateTo && dateFrom > dateTo);
  const palletFilter = searchParams.get('pallet') ?? '';
  const quickFilter = searchParams.get('quick') ?? 'all';

  const updateParam = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set(key, val); else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  const setSearch = (val: string) => updateParam('q', val);
  const setClientFilter = (val: string | null) => updateParam('client', val ?? '');
  const setStatusFilter = (val: string | null) => updateParam('status', val ?? '');
  const setTruckFilter = (val: string | null) => updateParam('truck', val ?? '');
  const setPalletFilter = (val: string | null) => updateParam('pallet', val ?? '');
  const setQuickFilter = (val: string) => updateParam('quick', val === 'all' ? '' : val);

  const clearFilters = () => setSearchParams({}, { replace: true });

  const filtered = useMemo(() => {
    if (!orders) return [];
    return orders.filter((o) => {
      const matchesSearch = !search ||
        o.internalNumber.toLowerCase().includes(search.toLowerCase()) ||
        o.clientOrderNumber.toLowerCase().includes(search.toLowerCase()) ||
        o.clientName.toLowerCase().includes(search.toLowerCase());
      const matchesClient = !clientFilter || o.clientId === clientFilter;
      const matchesStatus = !statusFilter || o.status === statusFilter;
      const matchesTruck = !truckFilter || o.truckId === truckFilter;
      const matchesPallet = !palletFilter || o.palletExchange === palletFilter;
      const currentUserId = currentUser?.id;
      const matchesQuick =
        quickFilter === 'all' ||
        (quickFilter === 'mine' && currentUserId != null && o.managerId === currentUserId) ||
        (quickFilter === 'unassigned' && o.truckId === null) ||
        (quickFilter === 'invoicewait' && o.status === 'Įvykdytas' && !o.invoiceId);
      const matchesDriver = !driverFilter || o.driverId === driverFilter;
      const dates = o.routePoints.map(point => point.date.slice(0, 10)).filter(Boolean).sort();
      const start = dates[0] ?? o.receivedDate?.slice(0, 10);
      const end = dates[dates.length - 1] ?? start;
      const matchesPeriod = (!dateFrom && !dateTo) || Boolean(start && end && (!dateFrom || end >= dateFrom) && (!dateTo || start <= dateTo));
      return !invalidRange && matchesDriver && matchesPeriod && matchesSearch && matchesClient && matchesStatus && matchesTruck && matchesPallet && matchesQuick;
    });
  }, [orders, search, clientFilter, statusFilter, truckFilter, palletFilter, quickFilter, currentUser, driverFilter, dateFrom, dateTo, invalidRange]);

  const hasActiveFilters = Boolean(driverFilter || dateFrom || dateTo) || search !== '' || clientFilter !== '' || statusFilter !== '' || truckFilter !== '' || palletFilter !== '' || quickFilter !== 'all';

  const columns: ColumnDef<Order, unknown>[] = [
    { accessorKey: 'internalNumber', header: 'Vid. nr.', cell: ({ row }) => <Text fw={500}>{row.original.internalNumber}</Text> },
    { accessorKey: 'clientName', header: 'Klientas' },
    {
      accessorKey: 'route',
      header: 'Maršrutas',
      cell: ({ row }) => {
        const pts = row.original.routePoints;
        const start = pts.find(p => p.type === 'Pakrovimas');
        const end = pts.find(p => p.type === 'Iškrovimas');
        if (!start && !end) return <Text c="var(--color-text-muted)">—</Text>;
        return <Text title={`${start ? `${start.city}, ${start.country}` : '—'} → ${end ? `${end.city}, ${end.country}` : '—'}`}>{start ? start.city : '—'} → {end ? end.city : '—'}</Text>;
      },
    },
    {
      accessorKey: 'dates',
      header: 'Datos',
      cell: ({ row }) => {
        const pts = row.original.routePoints;
        const start = pts.find(p => p.type === 'Pakrovimas');
        const end = pts.find(p => p.type === 'Iškrovimas');
        return (
          <Box style={{ lineHeight: 1.3 }}>
            <Text style={{ whiteSpace: 'nowrap' }}>{start ? formatDate(start.date) : '—'}</Text>
            <Text c="var(--color-text-muted)" style={{ whiteSpace: 'nowrap' }}>{end ? formatDate(end.date) : '—'}</Text>
          </Box>
        );
      },
    },
    {
      accessorKey: 'truckId',
      header: 'Vilkikas',
      cell: ({ row }) => {
        if (row.original.truckId === null) return <Badge variant="light" radius="xl" size="sm" color="orange">Nepriskirtas</Badge>;
        const truck = trucks?.find(t => t.id === row.original.truckId);
        return truck ? <Text>{truck.plate}</Text> : <Text c="var(--color-text-muted)">—</Text>;
      },
    },
    {
      accessorKey: 'trailerId',
      header: 'Puspriekabė',
      cell: ({ row }) => {
        if (row.original.trailerId === null) return <Badge variant="light" radius="xl" size="sm" color="orange">Nepriskirtas</Badge>;
        const trailer = trailers?.find(t => t.id === row.original.trailerId);
        return trailer ? <Text>{trailer.plate}</Text> : <Text c="var(--color-text-muted)">—</Text>;
      },
    },
    {
      accessorKey: 'driverId',
      header: 'Vairuotojas',
      cell: ({ row }) => {
        const emp = employees?.find(e => e.id === row.original.driverId);
        return emp ? <Text>{emp.firstName} {emp.lastName[0]}.</Text> : <Text c="var(--color-text-muted)">—</Text>;
      },
    },
    { accessorKey: 'price', header: 'Kaina', cell: ({ row }) => row.original.price ? formatCurrency(row.original.price, row.original.currency) : '—' },
    {
      accessorKey: 'status',
      header: 'Būsena',
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      accessorKey: 'executionStep',
      header: 'Vykdymo žingsnis',
      minSize: 160,
      cell: ({ row }) => {
        const steps = row.original.executionSteps;
        if (!steps || steps.length === 0) return <Text c="var(--color-text-muted)">—</Text>;
        const lastCompleted = [...steps].reverse().find(s => s.completed);
        if (!lastCompleted) return <Text c="var(--color-text-muted)">—</Text>;
        return <StatusBadge status={lastCompleted.step} />;
      },
    },
    {
      accessorKey: 'palletExchange',
      header: 'Padėklų keitimas',
      cell: ({ row }) => <StatusBadge status={row.original.palletExchange ?? 'Neutralus'} />,
    },
    {
      accessorKey: 'invoiceId',
      header: 'Sąskaita',
      cell: ({ row }) => {
        if (row.original.status === 'Įvykdytas' && !row.original.invoiceId) return <Text fz="13px" c="var(--color-warning)">Laukia sąskaitos</Text>;
        if (row.original.invoiceId) return <Text fz="13px" c="var(--color-success)">Parengta</Text>;
        return <Text c="var(--color-text-muted)">—</Text>;
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title="Užsakymai"
        code="E04"
        actions={[
          { label: 'Nuskaityti su DI', icon: <Plus size={16} />, variant: 'secondary', onClick: () => navigate('/di-nuskaitymas') },
          { label: 'Naujas užsakymas', icon: <Plus size={16} />, variant: 'primary', onClick: () => navigate('/uzsakymai/naujas') },
        ]}
      />
      <Card>
        <Stack gap={16}>
          <Group align="flex-end">
            <TextInput type="date" label="Laikotarpis nuo" value={dateFrom} onInput={event => updateParam('from', event.currentTarget.value)} />
            <TextInput type="date" label="Laikotarpis iki" value={dateTo} error={invalidRange ? 'Pabaiga negali būti prieš pradžią' : undefined} onInput={event => updateParam('to', event.currentTarget.value)} />
            <Button variant="outline" disabled={!filtered.length || invalidRange} onClick={() => {
              void downloadOrdersWorkbook(filtered, employees ?? []).catch(() => notifications.show({ message: 'Nepavyko paruošti Excel ataskaitos', color: 'red' }));
            }}>Eksportuoti į Excel</Button>
          </Group>
          <DataTable
            hiddenColumns={['trailerId', 'invoiceId', 'driverId', 'palletExchange']}
            columns={columns}
            data={filtered}
            isLoading={isLoading}
            emptyState={hasActiveFilters ? undefined : 'Užsakymų nėra. Spauskite „Naujas užsakymas“ norėdami sukurti.'}
            onRowClick={(row) => navigate(`/uzsakymai/${row.id}`)}
            search={{ value: search, onChange: setSearch, placeholder: 'Paieška pagal numerį, kliento numerį ar pavadinimą...' }}
            filters={[
              { key: 'client', label: 'Klientas', value: clientFilter, onChange: setClientFilter, options: clients?.map(c => ({ value: c.id, label: c.name })) ?? [] },
              { key: 'status', label: 'Būsena', value: statusFilter, onChange: setStatusFilter, options: ['Juodraštis', 'Naujas', 'Suplanuotas', 'Vykdomas', 'Įvykdytas', 'Atšauktas'].map(s => ({ value: s, label: s })) },
              { key: 'driver', label: 'Vairuotojas', value: driverFilter, onChange: value => updateParam('driver', value ?? ''), options: employees?.filter(e => e.position.toLowerCase().includes('vairuotoj') || orders?.some(o => o.driverId === e.id)).map(e => ({ value: e.id, label: `${e.firstName} ${e.lastName}` })) ?? [] },
              { key: 'truck', label: 'Vilkikas', value: truckFilter, onChange: setTruckFilter, options: trucks?.filter(t => t.active).map(t => ({ value: t.id, label: t.plate })) ?? [], visible: false },
              { key: 'pallet', label: 'Padėklų keitimas', value: palletFilter, onChange: setPalletFilter, options: ['Su padėklų keitimu', 'Neutralus', 'Su kabliais'].map(s => ({ value: s, label: s })), visible: false },
            ]}
            onClearFilters={clearFilters}
            toolbarExtra={
              <SegmentedControl
                value={quickFilter}
                onChange={setQuickFilter}
                data={[
                  { label: 'Visi', value: 'all' },
                  { label: 'Mano užsakymai', value: 'mine' },
                  { label: 'Nepriskirtas transportas', value: 'unassigned' },
                  { label: 'Laukia sąskaitos', value: 'invoicewait' },
                ]}
              />
            }
            rowActions={(row) => (
              <RowActions>
                  <RowAction leftSection={<Eye size={14} />} onClick={() => navigate(`/uzsakymai/${row.id}`)}>Atidaryti</RowAction>
                  {(row.status === 'Juodraštis' || row.status === 'Naujas') && (
                    <RowAction leftSection={<Pencil size={14} />} onClick={() => navigate(`/uzsakymai/${row.id}?edit=true`)}>Redaguoti</RowAction>
                  )}
                  {!row.truckId && row.status !== 'Atšauktas' && (
                    <RowAction leftSection={<Truck size={14} />} onClick={() => navigate(`/uzsakymai/${row.id}?edit=true`)}>Priskirti transportą</RowAction>
                  )}
                  {row.status === 'Įvykdytas' && !row.invoiceId && (
                    <RowAction leftSection={<Receipt size={14} />} onClick={() => navigate(`/saskaitos/nauja?orderId=${row.id}`)}>Parengti sąskaitą</RowAction>
                  )}
                  {row.status !== 'Atšauktas' && row.status !== 'Įvykdytas' && (
                    <RowAction leftSection={<XCircle size={14} />} color="red" onClick={() => { cancelMut.mutateAsync(row.id); notifications.show({ message: 'Užsakymas atšauktas', color: 'green' }); }}>Atšaukti</RowAction>
                  )}
                </RowActions>
            )}
          />
          {hasActiveFilters && filtered.length === 0 && !isLoading && (
            <Group justify="center">
              <Button variant="subtle" onClick={clearFilters}>Išvalyti filtrus</Button>
            </Group>
          )}
        </Stack>
      </Card>
    </div>
  );
}
