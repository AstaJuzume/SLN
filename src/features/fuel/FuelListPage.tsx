import { useMemo, useRef, useState, useEffect } from 'react';
import { downloadCsv } from '@/utils/documents';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Card, Group, Select, Button, Box, Text, Stack, Alert, SegmentedControl, ActionIcon, Modal, TextInput, SimpleGrid, Badge, Tooltip } from '@mantine/core';
import { FileArrowDown, Download, Eye, Upload, ListBullets, FolderOpen, MicrosoftExcelLogo } from '@phosphor-icons/react';
import { notifications } from '@mantine/notifications';
import { fuelCheckThreshold, needsFuelAllocationReview } from './fuel-allocation';
import { useGetFuelTransactions } from './api/hooks';
import { useCheckSharePointFolder, useImportFuelFile, buildImportPreview } from './api/import-hooks';
import { useGetTrucks, useGetTrailers, useGetFuelSupplierInvoices, useGetFuelSuppliers, useGetMonthlyFuelBalances, useGetFuelNormSettings, useGetFuelImportFiles } from '@/lib/hooks';
import { DataTable } from '@/components/data-table';
import { PageHeader } from '@/components/ui';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatDateTime, formatLitres, formatCurrency } from '@/utils/format';
import type { ColumnDef } from '@tanstack/react-table';
import type { FuelTransaction, FuelSupplierInvoice, MonthlyFuelBalance, FuelImportFile, FuelImportPreviewRow } from '@/lib/types';

const effectiveComparisonResult = (t: FuelTransaction): FuelTransaction['comparisonResult'] =>
  t.vehicleType === 'Vilkikas' ? 'Trūksta duomenų' : t.comparisonResult;

