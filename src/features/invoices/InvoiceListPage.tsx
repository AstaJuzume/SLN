import { RowActions, RowAction } from '@/components/data-table/RowActions';
import { useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Card, Group, Button, Box, Text, Stack } from '@mantine/core';
import { Plus, Eye, Download, PaperPlaneTilt, Export } from '@phosphor-icons/react';
import { useGetInvoices, useSendInvoice, useExportInvoice } from './api/hooks';
import { DataTable } from '@/components/data-table';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatCurrency } from '@/utils/format';
import type { ColumnDef } from '@tanstack/react-table';
import type { Invoice } from '@/lib/types';

export default function InvoiceListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: invoices, isLoading } = useGetInvoices();
  const sendMut = useSendInvoice();
  const exportMut = useExportInvoice();

  const search = searchParams.get('q') ?? '';
  const docStatusFilter = searchParams.get('doc') ?? '';
  const sendFilter = searchParams.get('send') ?? '';
  const transferFilter = searchParams.get('transfer') ?? '';

  const updateParam = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set(key, val); else next.delete(key);
    setSearchParams(next, { replace: true });
  };
  const setSearch = (val: string) => updateParam('q', val);
  const setDocStatusFilter = (val: string | null) => updateParam('doc', val ?? '');
  const setSendFilter = (val: string | null) => updateParam('send', val ?? '');
  const setTransferFilter = (val: string | null) => updateParam('transfer', val ?? '');

  const hasActiveFilters = search !== '' || docStatusFilter !== '' || sendFilter !== '' || transferFilter !== '';
  const clearFilters = () => setSearchParams({}, { replace: true });

  const filtered = useMemo(() => {
    if (!invoices) return [];
    return invoices.filter((i) => {
      const matchesSearch = !search ||
        i.number.toLowerCase().includes(search.toLowerCase()) ||
        i.clientName.toLowerCase().includes(search.toLowerCase());
      const matchesDoc = !docStatusFilter || i.docStatus === docStatusFilter;
      const matchesSend = !sendFilter || i.sendStatus === sendFilter;
      const matchesTransfer = !transferFilter || i.transferStatus === transferFilter;
      return matchesSearch && matchesDoc && matchesSend && matchesTransfer;
    });
  }, [invoices, search, docStatusFilter, sendFilter, transferFilter]);

  const columns: ColumnDef<Invoice, unknown>[] = [
    { accessorKey: 'number', header: 'Nr.', cell: ({ row }) => <Text fw={500}>{row.original.number}</Text> },
    { accessorKey: 'clientName', header: 'Klientas' },
    { accessorKey: 'issueDate', header: 'Išrašymo data', cell: ({ row }) => formatDate(row.original.issueDate) },
    { accessorKey: 'paymentTermDays', header: 'Mokėjimo terminas', cell: ({ row }) => <Text>{row.original.paymentTermDays} d.</Text> },
    { accessorKey: 'total', header: 'Suma', cell: ({ row }) => formatCurrency(row.original.total, row.original.currency) },
    { accessorKey: 'docStatus', header: 'Dokumentas', cell: ({ row }) => <StatusBadge status={row.original.docStatus} /> },
    { accessorKey: 'sendStatus', header: 'Siuntimas', cell: ({ row }) => <StatusBadge status={row.original.sendStatus} /> },
    { accessorKey: 'transferStatus', header: 'Perdavimas', cell: ({ row }) => <StatusBadge status={row.original.transferStatus} /> },
  ];

  return (
    <Box>
      <PageHeader
        title="Sąskaitos"
        code="E09"
        actions={
          <Button leftSection={<Plus size={16} />} onClick={() => navigate('/saskaitos/nauja')}>Nauja sąskaita</Button>
        }
      />
      <Card padding="md" radius="sm" style={{ backgroundColor: 'var(--color-surface)' }}>
        <Stack gap="md">
          <DataTable
            hiddenColumns={['paymentTermDays']}
            columns={columns}
            data={filtered}
            isLoading={isLoading}
            emptyState={hasActiveFilters ? undefined : 'Sąskaitų nėra. Spauskite „Nauja sąskaita“ norėdami sukurti.'}
            onRowClick={(row) => navigate(`/saskaitos/${row.id}`)}
            search={{ value: search, onChange: setSearch, placeholder: 'Paieška pagal nr. ar klientą...' }}
            filters={[
              { key: 'doc', label: 'Dokumentas', value: docStatusFilter, onChange: setDocStatusFilter, options: [
                { value: 'all', label: 'Visi' },
                { value: 'Juodraštis', label: 'Juodraštis' },
                { value: 'Išrašyta', label: 'Išrašyta' },
                { value: 'Anuliuota', label: 'Anuliuota' },
              ] },
              { key: 'send', label: 'Siuntimas', value: sendFilter, onChange: setSendFilter, options: [
                { value: 'all', label: 'Visi' },
                { value: 'Neišsiųsta', label: 'Neišsiųsta' },
                { value: 'Išsiųsta', label: 'Išsiųsta' },
                { value: 'Siuntimo klaida', label: 'Siuntimo klaida' },
              ] },
              { key: 'transfer', label: 'Perdavimas', value: transferFilter, onChange: setTransferFilter, options: [
                { value: 'all', label: 'Visi' },
                { value: 'Neperduota', label: 'Neperduota' },
                { value: 'Eksportuota', label: 'Eksportuota' },
                { value: 'Perduota apskaitai', label: 'Perduota apskaitai' },
                { value: 'Perdavimo klaida', label: 'Perdavimo klaida' },
              ] },
            ]}
            onClearFilters={clearFilters}
            rowActions={(row) => (
              <RowActions>
                  <RowAction leftSection={<Eye size={14} />} onClick={() => navigate(`/saskaitos/${row.id}`)}>Atidaryti</RowAction>
                  {row.docStatus === 'Išrašyta' && row.sendStatus === 'Neišsiųsta' && (
                    <RowAction leftSection={<PaperPlaneTilt size={14} />} onClick={() => sendMut.mutateAsync(row.id)}>Siųsti klientui</RowAction>
                  )}
                  {row.docStatus === 'Išrašyta' && row.transferStatus !== 'Perduota apskaitai' && (
                    <RowAction leftSection={<Export size={14} />} onClick={() => exportMut.mutateAsync(row.id)}>Eksportuoti buhalterijai</RowAction>
                  )}
                  <RowAction leftSection={<Download size={14} />} onClick={() => navigate(`/saskaitos/${row.id}`)}>Atsisiųsti PDF</RowAction>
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
    </Box>
  );
}
