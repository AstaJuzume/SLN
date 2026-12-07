import { RowActions, RowAction } from '@/components/data-table/RowActions';
import { useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Group, TextInput, Select, Button, Text, Menu, ActionIcon, Stack } from '@mantine/core';
import { Plus, DotsThree, Pencil, Eye, Archive } from '@phosphor-icons/react';
import { useGetClients } from './api/hooks';
import { DataTable } from '@/components/data-table';
import { PageHeader, Card } from '@/components/ui';
import { ActiveBadge } from '@/components/common/StatusBadge';
import type { ColumnDef } from '@tanstack/react-table';
import type { Client } from '@/lib/types';

export default function ClientListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: clients, isLoading } = useGetClients();

  const search = searchParams.get('q') ?? '';
  const statusFilter = searchParams.get('status') ?? 'all';
  const countryFilter = searchParams.get('country') ?? 'all';

  const setSearch = (val: string) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set('q', val); else next.delete('q');
    setSearchParams(next, { replace: true });
  };
  const setStatusFilter = (val: string | null) => {
    const next = new URLSearchParams(searchParams);
    const v = val ?? 'all';
    if (v !== 'all') next.set('status', v); else next.delete('status');
    setSearchParams(next, { replace: true });
  };
  const setCountryFilter = (val: string | null) => {
    const next = new URLSearchParams(searchParams);
    const v = val ?? 'all';
    if (v !== 'all') next.set('country', v); else next.delete('country');
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => setSearchParams({}, { replace: true });

  const filtered = useMemo(() => {
    if (!clients) return [];
    return clients.filter((c) => {
      const matchesSearch = !search ||
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.code.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'all' ||
        (statusFilter === 'active' && c.active) ||
        (statusFilter === 'archived' && !c.active);
      const matchesCountry = countryFilter === 'all' || c.country === countryFilter;
      return matchesSearch && matchesStatus && matchesCountry;
    });
  }, [clients, search, statusFilter, countryFilter]);

  const hasActiveFilters = search !== '' || statusFilter !== 'all' || countryFilter !== 'all';

  const columns: ColumnDef<Client, unknown>[] = [
    {
      accessorKey: 'name',
      header: 'Pavadinimas',
      cell: ({ row }) => <Text fw={500}>{row.original.name}</Text>,
    },
    { accessorKey: 'code', header: 'Kliento kodas' },
    { accessorKey: 'country', header: 'Šalis' },
    { accessorKey: 'contactPerson', header: 'Kontaktinis asmuo' },
    { accessorKey: 'email', header: 'El. paštas' },
    {
      accessorKey: 'paymentTermDays',
      header: 'Mokėjimo terminas',
      cell: ({ row }) => <Text>{row.original.paymentTermDays} d.</Text>,
    },
    {
      accessorKey: 'active',
      header: 'Būsena',
      cell: ({ row }) => <ActiveBadge active={row.original.active} />,
    },
  ];

  const countries = useMemo(() => {
    if (!clients) return [];
    return [...new Set(clients.map(c => c.country))].sort();
  }, [clients]);

  return (
    <div>
      <PageHeader
        title="Klientai"
        code="E02"
        actions={[
          { label: 'Naujas klientas', icon: <Plus size={16} />, variant: 'primary', onClick: () => navigate('/klientai/naujas') },
        ]}
      />
      <Card>
        <Stack gap={16}>
          <DataTable
            hiddenColumns={['contactPerson']}
            columns={columns}
            data={filtered}
            isLoading={isLoading}
            emptyState={hasActiveFilters ? undefined : 'Klientų nėra. Spauskite „Naujas klientas“ norėdami sukurti.'}
            onRowClick={(row) => navigate(`/klientai/${row.id}`)}
            search={{ value: search, onChange: setSearch, placeholder: 'Paieška pagal pavadinimą ar kodą...' }}
            filters={[
              { key: 'status', label: 'Būsena', value: statusFilter, onChange: (v) => setStatusFilter(v ?? 'all'), options: [{ value: 'all', label: 'Visi' }, { value: 'active', label: 'Aktyvūs' }, { value: 'archived', label: 'Archyvuoti' }] },
              { key: 'country', label: 'Šalis', value: countryFilter, onChange: (v) => setCountryFilter(v ?? 'all'), options: [{ value: 'all', label: 'Visos' }, ...countries.map(c => ({ value: c, label: c }))], visible: false },
            ]}
            onClearFilters={clearFilters}
            rowActions={(row) => (
              <RowActions>
                  <RowAction leftSection={<Eye size={14} />} onClick={() => navigate(`/klientai/${row.id}`)}>Atidaryti</RowAction>
                  <RowAction leftSection={<Pencil size={14} />} onClick={() => navigate(`/klientai/${row.id}?edit=true`)}>Redaguoti</RowAction>
                  <RowAction leftSection={<Archive size={14} />} color="red" onClick={() => navigate(`/klientai/${row.id}`)}>Archyvuoti</RowAction>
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
