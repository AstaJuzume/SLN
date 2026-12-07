import { RowActions, RowAction } from '@/components/data-table/RowActions';
import { useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Card, Group, Button, Box, Text, Stack, Badge } from '@mantine/core';
import { Plus, Eye, AirplaneTilt, Package, Pencil, Archive } from '@phosphor-icons/react';
import { useGetEmployees } from './api/hooks';
import { useGetBusinessTrips } from '@/lib/hooks';
import { DataTable } from '@/components/data-table';
import { PageHeader } from '@/components/common/PageHeader';
import { ActiveBadge } from '@/components/common/StatusBadge';
import { isExpired, isExpiringSoon } from '@/utils/format';
import type { ColumnDef } from '@tanstack/react-table';
import type { Employee } from '@/lib/types';

export default function EmployeeListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: employees, isLoading } = useGetEmployees();
  const { data: trips } = useGetBusinessTrips();

  const search = searchParams.get('q') ?? '';
  const filter = searchParams.get('filter') ?? 'all';

  const updateParam = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams);
    if (val && val !== 'all') next.set(key, val); else next.delete(key);
    setSearchParams(next, { replace: true });
  };
  const setSearch = (val: string) => updateParam('q', val);
  const setFilter = (val: string | null) => updateParam('filter', val ?? 'all');

  const hasActiveFilters = search !== '' || filter !== 'all';
  const clearFilters = () => setSearchParams({}, { replace: true });

  const activeTripEmployeeIds = useMemo(() => {
    const now = '2026-10-06';
    return new Set((trips ?? []).filter(t => t.departureDate <= now && t.returnDate >= now && t.status === 'Patvirtinta').map(t => t.employeeId));
  }, [trips]);

  const filtered = useMemo(() => {
    if (!employees) return [];
    return employees.filter((e) => {
      const matchesSearch = !search || `${e.firstName} ${e.lastName}`.toLowerCase().includes(search.toLowerCase()) || e.employeeCode.toLowerCase().includes(search.toLowerCase());
      const matchesFilter = filter === 'all' ||
        (filter === 'drivers' && e.position === 'Vairuotojas') ||
        (filter === 'active' && e.active) ||
        (filter === 'inactive' && !e.active) ||
        (filter === 'ontrip' && activeTripEmployeeIds.has(e.id)) ||
        (filter === 'expiring' && e.documents.some(d => isExpired(d.validTo) || isExpiringSoon(d.validTo, 30)));
      return matchesSearch && matchesFilter;
    });
  }, [employees, search, filter, activeTripEmployeeIds]);

  const columns: ColumnDef<Employee, unknown>[] = [
    { accessorKey: 'name', header: 'Vardas, pavardė', cell: ({ row }) => <Text fw={500}>{row.original.firstName} {row.original.lastName}</Text> },
    { accessorKey: 'employeeCode', header: 'Kodas' },
    { accessorKey: 'position', header: 'Pareigos' },
    { accessorKey: 'phone', header: 'Telefonas' },
    { accessorKey: 'active', header: 'Būsena', cell: ({ row }) => <ActiveBadge active={row.original.active} /> },
    {
      accessorKey: 'assignments',
      header: 'Vilkikas',
      cell: ({ row }) => {
        const current = row.original.assignments.find(a => !a.end);
        return current ? <Text>{current.truckPlate}</Text> : <Text c="var(--color-text-hint)">—</Text>;
      },
    },
    {
      accessorKey: 'documents',
      header: 'Dokumentų terminai',
      cell: ({ row }) => {
        if (row.original.documents.length === 0) {
          return <Text c="var(--color-text-hint)" fz="13px">—</Text>;
        }
        const now = new Date('2026-10-06').getTime();
        const nearest = [...row.original.documents].sort((a, b) => {
          const da = Math.abs(new Date(a.validTo).getTime() - now);
          const db = Math.abs(new Date(b.validTo).getTime() - now);
          return da - db;
        })[0];
        const days = Math.ceil((new Date(nearest.validTo).getTime() - now) / 86400000);
        let badge: { color: string; label: string };
        if (days < 0) {
          badge = { color: 'red', label: 'Pasibaigė' };
        } else if (days <= 30) {
          badge = { color: 'orange', label: `Liko ${days} d.` };
        } else {
          badge = { color: 'green', label: 'Galioja' };
        }
        return (
          <Group gap="xs" wrap="nowrap">
            <Text fz="13px">{nearest.validTo.slice(0, 10)}</Text>
            <Badge color={badge.color} variant="light" size="sm">{badge.label}</Badge>
          </Group>
        );
      },
    },
  ];

  return (
    <Box>
      <PageHeader
        title="Personalas"
        code="E17"
        actions={
          <Button leftSection={<Plus size={16} />} onClick={() => navigate('/personalas/naujas')}>Naujas darbuotojas</Button>
        }
      />
      <Card padding="md" radius="sm" style={{ backgroundColor: 'var(--color-surface)' }}>
        <Stack gap="md">
          <DataTable
            columns={columns}
            data={filtered}
            isLoading={isLoading}
            emptyState={hasActiveFilters ? undefined : 'Darbuotojų nėra. Spauskite „Naujas darbuotojas“ norėdami sukurti.'}
            onRowClick={(row) => navigate(`/personalas/${row.id}`)}
            search={{ value: search, onChange: setSearch, placeholder: 'Paieška pagal vardą ar kodą...' }}
            filters={[
              { key: 'filter', label: 'Grupė', value: filter, onChange: setFilter, options: [
                { value: 'all', label: 'Visi' },
                { value: 'drivers', label: 'Vairuotojai' },
                { value: 'active', label: 'Aktyvūs' },
                { value: 'inactive', label: 'Neaktyvūs' },
                { value: 'ontrip', label: 'Komandiruotėje' },
                { value: 'expiring', label: 'Dokumentų terminai' },
              ] },
            ]}
            onClearFilters={clearFilters}
            rowActions={(row) => (
              <RowActions>
                  <RowAction leftSection={<Eye size={14} />} onClick={() => navigate(`/personalas/${row.id}`)}>Atidaryti</RowAction>
                  <RowAction leftSection={<Pencil size={14} />} onClick={() => navigate(`/personalas/${row.id}?edit=true`)}>Redaguoti</RowAction>
                  <RowAction leftSection={<Package size={14} />} onClick={() => navigate(`/uzsakymai?driver=${row.id}`)}>Peržiūrėti užsakymus</RowAction>
                  <RowAction leftSection={<AirplaneTilt size={14} />} onClick={() => navigate(`/komandiruotes/nauja?employeeId=${row.id}`)}>Parengti komandiruotę</RowAction>
                  <RowAction leftSection={<Archive size={14} />} color="red" onClick={() => navigate(`/personalas/${row.id}?archive=true`)}>Archyvuoti</RowAction>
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
