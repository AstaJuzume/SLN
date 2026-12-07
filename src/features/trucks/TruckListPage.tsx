import { RowActions, RowAction } from '@/components/data-table/RowActions';
import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Button, Box, Text, Stack } from '@mantine/core';
import { Plus, Eye, MapPin, Pencil } from '@phosphor-icons/react';
import { useGetTrucks } from './api/hooks';
import { VehicleDocumentExpiry } from '@/components/common/VehicleDocuments';
import { DataTable } from '@/components/data-table';
import { PageHeader } from '@/components/common/PageHeader';
import { ActiveBadge, StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatDateTime } from '@/utils/format';
import { isExpired, isExpiringSoon } from '@/utils/format';
import type { ColumnDef } from '@tanstack/react-table';
import type { Truck } from '@/lib/types';

export default function TruckListPage() {
  const navigate = useNavigate();
  const { data: trucks, isLoading } = useGetTrucks();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (!trucks) return [];
    return trucks.filter((t) => {
      const matchesSearch = !search || t.plate.toLowerCase().includes(search.toLowerCase()) || t.make.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = !statusFilter || statusFilter === 'all' || (statusFilter === 'active' && t.active) || (statusFilter === 'archived' && !t.active);
      return matchesSearch && matchesStatus;
    });
  }, [trucks, search, statusFilter]);

  const hasActiveFilters = !!search || (!!statusFilter && statusFilter !== 'all');
  const clearFilters = () => { setSearch(''); setStatusFilter(null); };

  const columns: ColumnDef<Truck, unknown>[] = [
    { accessorKey: 'plate', header: 'Valst. nr.', cell: ({ row }) => <Text fw={500}>{row.original.plate}</Text> },
    { accessorKey: 'make', header: 'Markė / modelis', cell: ({ row }) => <Text>{row.original.make} {row.original.model}</Text> },
    { accessorKey: 'active', header: 'Būsena', cell: ({ row }) => <ActiveBadge active={row.original.active} /> },
    {
      accessorKey: 'assignments',
      header: 'Vairuotojas',
      cell: ({ row }) => {
        const current = row.original.assignments.find(a => !a.end);
        return current ? <Text>{current.driverName}</Text> : <Text c="var(--color-text-hint)">—</Text>;
      },
    },
    { id: 'insurance', header: 'Draudimas galioja iki', cell: ({ row }) => <VehicleDocumentExpiry docs={row.original.documents} type="insurance" /> },
    { id: 'tachograph', header: 'Tachografo apžiūra', cell: ({ row }) => <VehicleDocumentExpiry docs={row.original.documents} type="tachograph" /> },
    {
      accessorKey: 'ta',
      header: 'Techninė apžiūra',
      cell: ({ row }) => {
        const ta = row.original.documents.find(d => d.type === 'Techninė apžiūra');
        if (!ta) return <Text c="var(--color-text-hint)">—</Text>;
        const expired = isExpired(ta.validTo);
        const soon = isExpiringSoon(ta.validTo, 30);
        return (
          <Stack gap={2}>
            <Text c={expired ? 'var(--color-error)' : soon ? 'var(--color-warning)' : undefined}>{formatDate(ta.validTo)}</Text>
            {expired && <Text fz="13px" c="var(--color-error)">Pasibaigęs</Text>}
            {soon && !expired && <Text fz="13px" c="var(--color-warning)">Greit baigsis</Text>}
          </Stack>
        );
      },
    },
    {
      accessorKey: 'tracking',
      header: 'Paskutinė vieta',
      cell: ({ row }) => {
        const t = row.original.tracking;
        if (!t.lastLocation) return <Text c="var(--color-text-hint)">Vieta negauta</Text>;
        return (
          <Stack gap={2}>
            <Text fz="13px">{t.lastLocation}</Text>
            <Text fz="13px" c="var(--color-text-hint)">{formatDateTime(t.lastMeasurementTime)}</Text>
          </Stack>
        );
      },
    },
    {
      accessorKey: 'tracking.freshness',
      header: 'Sekimas',
      cell: ({ row }) => <StatusBadge status={row.original.tracking.freshness} />,
    },
  ];

  return (
    <Box>
      <PageHeader
        title="Vilkikai"
        code="E12"
        actions={
          <Button leftSection={<Plus size={16} />} onClick={() => navigate('/vilkikai/naujas')}>Naujas vilkikas</Button>
        }
      />
      <Card padding="md" radius="sm" style={{ backgroundColor: 'var(--color-surface)' }}>
        <Stack gap="md">
          <DataTable
            columns={columns}
            data={filtered}
            isLoading={isLoading}
            emptyState="Vilkikų nėra. Spauskite „Naujas vilkikas“ norėdami sukurti."
            onRowClick={(row) => navigate(`/vilkikai/${row.id}`)}
            search={{ value: search, onChange: setSearch, placeholder: 'Paieška pagal numerį ar markę...' }}
            filters={[
              { key: 'status', label: 'Būsena', value: statusFilter ?? 'all', onChange: setStatusFilter, options: [
                { value: 'all', label: 'Visi' },
                { value: 'active', label: 'Aktyvūs' },
                { value: 'archived', label: 'Archyvuoti' },
              ] },
            ]}
            onClearFilters={clearFilters}
            rowActions={(row) => (
              <RowActions>
                  <RowAction leftSection={<Eye size={14} />} onClick={() => navigate(`/vilkikai/${row.id}`)}>Atidaryti</RowAction>
                  <RowAction leftSection={<Pencil size={14} />} onClick={() => navigate(`/vilkikai/${row.id}?edit=true`)}>Redaguoti</RowAction>
                  <RowAction leftSection={<MapPin size={14} />} onClick={() => navigate('/zemelapis')}>Rodyti žemėlapyje</RowAction>
                </RowActions>
            )}
          />
        </Stack>
      </Card>
    </Box>
  );
}
