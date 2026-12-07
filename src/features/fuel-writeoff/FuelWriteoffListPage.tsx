import { RowActions, RowAction } from '@/components/data-table/RowActions';
import { useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Card, Group, Button, Box, Text, Stack } from '@mantine/core';
import { Plus, Eye, Printer, Download } from '@phosphor-icons/react';
import { useGetFuelWriteoffs } from './api/hooks';
import { DataTable } from '@/components/data-table';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatLitres } from '@/utils/format';
import type { ColumnDef } from '@tanstack/react-table';
import type { FuelWriteoff } from '@/lib/types';

export default function FuelWriteoffListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: writeoffs, isLoading } = useGetFuelWriteoffs();

  const search = searchParams.get('q') ?? '';
  const statusFilter = searchParams.get('status') ?? '';

  const updateParam = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set(key, val); else next.delete(key);
    setSearchParams(next, { replace: true });
  };
  const setSearch = (val: string) => updateParam('q', val);
  const setStatusFilter = (val: string | null) => updateParam('status', val ?? '');

  const hasActiveFilters = search !== '' || statusFilter !== '';
  const clearFilters = () => setSearchParams({}, { replace: true });

  const filtered = useMemo(() => {
    if (!writeoffs) return [];
    return writeoffs.filter((w) => {
      const matchesSearch = !search || w.number.toLowerCase().includes(search.toLowerCase()) || w.vehiclePlate.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = !statusFilter || w.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [writeoffs, search, statusFilter]);

  const columns: ColumnDef<FuelWriteoff, unknown>[] = [
    { accessorKey: 'number', header: 'Nr.', cell: ({ row }) => <Text fw={500}>{row.original.number}</Text> },
    { accessorKey: 'periodStart', header: 'Laikotarpis', cell: ({ row }) => <Text fz="13px">{formatDate(row.original.periodStart)} – {formatDate(row.original.periodEnd)}</Text> },
    { accessorKey: 'vehiclePlate', header: 'Transportas' },
    { accessorKey: 'fuelProduct', header: 'Produktas' },
    { accessorKey: 'writeoffQuantity', header: 'Nurašyta', cell: ({ row }) => row.original.writeoffQuantity != null ? formatLitres(row.original.writeoffQuantity) : <Text c="var(--color-warning)" fz="13px">Neskaičiuota</Text> },
    { accessorKey: 'status', header: 'Būsena', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { accessorKey: 'preparerName', header: 'Paruošė' },
  ];

  return (
    <Box>
      <PageHeader title="Kuro nurašymas" code="E25" actions={<Button leftSection={<Plus size={16} />} onClick={() => navigate('/kuro-nurasymas/naujas')}>Naujas nurašymas</Button>} />
      <Card padding="md" radius="sm" style={{ backgroundColor: 'var(--color-surface)' }}>
        <Stack gap="md">
          <DataTable
            columns={columns}
            data={filtered}
            isLoading={isLoading}
            emptyState={hasActiveFilters ? undefined : 'Nurašymo dokumentų nėra. Spauskite „Naujas nurašymas“ norėdami sukurti.'}
            onRowClick={(row) => navigate(`/kuro-nurasymas/${row.id}`)}
            search={{ value: search, onChange: setSearch, placeholder: 'Paieška pagal nr. ar transportą...' }}
            filters={[
              { key: 'status', label: 'Būsena', value: statusFilter, onChange: setStatusFilter, options: [
                { value: 'all', label: 'Visi' },
                { value: 'Juodraštis', label: 'Juodraštis' },
                { value: 'Patvirtinta', label: 'Patvirtinta' },
                { value: 'Atšaukta', label: 'Atšaukta' },
              ] },
            ]}
            onClearFilters={clearFilters}
            rowActions={(row) => (
              <RowActions>
                  <RowAction leftSection={<Eye size={14} />} onClick={() => navigate(`/kuro-nurasymas/${row.id}`)}>Atidaryti</RowAction>
                  <RowAction leftSection={<Printer size={14} />} onClick={() => navigate(`/kuro-nurasymas/${row.id}?print=true`)}>Spausdinti</RowAction>
                </RowActions>
            )}
          />
          {hasActiveFilters && filtered.length === 0 && !isLoading && (
            <Group justify="center"><Button variant="subtle" onClick={clearFilters}>Išvalyti filtrus</Button></Group>
          )}
        </Stack>
      </Card>
    </Box>
  );
}
