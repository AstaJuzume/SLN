import { RowActions, RowAction } from '@/components/data-table/RowActions';
import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Button, Box, Text, Stack } from '@mantine/core';
import { Plus, Eye, MapPin, Pencil } from '@phosphor-icons/react';
import { useGetTrailers } from './api/hooks';
import { VehicleDocumentExpiry } from '@/components/common/VehicleDocuments';
import { DataTable } from '@/components/data-table';
import { PageHeader } from '@/components/common/PageHeader';
import { ActiveBadge, StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatDateTime } from '@/utils/format';
import { isExpired } from '@/utils/format';
import type { ColumnDef } from '@tanstack/react-table';
import type { Trailer } from '@/lib/types';

export default function TrailerListPage() {
  const navigate = useNavigate();
  const { data: trailers, isLoading } = useGetTrailers();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (!trailers) return [];
    return trailers.filter((t) => {
      const matchesSearch = !search || t.plate.toLowerCase().includes(search.toLowerCase()) || t.make.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = !statusFilter || statusFilter === 'all' || (statusFilter === 'active' && t.active) || (statusFilter === 'archived' && !t.active);
      return matchesSearch && matchesStatus;
    });
  }, [trailers, search, statusFilter]);

  const hasActiveFilters = !!search || (!!statusFilter && statusFilter !== 'all');
  const clearFilters = () => { setSearch(''); setStatusFilter(null); };

  const columns: ColumnDef<Trailer, unknown>[] = [
    { accessorKey: 'plate', header: 'Valst. nr.', cell: ({ row }) => <Text fw={500}>{row.original.plate}</Text> },
    { accessorKey: 'type', header: 'Tipas' },
    { accessorKey: 'make', header: 'Markė / modelis', cell: ({ row }) => <Text>{row.original.make} {row.original.model}</Text> },
    { accessorKey: 'active', header: 'Būsena', cell: ({ row }) => <ActiveBadge active={row.original.active} /> },
    { id: 'insurance', header: 'Draudimas galioja iki', cell: ({ row }) => <VehicleDocumentExpiry docs={row.original.documents} type="insurance" /> },
    {
      accessorKey: 'ta',
      header: 'Techninė apžiūra',
      cell: ({ row }) => {
        const ta = row.original.documents.find(d => d.type === 'Techninė apžiūra');
        if (!ta) return <Text c="var(--color-text-hint)">—</Text>;
        const expired = isExpired(ta.validTo);
        return (
          <Stack gap={2}>
            <Text c={expired ? 'var(--color-error)' : undefined}>{formatDate(ta.validTo)}</Text>
            {expired && <Text fz="13px" c="var(--color-error)">Pasibaigęs</Text>}
          </Stack>
        );
      },
    },
    {
      accessorKey: 'tracking.lastLocation',
      header: 'Paskutinė vieta',
      cell: ({ row }) => {
        const t = row.original.tracking;
        if (!t.lastLocation) return <Text c="var(--color-text-hint)">Vieta negauta</Text>;
        return <Stack gap={2}><Text fz="13px">{t.lastLocation}</Text><Text fz="13px" c="var(--color-text-hint)">{formatDateTime(t.lastMeasurementTime)}</Text></Stack>;
      },
    },
    { accessorKey: 'tracking.freshness', header: 'Schmitz', cell: ({ row }) => <StatusBadge status={row.original.tracking.freshness} /> },
  ];

  return (
    <Box>
      <PageHeader
        title="Puspriekabės"
        code="E14"
        actions={
          <Button leftSection={<Plus size={16} />} onClick={() => navigate('/puspriekabes/naujas')}>Nauja puspriekabė</Button>
        }
      />
      <Card padding="md" radius="sm" style={{ backgroundColor: 'var(--color-surface)' }}>
        <Stack gap="md">
          <DataTable
            columns={columns}
            data={filtered}
            isLoading={isLoading}
            emptyState="Puspriekabių nėra. Spauskite „Nauja puspriekabė“ norėdami sukurti."
            onRowClick={(row) => navigate(`/puspriekabes/${row.id}`)}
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
                  <RowAction leftSection={<Eye size={14} />} onClick={() => navigate(`/puspriekabes/${row.id}`)}>Atidaryti</RowAction>
                  <RowAction leftSection={<Pencil size={14} />} onClick={() => navigate(`/puspriekabes/${row.id}?edit=true`)}>Redaguoti</RowAction>
                  <RowAction leftSection={<MapPin size={14} />} onClick={() => navigate('/zemelapis')}>Rodyti žemėlapyje</RowAction>
                </RowActions>
            )}
          />
        </Stack>
      </Card>
    </Box>
  );
}
