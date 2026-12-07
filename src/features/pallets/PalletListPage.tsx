import { useMemo, useState, useSyncExternalStore } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Group, Stack, Text, Select, Box, SimpleGrid, Badge, ActionIcon, Tabs,
} from '@mantine/core';
import {
  Package, ArrowRight, ArrowLeft, TrendUp, TrendDown, Scales, Eye, ArrowsLeftRight,
  MapPin, Truck, Building,
} from '@phosphor-icons/react';
import { useGetOrders } from '@/features/orders/api/hooks';
import { dataStore } from '@/lib/data-store';
import { PageHeader, Card, KpiCard, DetailGrid } from '@/components/ui';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/data-table';
import { ColumnDef } from '@tanstack/react-table';
import { formatDate } from '@/utils/format';
import type { PalletMovement, PalletBalance, HookMovement } from '@/lib/types';

export default function PalletListPage() {
  const navigate = useNavigate();
  const { data: orders } = useGetOrders();
  const [activeTab, setActiveTab] = useState<string>('kabliai');

  useSyncExternalStore(
    (cb) => dataStore.subscribe(cb),
    () => dataStore.palletMovements.length + dataStore.hookMovements.length,
  );

  const [searchParams, setSearchParams] = useSearchParams();
  const periodFilter = searchParams.get('period') ?? '';
  const locationFilter = searchParams.get('location') ?? '';
  const typeFilter = searchParams.get('type') ?? '';
  const orderFilter = searchParams.get('order') ?? '';

  const updateParam = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set(key, val); else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  const setPeriodFilter = (val: string | null) => updateParam('period', val ?? '');
  const setLocationFilter = (val: string | null) => updateParam('location', val ?? '');
  const setTypeFilter = (val: string | null) => updateParam('type', val ?? '');
  const setOrderFilter = (val: string | null) => updateParam('order', val ?? '');

  const clearFilters = () => setSearchParams({}, { replace: true });

  const movements = dataStore.palletMovements;
  const balances = dataStore.palletBalances;
  const hookMovements = dataStore.hookMovements;

  const typeOptions = useMemo(() => {
    const types = new Set<string>();
    dataStore.palletTypes.forEach(t => types.add(t));
    movements.forEach(m => types.add(m.type));
    balances.forEach(b => types.add(b.type));
    return Array.from(types).sort();
  }, [movements, balances]);

  const locations = useMemo(() => {
    const locs = new Set<string>();
    movements.forEach(m => { locs.add(m.from); locs.add(m.to); });
    balances.forEach(b => locs.add(b.location));
    return Array.from(locs).sort();
  }, [movements, balances]);

  const hookLocations = useMemo(() => {
    const locs = new Set<string>();
    hookMovements.forEach(m => { locs.add(m.from); locs.add(m.to); });
    return Array.from(locs).sort();
  }, [hookMovements]);

  const hookOrderNumbers = useMemo(() => {
    const nums = new Set<string>();
    hookMovements.forEach(m => nums.add(m.orderNumber));
    return Array.from(nums).sort();
  }, [hookMovements]);

  const filteredMovements = useMemo(() => {
    return movements.filter(m => {
      const matchesLocation = !locationFilter || m.from === locationFilter || m.to === locationFilter;
      const matchesType = !typeFilter || m.type === typeFilter;
      const matchesPeriod = !periodFilter || true;
      return matchesLocation && matchesType && matchesPeriod;
    }).sort((a, b) => b.date.localeCompare(a.date));
  }, [movements, locationFilter, typeFilter, periodFilter]);

  const filteredBalances = useMemo(() => {
    return balances.filter(b => {
      const matchesLocation = !locationFilter || b.location === locationFilter;
      const matchesType = !typeFilter || b.type === typeFilter;
      return matchesLocation && matchesType;
    });
  }, [balances, locationFilter, typeFilter]);

  const filteredHookMovements = useMemo(() => {
    return hookMovements.filter(m => {
      const matchesLocation = !locationFilter || m.from === locationFilter || m.to === locationFilter;
      const matchesOrder = !orderFilter || m.orderNumber === orderFilter;
      const matchesPeriod = !periodFilter || true;
      return matchesLocation && matchesOrder && matchesPeriod;
    }).sort((a, b) => b.date.localeCompare(a.date));
  }, [hookMovements, locationFilter, orderFilter, periodFilter]);

  const hookBalances = useMemo(() => {
    const map = new Map<string, number>();
    hookMovements.forEach(m => {
      const delta = m.to === m.from ? 0 : m.quantity;
      map.set(m.to, (map.get(m.to) ?? 0) + delta);
      map.set(m.from, (map.get(m.from) ?? 0) - delta);
    });
    return Array.from(map.entries())
      .map(([location, quantity]) => ({ location, quantity }))
      .filter(b => b.quantity !== 0)
      .sort((a, b) => a.location.localeCompare(b.location));
  }, [hookMovements]);

  const totalEUR = filteredBalances.filter(b => b.type === 'EUR').reduce((sum, b) => sum + b.quantity, 0);
  const totalKiti = filteredBalances.filter(b => b.type === 'Kiti').reduce((sum, b) => sum + b.quantity, 0);
  const totalKabliai = filteredBalances.filter(b => b.type === 'Kabliai').reduce((sum, b) => sum + b.quantity, 0);
  const totalMovements = filteredMovements.length;
  const totalSkirtumas = orders?.filter(o => o.palletCounts).reduce((sum, o) => {
    const p = o.palletCounts!;
    const diff = (p.returnedEmpty ?? 0) - (p.unloaded ?? 0);
    return sum + diff;
  }, 0) ?? 0;

  // Hook KPIs
  const hookTotal = hookBalances.reduce((sum, b) => sum + Math.max(0, b.quantity), 0);
  const hookSandelyje = hookBalances.filter(b => b.location === 'Sandėlis').reduce((sum, b) => sum + b.quantity, 0);
  const hookTransporte = hookBalances.filter(b => /^DEMO-/.test(b.location)).reduce((sum, b) => sum + b.quantity, 0);
  const hookPasKlientus = hookBalances.filter(b => b.quantity > 0 && b.location !== 'Sandėlis' && !/^DEMO-/.test(b.location)).reduce((sum, b) => sum + b.quantity, 0);
  const hookNeisspresti = Math.abs(hookBalances.reduce((sum, b) => sum + b.quantity, 0));

  const movementColumns: ColumnDef<PalletMovement, unknown>[] = [
    { accessorKey: 'date', header: 'Data', cell: ({ row }) => formatDate(row.original.date) },
    { accessorKey: 'orderNumber', header: 'Užsakymas', cell: ({ row }) => (
      <Text
        c="var(--color-accent)"
        style={{ cursor: 'pointer', textDecoration: 'none' }}
        onClick={() => {
          const ord = dataStore.orders.find(o => o.internalNumber === row.original.orderNumber);
          if (ord) navigate(`/uzsakymai/${ord.id}`);
        }}
      >
        {row.original.orderNumber}
      </Text>
    )},
    { accessorKey: 'from', header: 'Iš kur' },
    { accessorKey: 'to', header: 'Į kur' },
    { accessorKey: 'quantity', header: 'Kiekis', cell: ({ row }) => (
      <Text fw={500}>{row.original.quantity > 0 ? '+' : ''}{row.original.quantity}</Text>
    )},
    { accessorKey: 'type', header: 'Tipas', cell: ({ row }) => <StatusBadge status={row.original.type} /> },
    { accessorKey: 'source', header: 'Šaltinis', cell: ({ row }) => <Badge variant="light" size="sm" radius="xl">{row.original.source}</Badge> },
  ];

  const hookMovementColumns: ColumnDef<HookMovement, unknown>[] = [
    { accessorKey: 'date', header: 'Data', cell: ({ row }) => formatDate(row.original.date) },
    { accessorKey: 'orderNumber', header: 'Užsakymas', cell: ({ row }) => (
      <Text
        c="var(--color-accent)"
        style={{ cursor: 'pointer', textDecoration: 'none' }}
        onClick={() => {
          const ord = dataStore.orders.find(o => o.internalNumber === row.original.orderNumber);
          if (ord) navigate(`/uzsakymai/${ord.id}`);
        }}
      >
        {row.original.orderNumber}
      </Text>
    )},
    { accessorKey: 'from', header: 'Iš kur' },
    { accessorKey: 'to', header: 'Į kur' },
    { accessorKey: 'quantity', header: 'Kiekis', cell: ({ row }) => (
      <Text fw={500}>{row.original.quantity > 0 ? '+' : ''}{row.original.quantity}</Text>
    )},
    { accessorKey: 'source', header: 'Šaltinis', cell: ({ row }) => <Badge variant="light" size="sm" radius="xl">{row.original.source}</Badge> },
  ];

  const hasActiveFilters = periodFilter !== '' || locationFilter !== '' || typeFilter !== '' || orderFilter !== '';

  return (
    <div>
      <PageHeader
        title="Padėklai"
        code="E32"
        breadcrumbs={[{ label: 'Transportas', href: '/vilkikai' }, { label: 'Padėklai' }]}
      />

      <Stack gap={24}>
        <Tabs value={activeTab} onChange={(v) => setActiveTab(v ?? 'kabliai')}>
          <Tabs.List>
            <Tabs.Tab value="kabliai">Kabliai</Tabs.Tab>
            <Tabs.Tab value="padeklai">Padėklai</Tabs.Tab>
          </Tabs.List>
        </Tabs>

        {activeTab === 'kabliai' && (
          <Stack gap={24}>
            <SimpleGrid cols={{ base: 1, md: 2, lg: 4 }} spacing={16}>
              <KpiCard
                label="Kablių balansas"
                value={hookTotal.toString()}
                icon={<ArrowsLeftRight size={20} />}
              />
              <KpiCard
                label="Sandėlyje"
                value={hookSandelyje.toString()}
                icon={<Building size={20} />}
              />
              <KpiCard
                label="Transporte"
                value={hookTransporte.toString()}
                icon={<Truck size={20} />}
              />
              <KpiCard
                label="Pas klientus"
                value={hookPasKlientus.toString()}
                icon={<MapPin size={20} />}
              />
              <KpiCard
                label="Neišspręsti skirtumai"
                value={hookNeisspresti.toString()}
                icon={<Scales size={20} />}
              />
            </SimpleGrid>

            <Card>
              <Stack gap={16}>
                <DataTable
                  title="Kablių balansai pagal vietą"
                  columns={[
                    { accessorKey: 'location', header: 'Vieta' },
                    { accessorKey: 'quantity', header: 'Kiekis', cell: ({ row }) => <Text fw={500} fz="15px">{row.original.quantity}</Text> },
                  ] as ColumnDef<{ location: string; quantity: number }, unknown>[]}
                  data={hookBalances}
                  isLoading={false}
                  emptyState="Kablių balansų nėra"
                  rowActions={(row) => (
                    <ActionIcon variant="subtle" size={28} onClick={() => {
                      const ords = dataStore.hookMovements.filter(m => m.from === row.location || m.to === row.location);
                      if (ords.length > 0) {
                        const ord = dataStore.orders.find(o => o.id === ords[0].orderId);
                        if (ord) navigate(`/uzsakymai/${ord.id}`);
                      }
                    }}><ArrowsLeftRight size={14} /></ActionIcon>
                  )}
                />
              </Stack>
            </Card>

            <Card>
              <Stack gap={16}>
                <DataTable
                  title="Kablių judėjimai"
                  columns={hookMovementColumns}
                  data={filteredHookMovements}
                  isLoading={false}
                  emptyState={hasActiveFilters ? undefined : 'Kablių judėjimų nėra'}
                  onRowClick={(row) => {
                    const ord = dataStore.orders.find(o => o.internalNumber === row.orderNumber);
                    if (ord) navigate(`/uzsakymai/${ord.id}`);
                  }}
                  rowActions={(row) => (
                    <ActionIcon variant="subtle" size={28} onClick={() => {
                      const ord = dataStore.orders.find(o => o.internalNumber === row.orderNumber);
                      if (ord) navigate(`/uzsakymai/${ord.id}`);
                    }}><Eye size={14} /></ActionIcon>
                  )}
                  filters={[
                    { key: 'period', label: 'Laikotarpis', value: periodFilter, onChange: setPeriodFilter, options: [
                      { value: '2026-10', label: '2026 spalio mėn.' },
                      { value: '2026-09', label: '2026 rugsėjo mėn.' },
                      { value: '2026-Q4', label: '2026 Q4' },
                    ]},
                    { key: 'location', label: 'Vieta', value: locationFilter, onChange: setLocationFilter, options: hookLocations.map(l => ({ value: l, label: l })) },
                    { key: 'order', label: 'Užsakymas', value: orderFilter, onChange: setOrderFilter, options: hookOrderNumbers.map(n => ({ value: n, label: n })) },
                  ]}
                  onClearFilters={clearFilters}
                />
                {hasActiveFilters && filteredHookMovements.length === 0 && (
                  <Group justify="center">
                    <Text c="var(--color-text-muted)" fz="14px">Filtras nerado jokių judėjimų</Text>
                  </Group>
                )}
              </Stack>
            </Card>
          </Stack>
        )}

        {activeTab === 'padeklai' && (
          <Stack gap={24}>
            <SimpleGrid cols={{ base: 1, md: 2, lg: 4 }} spacing={16}>
              <KpiCard
                label="EUR padėklų balansas"
                value={totalEUR.toString()}
                icon={<Package size={20} />}
              />
              <KpiCard
                label="Kitų padėklų balansas"
                value={totalKiti.toString()}
                icon={<Package size={20} />}
              />
              <KpiCard
                label="Kablių balansas"
                value={totalKabliai.toString()}
                icon={<ArrowsLeftRight size={20} />}
              />
              <KpiCard
                label="Judėjimų už periodo"
                value={totalMovements.toString()}
                icon={<ArrowRight size={20} />}
              />
              <KpiCard
                label="Skirtumas iš viso"
                value={totalSkirtumas.toString()}
                icon={<Scales size={20} />}
              />
            </SimpleGrid>

            <Card>
              <Stack gap={16}>
                <DataTable
                  title="Padėklų balansai pagal vietą"
                  columns={[
                    { accessorKey: 'location', header: 'Vieta' },
                    { accessorKey: 'type', header: 'Tipas', cell: ({ row }) => <StatusBadge status={row.original.type} /> },
                    { accessorKey: 'quantity', header: 'Kiekis', cell: ({ row }) => <Text fw={500} fz="15px">{row.original.quantity}</Text> },
                  ] as ColumnDef<PalletBalance, unknown>[]}
                  data={filteredBalances}
                  isLoading={false}
                  emptyState="Padėklų balansų nėra"
                  rowActions={(row) => (
                    <ActionIcon variant="subtle" size={28} onClick={() => {
                      const ords = dataStore.palletMovements.filter(m => m.from === row.location || m.to === row.location);
                      if (ords.length > 0) {
                        const ord = dataStore.orders.find(o => o.id === ords[0].orderId);
                        if (ord) navigate(`/uzsakymai/${ord.id}`);
                      }
                    }}><ArrowsLeftRight size={14} /></ActionIcon>
                  )}
                />
              </Stack>
            </Card>

            <Card>
              <Stack gap={16}>
                <DataTable
                  title="Padėklų judėjimai"
                  columns={movementColumns}
                  data={filteredMovements}
                  isLoading={false}
                  emptyState={hasActiveFilters ? undefined : 'Padėklų judėjimų nėra'}
                  onRowClick={(row) => {
                    const ord = dataStore.orders.find(o => o.internalNumber === row.orderNumber);
                    if (ord) navigate(`/uzsakymai/${ord.id}`);
                  }}
                  rowActions={(row) => (
                    <ActionIcon variant="subtle" size={28} onClick={() => {
                      const ord = dataStore.orders.find(o => o.internalNumber === row.orderNumber);
                      if (ord) navigate(`/uzsakymai/${ord.id}`);
                    }}><Eye size={14} /></ActionIcon>
                  )}
                  filters={[
                    { key: 'period', label: 'Laikotarpis', value: periodFilter, onChange: setPeriodFilter, options: [
                      { value: '2026-10', label: '2026 spalio mėn.' },
                      { value: '2026-09', label: '2026 rugsėjo mėn.' },
                      { value: '2026-Q4', label: '2026 Q4' },
                    ]},
                    { key: 'location', label: 'Vieta', value: locationFilter, onChange: setLocationFilter, options: locations.map(l => ({ value: l, label: l })) },
                    { key: 'type', label: 'Tipas', value: typeFilter, onChange: setTypeFilter, options: typeOptions.map(t => ({ value: t, label: t })) },
                  ]}
                  onClearFilters={clearFilters}
                />
                {hasActiveFilters && filteredMovements.length === 0 && (
                  <Group justify="center">
                    <Text c="var(--color-text-muted)" fz="14px">Filtras nerado jokių judėjimų</Text>
                  </Group>
                )}
              </Stack>
            </Card>
          </Stack>
        )}
      </Stack>
    </div>
  );
}