export default function FuelListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: transactions, isLoading } = useGetFuelTransactions();
  const checkSharePointMut = useCheckSharePointFolder();
  const importFileMut = useImportFuelFile();
  const { data: importFiles } = useGetFuelImportFiles();
  const [previewFile, setPreviewFile] = useState<FuelImportFile | null>(null);
  const [previewRows, setPreviewRows] = useState<FuelImportPreviewRow[]>([]);
  const [lastSharePointCheck, setLastSharePointCheck] = useState('2026-10-06 08:00');
  const { data: trucks } = useGetTrucks();
  const { data: trailers } = useGetTrailers();
  const { data: supplierInvoices } = useGetFuelSupplierInvoices();
  const { data: fuelSuppliers } = useGetFuelSuppliers();
  const { data: monthlyBalances } = useGetMonthlyFuelBalances();
  const { data: normSettings } = useGetFuelNormSettings();
  const [vehicleTypeFilter, setVehicleTypeFilter] = useState<'trucks' | 'trailers'>('trucks');
  const uploadFileRef = useRef<HTMLInputElement>(null);
  const [uploadFileName, setUploadFileName] = useState('');

  const openImportPreview = (file: FuelImportFile) => {
    setPreviewFile(file);
    setPreviewRows(buildImportPreview(file));
  };

  const handleConfirmImport = () => {
    if (!previewFile) return;
    importFileMut.mutateAsync({ file: previewFile, rows: previewRows }).then(() => {
      setPreviewFile(null);
      setPreviewRows([]);
      setUploadFileName('');
    });
  };

  const handleUploadExcel = (f: File) => {
    if (!f.name.toLowerCase().endsWith('.xlsx')) {
      notifications.show({ message: 'Galima įkelti tik XLSX failą', color: 'red' });
      return;
    }
    const mock: FuelImportFile = {
      id: 'manual-upload',
      fileName: f.name,
      supplierName: 'Circle K',
      invoiceNumber: f.name.replace(/\.xlsx$/i, ''),
      periodStart: '2026-10-01',
      periodEnd: '2026-10-31',
      source: 'Rankiniu būdu',
      transactionCount: 0,
      duplicateCount: 0,
      unlinkedCount: 0,
      status: 'Nauja',
      uploadedAt: new Date().toISOString(),
    };
    setUploadFileName(f.name);
    openImportPreview(mock);
  };
  const [activeTab, setActiveTab] = useState<'import' | 'trucks' | 'trailers' | 'invoices' | 'balances'>('import');
  const [selectedMonth, setSelectedMonth] = useState('2026-10');

  // --- URL parameter handling on mount ---
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    const truckParam = searchParams.get('truck');
    const monthParam = searchParams.get('month') ?? searchParams.get('period');
    if (tabParam) {
      if (tabParam === 'menesio-likuciai') {
        setActiveTab('balances');
        if (monthParam) setSelectedMonth(monthParam);
      } else if (tabParam === 'vilkikai') {
        setActiveTab('trucks');
        setVehicleTypeFilter('trucks');
        if (truckParam) {
          const next = new URLSearchParams(searchParams);
          next.set('vehicle', truckParam);
          if (monthParam) next.set('period', monthParam);
          setSearchParams(next, { replace: true });
        }
      } else if (tabParam === 'import' || tabParam === 'trucks' || tabParam === 'trailers' || tabParam === 'invoices' || tabParam === 'balances') {
        setActiveTab(tabParam);
        if (tabParam === 'trucks' || tabParam === 'trailers') setVehicleTypeFilter(tabParam);
        if (tabParam === 'balances' && monthParam) setSelectedMonth(monthParam);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const search = searchParams.get('q') ?? '';
  const resultFilter = searchParams.get('result') ?? '';
  const reviewFilter = searchParams.get('review') ?? '';
  const vehicleFilter = searchParams.get('vehicle') ?? '';
  const periodFilter = searchParams.get('period') ?? '';
  const supplierFilter = searchParams.get('supplier') ?? '';
  const cardFilter = searchParams.get('card') ?? '';
  const productFilter = searchParams.get('product') ?? '';
  const allocationFilter = searchParams.get('allocation') === 'check';
  const flaggedAllocations = (transactions ?? []).filter(needsFuelAllocationReview).length;

  const updateParam = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set(key, val); else next.delete(key);
    setSearchParams(next, { replace: true });
  };
  const setSearch = (val: string) => updateParam('q', val);
  const setResultFilter = (val: string | null) => updateParam('result', val ?? '');
  const setReviewFilter = (val: string | null) => updateParam('review', val ?? '');
  const setVehicleFilter = (val: string | null) => updateParam('vehicle', val ?? '');
  const setPeriodFilter = (val: string | null) => updateParam('period', val ?? '');
  const setSupplierFilter = (val: string | null) => updateParam('supplier', val ?? '');
  const setCardFilter = (val: string | null) => updateParam('card', val ?? '');
  const setProductFilter = (val: string | null) => updateParam('product', val ?? '');

  const hasActiveFilters = allocationFilter || search !== '' || resultFilter !== '' || reviewFilter !== '' || vehicleFilter !== '' || periodFilter !== '' || supplierFilter !== '' || cardFilter !== '' || productFilter !== '';
  const clearFilters = () => setSearchParams({}, { replace: true });

  const filtered = useMemo(() => {
    if (!transactions) return [];
    const targetVehicleType = vehicleTypeFilter === 'trucks' ? 'Vilkikas' : 'Puspriekabė';
    return transactions.filter((t) => {
      const matchesVehicleType = t.vehicleType === targetVehicleType || (targetVehicleType === 'Vilkikas' && t.vehicleType === null);
      const matchesSearch = !search || t.location.toLowerCase().includes(search.toLowerCase()) || t.supplier.toLowerCase().includes(search.toLowerCase());
      const matchesResult = !resultFilter || effectiveComparisonResult(t) === resultFilter;
      const matchesReview = !reviewFilter || t.reviewProgress === reviewFilter;
      const matchesVehicle = !vehicleFilter || t.vehicleId === vehicleFilter;
      const matchesPeriod = !periodFilter || (periodFilter === '2026-10' && t.date.startsWith('2026-10'));
      const matchesSupplier = !supplierFilter || t.supplier === supplierFilter;
      const matchesCard = !cardFilter || t.cardIdentifier === cardFilter;
      const matchesProduct = !productFilter || t.product === productFilter;
      return matchesVehicleType && matchesSearch && matchesResult && matchesReview && matchesVehicle && matchesPeriod && matchesSupplier && matchesCard && matchesProduct
        && (!allocationFilter || needsFuelAllocationReview(t));
    });
  }, [transactions, vehicleTypeFilter, search, resultFilter, reviewFilter, vehicleFilter, periodFilter, supplierFilter, cardFilter, productFilter, allocationFilter]);

  const totalLitres = filtered.reduce((s, t) => s + t.litres, 0);
  const uncompared = filtered.filter(t => {
    const r = effectiveComparisonResult(t);
    return r === 'Trūksta duomenų' || r === 'Nesusieta operacija';
  }).length;
  const needsReview = filtered.filter(t => t.reviewProgress !== 'Peržiūrėta').length;

  const vehicleOptions = vehicleTypeFilter === 'trucks'
    ? (trucks ?? []).map(t => ({ value: t.id, label: t.plate }))
    : (trailers ?? []).map(t => ({ value: t.id, label: t.plate }));

  const supplierOptions = useMemo(() => [...new Set((transactions ?? []).map(t => t.supplier))].sort(), [transactions]);
  const cardOptions = useMemo(() => [...new Set((transactions ?? []).map(t => t.cardIdentifier))].sort(), [transactions]);
  const productOptions = useMemo(() => [...new Set((transactions ?? []).map(t => t.product))].sort(), [transactions]);

  const isTrucksTab = vehicleTypeFilter === 'trucks';

  const truckColumns: ColumnDef<FuelTransaction, unknown>[] = [
    { accessorKey: 'date', header: 'Data ir laikas', cell: ({ row }) => <Text fz="13px" style={{ fontVariantNumeric: 'tabular-nums' }}>{formatDate(row.original.date)} {row.original.time}</Text> },
    { accessorKey: 'originalTransactionId', header: 'Operacijos ID' },
    { accessorKey: 'supplier', header: 'Tiekėjas' },
    { accessorKey: 'product', header: 'Produktas' },
    { accessorKey: 'cardIdentifier', header: 'Kortelė' },
    { accessorKey: 'location', header: 'Vieta' },
    { accessorKey: 'litres', header: 'Litrai', cell: ({ row }) => <Text style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatLitres(row.original.litres)}</Text> },
    { accessorKey: 'amount', header: 'Suma', cell: ({ row }) => <Text style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatCurrency(row.original.amount, row.original.currency)}</Text> },
    {
      accessorKey: 'vehiclePlate', header: 'Transportas',
      cell: ({ row }) => {
        const t = row.original;
        if (t.comparisonResult === 'Nesusieta operacija') {
          return <Group gap="xs" align="center" wrap="nowrap"><Text c="var(--color-text-muted)">—</Text><Button size="xs" variant="subtle" onClick={(e) => { e.stopPropagation(); navigate(`/kuras/${t.id}`); }}>Priskirti</Button></Group>;
        }
        return t.vehiclePlate ? <Text fw={500}>{t.vehiclePlate}</Text> : <Text c="var(--color-text-muted)">—</Text>;
      },
    },
    { accessorKey: 'comparisonResult', header: 'Rezultatas', cell: ({ row }) => <Stack gap={4}>
      <StatusBadge status={effectiveComparisonResult(row.original)} />
      {needsFuelAllocationReview(row.original) && <Button size="compact-xs" variant="subtle" color="orange" onClick={(event) => {
        event.stopPropagation();
        navigate(`/kuras/${row.original.id}`);
      }}>Tikrinti pylimą į vilkiką</Button>}
    </Stack> },
    { accessorKey: 'reviewProgress', header: 'Peržiūros eiga', cell: ({ row }) => <StatusBadge status={row.original.reviewProgress} /> },
  ];

  const trailerColumns: ColumnDef<FuelTransaction, unknown>[] = [
    { accessorKey: 'date', header: 'Data ir laikas', cell: ({ row }) => <Text fz="13px" style={{ fontVariantNumeric: 'tabular-nums' }}>{formatDate(row.original.date)} {row.original.time}</Text> },
    { accessorKey: 'supplier', header: 'Tiekėjas' },
    { accessorKey: 'cardIdentifier', header: 'Kortelė' },
    { accessorKey: 'location', header: 'Vieta' },
    { accessorKey: 'litres', header: 'Litrai', cell: ({ row }) => <Text style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatLitres(row.original.litres)}</Text> },
    { accessorKey: 'amount', header: 'Suma', cell: ({ row }) => <Text style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatCurrency(row.original.amount, row.original.currency)}</Text> },
    {
      accessorKey: 'telemetryLitres', header: 'Palyginamas kiekis (l)',
      cell: ({ row }) => {
        const t = row.original;
        return t.telemetryLitres != null ? <Text style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatLitres(t.telemetryLitres)}</Text> : <Text c="var(--color-text-muted)">—</Text>;
      },
    },
    {
      accessorKey: 'difference', header: 'Skirtumas (l)',
      cell: ({ row }) => {
        const t = row.original;
        return t.difference != null ? <Text style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }} c={Math.abs(t.difference) > 5 ? 'var(--color-error)' : undefined}>{formatLitres(t.difference)}</Text> : <Text c="var(--color-text-muted)">—</Text>;
      },
    },
    { accessorKey: 'vehiclePlate', header: 'Transportas', cell: ({ row }) => row.original.vehiclePlate ? <Text fw={500}>{row.original.vehiclePlate}</Text> : <Text c="var(--color-text-muted)">—</Text> },
    { accessorKey: 'comparisonResult', header: 'Rezultatas', cell: ({ row }) => <StatusBadge status={effectiveComparisonResult(row.original)} /> },
    { accessorKey: 'reviewProgress', header: 'Peržiūros eiga', cell: ({ row }) => <StatusBadge status={row.original.reviewProgress} /> },
  ];

  const columns = isTrucksTab ? truckColumns : trailerColumns;

  return (
    <Box>
      <PageHeader
        title="Kuras"
        code="E20"
        actions={[
          { label: 'Įkelti Excel failą', icon: <MicrosoftExcelLogo size={16} />, variant: 'primary', onClick: () => uploadFileRef.current?.click() },
          { label: 'Tikrinti SharePoint aplanką', icon: <FolderOpen size={16} />, variant: 'secondary', onClick: () => checkSharePointMut.mutateAsync().then(() => setLastSharePointCheck(formatDateTime(new Date().toISOString()))) },
          { label: 'Eksportuoti', icon: <Download size={16} />, variant: 'secondary', onClick: () => downloadCsv('kuro_operacijos_2026-10-06.csv',
            ['Data', 'Laikas', 'Tiekėjas', 'Kortelė', 'Vieta', 'Produktas', 'Litrai', 'Suma', 'Valiuta', 'Transportas', 'Rezultatas', 'Peržiūros eiga', 'Skirtumas (l)'],
            filtered.map((t) => [t.date, t.time, t.supplier, t.cardIdentifier, t.location, t.product, t.litres, t.amount.toFixed(2).replace('.', ','), t.currency, t.vehiclePlate ?? '', t.comparisonResult, t.reviewProgress, t.difference ?? ''])) },
        ]}
      />

      <input ref={uploadFileRef} type="file" accept=".xlsx" hidden onChange={(e) => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (!f) return;
        handleUploadExcel(f);
      }} />

      <Modal opened={previewFile !== null} onClose={() => { setPreviewFile(null); setPreviewRows([]); }} title="Importo peržiūra" size="xl">
        <Stack gap="md">
          <Group gap="md" wrap="wrap">
            <Box style={{ backgroundColor: 'var(--color-brandTint50)', borderRadius: 100, padding: '4px 12px' }}>
              <Text fz="13px" fw={500}>Operacijų: {previewRows.length}</Text>
            </Box>
            <Box style={{ backgroundColor: 'var(--color-warning-tint)', borderRadius: 100, padding: '4px 12px' }}>
              <Text fz="13px" fw={500} c="var(--color-warning)">Dublikatų: {previewRows.filter(r => r.check === 'Dublikatas').length} (bus praleisti)</Text>
            </Box>
            <Box style={{ backgroundColor: 'var(--color-error-tint)', borderRadius: 100, padding: '4px 12px' }}>
              <Text fz="13px" fw={500} c="var(--color-error)">Nesusieta su transportu: {previewRows.filter(r => r.check === 'Nesusieta').length}</Text>
            </Box>
          </Group>
          <Box style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  {['Operacijos ID', 'Data ir laikas', 'Kortelė', 'Vieta', 'Produktas', 'Litrai', 'Suma', 'Valiuta', 'Vilkikas', 'Patikra'].map(h => (
                    <th key={h} style={{ textAlign: 'left', padding: '8px 12px', fontSize: 12, color: 'var(--color-text-hint)', borderBottom: '1px solid var(--color-border)', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {previewRows.map((r) => (
                  <tr key={r.operationId} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '8px 12px', fontSize: 13, whiteSpace: 'nowrap' }}>{r.operationId}</td>
                    <td style={{ padding: '8px 12px', fontSize: 13, whiteSpace: 'nowrap' }}>{r.dateTime}</td>
                    <td style={{ padding: '8px 12px', fontSize: 13 }}>{r.card}</td>
                    <td style={{ padding: '8px 12px', fontSize: 13 }}>{r.location}</td>
                    <td style={{ padding: '8px 12px', fontSize: 13 }}>{r.product}</td>
                    <td style={{ padding: '8px 12px', fontSize: 13, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatLitres(r.litres)}</td>
                    <td style={{ padding: '8px 12px', fontSize: 13, textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{formatCurrency(r.amount, r.currency)}</td>
                    <td style={{ padding: '8px 12px', fontSize: 13 }}>{r.currency}</td>
                    <td style={{ padding: '8px 12px', fontSize: 13 }}>{r.truckPlate ?? '—'}</td>
                    <td style={{ padding: '8px 12px', fontSize: 13 }}><StatusBadge status={r.check} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Box>
          <Text fz="13px" c="var(--color-text-muted)">Duomenys suvienodinti: datos, skaičių formatas, produktų pavadinimai. Vilkikas susietas pagal kuro kortelę.</Text>
          <Group justify="flex-end" mt="md">
            <Button variant="subtle" onClick={() => { setPreviewFile(null); setPreviewRows([]); }}>Atšaukti</Button>
            <Button onClick={handleConfirmImport} loading={importFileMut.isPending}>Importuoti</Button>
          </Group>
        </Stack>
      </Modal>

      <SegmentedControl
        value={activeTab}
        onChange={(val) => {
          const tab = val as 'import' | 'trucks' | 'trailers' | 'invoices' | 'balances';
          setActiveTab(tab);
          if (tab === 'trucks' || tab === 'trailers') {
            setVehicleTypeFilter(tab);
            const next = new URLSearchParams(searchParams);
            next.delete('vehicle');
            if (tab === 'trailers') next.delete('allocation');
            setSearchParams(next, { replace: true });
          }
        }}
        data={[
          { label: 'Sąskaitų importas', value: 'import' },
          { label: 'Vilkikai', value: 'trucks' },
          { label: 'Puspriekabių agregatai', value: 'trailers' },
          { label: 'Tiekėjų sąskaitos', value: 'invoices' },
          { label: 'Mėnesio likučiai', value: 'balances' },
        ]}
        mb="md"
      />

      {flaggedAllocations > 0 && (
        <Alert color="orange" mb="md" title={`Vilkikams priskirti pylimai, kurių kiekis mažesnis nei ${fuelCheckThreshold} l`}>
          <Group justify="space-between">
            <Text size="sm">Patikrinkite, ar kuras buvo piltas į vilkiką, ar į puspriekabę.</Text>
            <Button size="xs" variant="light" color="orange" onClick={() => {
              setActiveTab('trucks');
              setVehicleTypeFilter('trucks');
              setSearchParams(allocationFilter && activeTab === 'trucks' ? { tab: 'trucks' } : { tab: 'trucks', allocation: 'check' }, { replace: true });
            }}>{allocationFilter && activeTab === 'trucks' ? 'Rodyti visas operacijas' : `Tikrinti pylimus (${flaggedAllocations})`}</Button>
          </Group>
        </Alert>
      )}

      {activeTab === 'import' && (
        <Card padding="md" radius="sm" style={{ backgroundColor: 'var(--color-surface)' }}>
          <Stack gap="md">
            <Group justify="space-between" align="center">
              <Text fz="14px" c="var(--color-text-secondary)">SharePoint aplankas: <Text span fw={500} c="var(--color-text-strong)" inherit>/Kuro sąskaitos</Text></Text>
              <Text fz="13px" c="var(--color-text-hint)">Paskutinis patikrinimas: {lastSharePointCheck}</Text>
            </Group>
            <DataTable
              columns={[
                { accessorKey: 'fileName', header: 'Failas', cell: ({ row }) => <Text fz="13px">{row.original.fileName}</Text> },
                { accessorKey: 'supplierName', header: 'Tiekėjas' },
                { accessorKey: 'invoiceNumber', header: 'Sąskaitos Nr.' },
                { id: 'period', header: 'Laikotarpis', cell: ({ row }) => <Text fz="13px" style={{ whiteSpace: 'nowrap' }}>{row.original.periodStart} – {row.original.periodEnd}</Text> },
                { accessorKey: 'source', header: 'Gauta' },
                { accessorKey: 'transactionCount', header: 'Operacijų', cell: ({ row }) => <Text style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{row.original.transactionCount}</Text> },
                { accessorKey: 'duplicateCount', header: 'Dublikatų', cell: ({ row }) => <Text style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }} c={row.original.duplicateCount > 0 ? 'var(--color-warning)' : undefined}>{row.original.duplicateCount}</Text> },
                { accessorKey: 'unlinkedCount', header: 'Nesusieta', cell: ({ row }) => <Text style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }} c={row.original.unlinkedCount > 0 ? 'var(--color-error)' : undefined}>{row.original.unlinkedCount}</Text> },
                { accessorKey: 'status', header: 'Būsena', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
              ] as ColumnDef<FuelImportFile, unknown>[]}
              data={importFiles ?? []}
              isLoading={!importFiles}
              emptyState="Importuotų failų nėra. Patikrinkite SharePoint aplanką arba įkelkite Excel failą."
              rowActions={(row) => (
                <Group gap={4} wrap="nowrap">
                  <ActionIcon variant="subtle" size={28} title="Peržiūrėti" onClick={() => openImportPreview(row)}><Eye size={14} /></ActionIcon>
                  {row.status === 'Nauja' && (
                    <Button size="xs" variant="outline" onClick={() => openImportPreview(row)}>Importuoti</Button>
                  )}
                </Group>
              )}
            />
          </Stack>
        </Card>
      )}

      {(activeTab === 'trucks' || activeTab === 'trailers') && (
      <Card radius="sm" mb="md" style={{ backgroundColor: 'var(--color-surface)' }}>
        <Group gap="xl" justify="space-between">
          <Group gap="xl">
            <Box><Text fz="13px" c="var(--color-text-muted)">Tiekėjo litrų iš viso</Text><Text fw={500}>{formatLitres(totalLitres)}</Text></Box>
            <Box><Text fz="13px" c="var(--color-text-muted)">Nepalygintos operacijos</Text><Text fw={500} c={uncompared > 0 ? 'var(--color-warning)' : undefined}>{uncompared}</Text></Box>
            <Box><Text fz="13px" c="var(--color-text-muted)">Laukia peržiūros</Text><Text fw={500} c={needsReview > 0 ? 'var(--color-warning)' : undefined}>{needsReview}</Text></Box>
          </Group>
          <Group gap="xl">
            <Box><Text fz="13px" c="var(--color-text-muted)">Paskutinė įkelta sąskaita</Text><Text fz="13px" style={{ fontVariantNumeric: 'tabular-nums' }}>{supplierInvoices?.[0]?.number ?? '—'}</Text></Box>
            <Box><Text fz="13px" c="var(--color-text-muted)">Tiekėjų sąskaitos</Text><Text fz="13px" style={{ fontVariantNumeric: 'tabular-nums' }}>{supplierInvoices?.length ?? 0}</Text></Box>
          </Group>
        </Group>
      </Card>
      )}

      {(activeTab === 'trucks' || activeTab === 'trailers') && (
      <Card padding="md" radius="sm" style={{ backgroundColor: 'var(--color-surface)' }}>
        <Stack gap="md">
          <DataTable
            columns={columns}
            data={filtered}
            isLoading={isLoading}
            emptyState={hasActiveFilters ? undefined : 'Kuro operacijų nėra. Importuokite tiekėjo failą.'}
            onRowClick={(row) => navigate(`/kuras/${row.id}`)}
            rowActions={(row) => (
              <ActionIcon variant="subtle" size={28} title="Peržiūrėti" onClick={() => navigate(`/kuras/${row.id}`)}><Eye size={14} /></ActionIcon>
            )}
            search={{ value: search, onChange: setSearch, placeholder: 'Paieška pagal vietą ar tiekėją...' }}
            filters={[
              { key: 'result', label: 'Rezultatas', value: resultFilter, onChange: setResultFilter, options: ['Sutampa', 'Kiekio neatitikimas', 'Nesusieta operacija', 'Galimas dublikatas', 'Trūksta duomenų'].map(s => ({ value: s, label: s })) },
              { key: 'review', label: 'Peržiūros eiga', value: reviewFilter, onChange: setReviewFilter, options: ['Neperžiūrėta', 'Tikrinama', 'Peržiūrėta'].map(s => ({ value: s, label: s })) },
              { key: 'vehicle', label: 'Transportas', value: vehicleFilter, onChange: setVehicleFilter, options: vehicleOptions },
              { key: 'period', label: 'Laikotarpis', value: periodFilter, onChange: setPeriodFilter, options: [{ value: '2026-10', label: '2026-10' }, { value: '2026-09', label: '2026-09' }], visible: false },
              { key: 'supplier', label: 'Tiekėjas', value: supplierFilter, onChange: setSupplierFilter, options: supplierOptions.map(s => ({ value: s, label: s })) },
              { key: 'card', label: 'Kortelė', value: cardFilter, onChange: setCardFilter, options: cardOptions.map(c => ({ value: c, label: c })), visible: false },
              { key: 'product', label: 'Produktas', value: productFilter, onChange: setProductFilter, options: productOptions.map(p => ({ value: p, label: p })), visible: false },
            ]}
            onClearFilters={clearFilters}
            hiddenColumns={isTrucksTab ? ['cardIdentifier', 'product'] : []}
          />
          <Alert color="blue" variant="light">
            <Text fz="13px">Skirtingi kuro produktai niekada nėra sujungiami į vieną balansą be produkto filtro. Vilkikų variklių ir puspriekabių agregatų kuras apdorojamas atskirai.</Text>
          </Alert>
        </Stack>
      </Card>
      )}

      {activeTab === 'invoices' && (
        <Card padding="md" radius="sm" style={{ backgroundColor: 'var(--color-surface)' }}>
          <Stack gap="md">
            <Text fw={500} fz="16px">Tiekėjų sąskaitos</Text>
            <DataTable
              columns={[
                { accessorKey: 'number', header: 'Nr.' },
                { accessorKey: 'supplierName', header: 'Tiekėjas' },                { id: 'period', header: 'Laikotarpis', cell: ({ row }) => <Text fz="13px">{row.original.periodStart} – {row.original.periodEnd}</Text> },
                { accessorKey: 'litres', header: 'Litrai', cell: ({ row }) => <Text style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatLitres(row.original.litres)}</Text> },
                { accessorKey: 'amountExclVat', header: 'Suma be PVM', cell: ({ row }) => <Text style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatCurrency(row.original.amountExclVat, row.original.currency)}</Text> },
                { accessorKey: 'amountInclVat', header: 'Suma su PVM', cell: ({ row }) => <Text style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatCurrency(row.original.amountInclVat, row.original.currency)}</Text> },
                { id: 'linked', header: 'Susietos operacijos', cell: ({ row }) => <Text fz="13px">{row.original.linkedTransactionIds.length}</Text> },
                { accessorKey: 'status', header: 'Būsena', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
              ] as ColumnDef<FuelSupplierInvoice, unknown>[]}
              data={supplierInvoices ?? []}
              isLoading={!supplierInvoices}
              emptyState="Tiekėjų sąskaitų nėra."
            />
          </Stack>
        </Card>
      )}

      {activeTab === 'balances' && (
        <Card padding="md" radius="sm" style={{ backgroundColor: 'var(--color-surface)' }}>
          <Stack gap="md">
            <Group justify="space-between" align="center">
              <Text fw={500} fz="16px">Mėnesio likučiai</Text>
              <Select
                value={selectedMonth}
                onChange={(v) => setSelectedMonth(v ?? '2026-10')}
                data={[
                  { value: '2026-10', label: '2026-10' },
                  { value: '2026-09', label: '2026-09' },
                  { value: '2026-01', label: '2026-01' },
                ]}
                size="sm"
                w={160}
              />
            </Group>
            <Group gap="md">
              <Box style={{ display: 'inline-flex', alignItems: 'center', gap: 6, backgroundColor: 'var(--color-success-tint)', borderRadius: 999, padding: '4px 10px' }}>
                <Box style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'var(--color-success)' }} />
                <Text fz="13px" fw={500} c="var(--color-success)">Iki normos</Text>
              </Box>
              <Box style={{ display: 'inline-flex', alignItems: 'center', gap: 6, backgroundColor: 'var(--color-warning-tint)', borderRadius: 999, padding: '4px 10px' }}>
                <Box style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'var(--color-warning)' }} />
                <Text fz="13px" fw={500} c="var(--color-warning)">{`Viršijimas 0–${normSettings?.allowedExceedPercent ?? 10}%`}</Text>
              </Box>
              <Box style={{ display: 'inline-flex', alignItems: 'center', gap: 6, backgroundColor: 'var(--color-error-tint)', borderRadius: 999, padding: '4px 10px' }}>
                <Box style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'var(--color-error)' }} />
                <Text fz="13px" fw={500} c="var(--color-error)">{`Viršijimas >${normSettings?.allowedExceedPercent ?? 10}% arba žiemą >${normSettings?.winterThreshold ?? 30} l/100km`}</Text>
              </Box>
            </Group>
            <DataTable
              columns={[
                { accessorKey: 'truckPlate', header: 'Vilkikas' },
                { accessorKey: 'openingLitres', header: 'Pradžia (l)', cell: ({ row }) => {
                  const b = row.original;
                  if (b.dataSource !== 'FMS') return <Text c="var(--color-text-muted)" style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>—</Text>;
                  return <Text style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatLitres(b.openingLitres)}</Text>;
                } },
                { accessorKey: 'receivedLitres', header: 'Gauta (l)', cell: ({ row }) => {
                  const b = row.original;
                  const invoiceNums = Array.from(new Set((supplierInvoices ?? [])
                    .filter(inv => inv.linkedTransactionIds.some(tid => {
                      const tx = (transactions ?? []).find(t => t.id === tid);
                      return tx?.vehiclePlate === b.truckPlate && tx.date.startsWith(b.month);
                    }))
                    .map(inv => inv.number)));
                  const label = invoiceNums.length > 0
                    ? `${formatLitres(b.receivedLitres)} (Pagal sąskaitas: ${invoiceNums.join(', ')})`
                    : formatLitres(b.receivedLitres);
                  return <Text style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{label}</Text>;
                } },
                { accessorKey: 'usedLitres', header: 'Sunaudota (l)', cell: ({ row }) => {
                  const b = row.original;
                  if (b.dataSource !== 'FMS') {
                    const calculated = (b.mileageKm * b.norm) / 100;
                    return <Text style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatLitres(calculated)}</Text>;
                  }
                  return <Text style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatLitres(b.usedLitres)}</Text>;
                } },
                { accessorKey: 'closingLitres', header: 'Pabaiga (l)', cell: ({ row }) => {
                  const b = row.original;
                  if (b.dataSource !== 'FMS') return <Text c="var(--color-text-muted)" style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>—</Text>;
                  return <Text style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{b.closingLitres != null ? formatLitres(b.closingLitres) : '—'}</Text>;
                } },
                { accessorKey: 'mileageKm', header: 'Rida (km)', cell: ({ row }) => <Text style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{row.original.mileageKm.toLocaleString('lt-LT').replace(/\u00A0/g, ' ')}</Text> },
                { accessorKey: 'actualConsumption', header: 'Faktinės (l/100 km)', cell: ({ row }) => {
                  const b = row.original;
                  const dev = b.deviationPercent ?? 0;
                  const tolerance = normSettings?.allowedExceedPercent ?? 10;
                  const winterLimit = normSettings?.winterThreshold ?? 30;
                  const winterStart = normSettings?.winterStartMonth ?? '12-01';
                  const winterEnd = normSettings?.winterEndMonth ?? '02-28';
                  const monthDay = b.month.slice(5) + '-15';
                  const isWinter = winterStart <= winterEnd
                    ? (monthDay >= winterStart && monthDay <= winterEnd)
                    : (monthDay >= winterStart || monthDay <= winterEnd);
                  const isRed = dev > tolerance || (isWinter && (b.actualConsumption ?? 0) > winterLimit);
                  const isAmber = dev > 0 && dev <= tolerance && !isRed;
                  const color = isRed ? 'var(--color-error)' : isAmber ? 'var(--color-warning)' : 'var(--color-success)';
                  const actual = b.actualConsumption != null ? b.actualConsumption : (b.dataSource !== 'FMS' ? (b.receivedLitres / b.mileageKm * 100) : null);
                  return <Text style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums', color, fontWeight: 600 }}>{actual != null ? actual.toFixed(2).replace('.', ',') : '—'}</Text>;
                } },
                { accessorKey: 'norm', header: 'Norma (l/100 km)', cell: ({ row }) => <Text style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{row.original.norm}</Text> },
                { id: 'deviation', header: 'Nukrypimas', cell: ({ row }) => {
                  const b = row.original;
                  const dev = b.deviationPercent ?? 0;
                  const tolerance = normSettings?.allowedExceedPercent ?? 10;
                  const winterLimit = normSettings?.winterThreshold ?? 30;
                  const winterStart = normSettings?.winterStartMonth ?? '12-01';
                  const winterEnd = normSettings?.winterEndMonth ?? '02-28';
                  const monthDay = b.month.slice(5) + '-15';
                  const isWinter = winterStart <= winterEnd
                    ? (monthDay >= winterStart && monthDay <= winterEnd)
                    : (monthDay >= winterStart || monthDay <= winterEnd);
                  const isRed = dev > tolerance || (isWinter && (b.actualConsumption ?? 0) > winterLimit);
                  const isAmber = dev > 0 && dev <= tolerance && !isRed;
                  const color = isRed ? 'var(--color-error)' : isAmber ? 'var(--color-warning)' : 'var(--color-success)';
                  return <Text style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums', color, fontWeight: 600 }}>{dev > 0 ? '+' : ''}{dev.toFixed(1).replace('.', ',')} %</Text>;
                } },
                { id: 'gautaEur', accessorKey: 'gautaEur', header: 'Gauta (€ be PVM)', cell: ({ row }) => <Text style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatCurrency(row.original.receivedLitres * 1.40, 'EUR')}</Text> },
                { accessorKey: 'dataSource', header: 'Šaltinis', cell: ({ row }) => {
                  const src = row.original.dataSource;
                  const display = src === 'FMS' ? 'FMS' : 'e. transportas';
                  return <Badge variant="light" radius="xl" size="sm" style={{ whiteSpace: 'nowrap' }}>{display}</Badge>;
                } },
              ] as ColumnDef<MonthlyFuelBalance, unknown>[]}
              data={(monthlyBalances ?? []).filter(b => b.month === selectedMonth)}
              isLoading={!monthlyBalances}
              emptyState="Pasirinkto mėnesio duomenų nėra."
              hiddenColumns={['gautaEur']}
              stickyFirstColumn={false}
              rowActions={(row) => (
                <Tooltip label="Rodyti operacijas">
                  <ActionIcon variant="subtle" size={28} onClick={() => navigate(`/kuras?tab=vilkikai&truck=${row.truckId}&period=${row.month}`)}><ListBullets size={14} /></ActionIcon>
                </Tooltip>
              )}
            />
          </Stack>
        </Card>
      )}
    </Box>
  );
}
