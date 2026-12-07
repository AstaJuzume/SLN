import { RowActions, RowAction } from '@/components/data-table/RowActions';
import { useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Card, Group, Button, Box, Text, Stack } from '@mantine/core';
import { Plus, Eye, Printer } from '@phosphor-icons/react';
import { useGetBusinessTrips } from './api/hooks';
import { DataTable } from '@/components/data-table';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate } from '@/utils/format';
import type { ColumnDef } from '@tanstack/react-table';
import type { BusinessTrip } from '@/lib/types';

export default function BusinessTripListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: trips, isLoading } = useGetBusinessTrips();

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
    if (!trips) return [];
    return trips.filter((t) => {
      const matchesSearch = !search || t.documentNumber.toLowerCase().includes(search.toLowerCase()) || t.employeeName.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = !statusFilter || t.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [trips, search, statusFilter]);

  const columns: ColumnDef<BusinessTrip, unknown>[] = [
    { accessorKey: 'documentNumber', header: 'Dok. nr.', cell: ({ row }) => <Text fw={500}>{row.original.documentNumber}</Text> },
    { accessorKey: 'employeeName', header: 'Darbuotojas' },
    { accessorKey: 'departureDate', header: 'Išvykimas', cell: ({ row }) => formatDate(row.original.departureDate) },
    { accessorKey: 'returnDate', header: 'Grįžimas', cell: ({ row }) => formatDate(row.original.returnDate) },
    { accessorKey: 'cities', header: 'Maršrutas', cell: ({ row }) => <Text fz="13px">{row.original.cities.join(' → ')}</Text> },
    { accessorKey: 'truckPlate', header: 'Vilkikas' },
    { accessorKey: 'linkedOrderNumbers', header: 'Užsakymai', cell: ({ row }) => <Text fz="13px">{row.original.linkedOrderNumbers.join(', ') || '—'}</Text> },
    { accessorKey: 'status', header: 'Būsena', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <Box>
      <PageHeader
        title="Komandiruotės"
        code="E22"
        actions={<Button leftSection={<Plus size={16} />} onClick={() => navigate('/komandiruotes/nauja')}>Nauja komandiruotė</Button>}
      />
      <Card padding="md" radius="sm" style={{ backgroundColor: 'var(--color-surface)' }}>
        <Stack gap="md">
          <DataTable
            columns={columns}
            data={filtered}
            isLoading={isLoading}
            emptyState={hasActiveFilters ? undefined : 'Komandiruočių nėra. Spauskite „Nauja komandiruotė“ norėdami sukurti.'}
            onRowClick={(row) => navigate(`/komandiruotes/${row.id}`)}
            search={{ value: search, onChange: setSearch, placeholder: 'Paieška pagal dok. nr. ar darbuotoją...' }}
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
                  <RowAction leftSection={<Eye size={14} />} onClick={() => navigate(`/komandiruotes/${row.id}`)}>Atidaryti</RowAction>
                  <RowAction leftSection={<Printer size={14} />} onClick={() => navigate(`/komandiruotes/${row.id}?print=true`)}>Spausdinti</RowAction>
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
