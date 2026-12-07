import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Group, Box, Text, Tabs, Stack, Alert, SimpleGrid, Menu, ActionIcon } from '@mantine/core';
import { FloppyDisk, X, Pencil, Archive, Warning, DotsThree, Plus } from '@phosphor-icons/react';
import { demoBankAccounts } from '@/lib/demo-payment';
import { useGetClientById, useCreateClient, useUpdateClient, useArchiveClient } from './api/hooks';
import { useGetOrders, useGetInvoices } from '@/lib/hooks';
import { PageHeader, Card, DetailGrid, SectionTitle, ListRow } from '@/components/ui';
import { TextField, TextAreaField, SelectField, NumberField, SwitchField } from '@/components/ui';
import { ActiveBadge, StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/data-table';
import { formatDate, formatCurrency } from '@/utils/format';
import { notifications } from '@mantine/notifications';
import type { ColumnDef } from '@tanstack/react-table';
import type { Order, Invoice } from '@/lib/types';

interface Props {
  mode?: 'create' | 'edit';
}

export default function ClientDetailPage({ mode }: Props) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isCreate = mode === 'create' || !id;
  const { data: client, isLoading } = useGetClientById(isCreate ? undefined : id);
  const { data: orders } = useGetOrders();
  const { data: invoices } = useGetInvoices();
  const createMut = useCreateClient();
  const updateMut = useUpdateClient();
  const archiveMut = useArchiveClient();

  const isEditing = isCreate || searchParams.get('edit') === 'true';
  const [attemptedSave, setAttemptedSave] = useState(false);
  const saving = useRef(false);

  const [form, setForm] = useState({
    name: '', code: '', country: 'Lietuva', contactPerson: '', email: '', phone: '',
    paymentTermDays: 30, active: true, address: '', city: '', vatNumber: '',
    defaultCurrency: 'EUR', notes: '', accountingCode: '', invoiceEmail: '', defaultBankAccountId: '',
  });

  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);

  useEffect(() => {
    if (client) {
      setForm({
        name: client.name, code: client.code, country: client.country,
        contactPerson: client.contactPerson, email: client.email, phone: client.phone,
        paymentTermDays: client.paymentTermDays, active: client.active,
        address: client.address, city: client.city, vatNumber: client.vatNumber,
        defaultCurrency: client.defaultCurrency, notes: client.notes,
        accountingCode: client.accountingCode ?? '', invoiceEmail: client.invoiceEmail ?? '', defaultBankAccountId: client.defaultBankAccountId ?? '',
      });
    }
  }, [client]);

  useEffect(() => {
    if (form.name && isCreate && ((orders ?? []).length > 0 || (invoices ?? []).length > 0)) {
      const existing = (orders ?? []).some(o => o.clientName === form.name) ||
        (invoices ?? []).some(i => i.clientName === form.name);
      setDuplicateWarning(existing ? 'Klientas su tokiu pavadinimu jau egzistuoja. Patikrinkite, ar nekuriate dublikato.' : null);
    } else {
      setDuplicateWarning(null);
    }
  }, [form.name, isCreate, orders, invoices]);

  const showFieldError = (hasError: boolean) => attemptedSave && hasError;

  const handleSave = () => {
    setAttemptedSave(true);
    if (!form.name || !form.code) {
      notifications.show({ message: 'Užpildykite privalomus laukus', color: 'red' });
      return;
    }
    if ([form.email, form.invoiceEmail].some(address => address && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.trim()))) {
      notifications.show({ message: 'Patikrinkite el. pašto adresus', color: 'red' });
      return;
    }
    const payload = { ...form, email: form.email.trim(), invoiceEmail: form.invoiceEmail.trim() };
    if (saving.current) return;
    saving.current = true;
    if (isCreate) {
      createMut.mutateAsync(payload).then((c) => {
        notifications.show({ message: 'Klientas sukurtas', color: 'green' });
        navigate(`/klientai/${c.id}`, { replace: true });
      }).finally(() => { saving.current = false; });
    } else if (id) {
      updateMut.mutateAsync({ id, data: payload }).then(() => {
        notifications.show({ message: 'Išsaugota', color: 'green' });
        navigate(`/klientai/${id}`, { replace: true });
      }).finally(() => { saving.current = false; });
    }
  };

  const clientOrders = orders?.filter(o => o.clientId === id) ?? [];
  const clientInvoices = invoices?.filter(i => i.clientId === id) ?? [];

  if (isLoading && !isCreate) {
    return <Text c="var(--color-text-muted)">Kraunama...</Text>;
  }

  if (isEditing) {
    return (
      <div>
        <PageHeader
          title={isCreate ? 'Naujas klientas' : `Redaguoti – ${client?.name ?? ''}`}
          code="E03"
          showBack
          breadcrumbs={isCreate ? [{ label: 'Klientai', href: '/klientai' }, { label: 'Naujas' }] : [{ label: 'Klientai', href: '/klientai' }, { label: client?.name ?? '', href: `/klientai/${id}` }, { label: 'Redaguoti' }]}
          actions={[
            { label: 'Atšaukti', icon: <X size={16} />, variant: 'tertiary', onClick: () => navigate(isCreate ? '/klientai' : `/klientai/${id}`) },
            { label: 'Išsaugoti', icon: <FloppyDisk size={16} />, variant: 'primary', onClick: handleSave },
          ]}
        />
        <Card>
          <Stack gap={24}>
            {duplicateWarning && (
              <Alert icon={<Warning size={16} />} color="orange" variant="light">{duplicateWarning}</Alert>
            )}
            <div>
              <SectionTitle>Įmonės duomenys</SectionTitle>
              <SimpleGrid cols={{ base: 1, md: 2, lg: 3 }} spacing={16}>
                <TextField label="Pavadinimas" required value={form.name} onChange={(v) => setForm({ ...form, name: v })} error={showFieldError(!form.name) ? 'Pavadinimas privalomas' : undefined} />
                <TextField label="Įmonės kodas" required value={form.code} onChange={(v) => setForm({ ...form, code: v })} error={showFieldError(!form.code) ? 'Įmonės kodas privalomas' : undefined} />
                <TextField label="PVM kodas" value={form.vatNumber} onChange={(v) => setForm({ ...form, vatNumber: v })} />
                <SelectField label="Šalis" value={form.country} onChange={(v) => setForm({ ...form, country: v ?? '' })} data={['Lietuva', 'Vokietija', 'Švedija', 'Lenkija', 'Estija', 'Latvija', 'Suomija', 'Čekija', 'Nyderlandai']} />
                <TextField label="Adresas" value={form.address} onChange={(v) => setForm({ ...form, address: v })} />
                <TextField label="Miestas" value={form.city} onChange={(v) => setForm({ ...form, city: v })} />
              </SimpleGrid>
            </div>
            <div>
              <SectionTitle>Kontaktai</SectionTitle>
              <SimpleGrid cols={{ base: 1, md: 2, lg: 3 }} spacing={16}>
                <TextField label="Kontaktinis asmuo" value={form.contactPerson} onChange={(v) => setForm({ ...form, contactPerson: v })} />
                <TextField label="Kontaktinis el. paštas" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
                <TextField label="Telefonas" type="tel" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
                <TextField label="El. paštas sąskaitoms" type="email" value={form.invoiceEmail} onChange={(v) => setForm({ ...form, invoiceEmail: v })} />
              </SimpleGrid>
            </div>
            <div>
              <SectionTitle>Sąskaitų duomenys</SectionTitle>
              <SimpleGrid cols={{ base: 1, md: 2, lg: 3 }} spacing={16}>
                <SelectField label="Numatytoji banko sąskaita" value={form.defaultBankAccountId || null} onChange={(v) => setForm({ ...form, defaultBankAccountId: v ?? '' })} data={demoBankAccounts} clearable />
                <SelectField label="Valiuta" value={form.defaultCurrency} onChange={(v) => setForm({ ...form, defaultCurrency: v ?? 'EUR' })} data={['EUR', 'USD', 'SEK', 'PLN']} />
                <NumberField label="Mokėjimo terminas" value={form.paymentTermDays} onChange={(v) => setForm({ ...form, paymentTermDays: v })} unit="d." min={0} />
                <Box>
                  <Stack gap={8}>
                    <SwitchField label="Aktyvus" checked={form.active} onChange={(checked) => setForm({ ...form, active: checked })} />
                  </Stack>
                </Box>
              </SimpleGrid>
            </div>
            <div>
              <SectionTitle>Pastabos</SectionTitle>
              <TextAreaField label="Pastabos" value={form.notes} onChange={(v) => setForm({ ...form, notes: v })} minRows={2} />
            </div>
          </Stack>
        </Card>
      </div>
    );
  }

  const orderColumns: ColumnDef<Order, unknown>[] = [
    { accessorKey: 'internalNumber', header: 'Nr.', cell: ({ row }) => <Text fw={500}>{row.original.internalNumber}</Text> },
    { accessorKey: 'status', header: 'Būsena', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { accessorKey: 'routePoints', header: 'Maršrutas', cell: ({ row }) => {
      const pts = row.original.routePoints;
      const start = pts.find(p => p.type === 'Pakrovimas');
      const end = pts.find(p => p.type === 'Iškrovimas');
      return <Text>{start?.city}, {start?.country} → {end?.city}, {end?.country}</Text>;
    }},
    { accessorKey: 'price', header: 'Kaina', cell: ({ row }) => formatCurrency(row.original.price, row.original.currency) },
  ];

  const invoiceColumns: ColumnDef<Invoice, unknown>[] = [
    { accessorKey: 'number', header: 'Nr.', cell: ({ row }) => <Text fw={500}>{row.original.number}</Text> },
    { accessorKey: 'issueDate', header: 'Išrašymo data', cell: ({ row }) => formatDate(row.original.issueDate) },
    { accessorKey: 'total', header: 'Suma', cell: ({ row }) => formatCurrency(row.original.total, row.original.currency) },
    { accessorKey: 'docStatus', header: 'Dokumento būsena', cell: ({ row }) => <StatusBadge status={row.original.docStatus} /> },
    { accessorKey: 'sendStatus', header: 'Siuntimas', cell: ({ row }) => <StatusBadge status={row.original.sendStatus} /> },
  ];

  return (
    <div>
      <PageHeader
        title={client?.name ?? ''}
        code="E03"
        showBack
        breadcrumbs={[{ label: 'Klientai', href: '/klientai' }, { label: client?.name ?? '' }]}
        status={<ActiveBadge active={client?.active ?? false} />}
        actions={[
          { label: 'Redaguoti', icon: <Pencil size={16} />, variant: 'secondary', onClick: () => navigate(`/klientai/${id}?edit=true`) },
          { label: 'Naujas užsakymas', icon: <Plus size={16} />, variant: 'primary', onClick: () => navigate(`/uzsakymai/naujas?clientId=${id}`) },
          { label: 'Archyvuoti', icon: <Archive size={16} />, variant: 'danger', onClick: () => id && archiveMut.mutateAsync(id).then(() => { notifications.show({ message: 'Klientas archyvuotas', color: 'green' }); navigate('/klientai'); }) },
        ]}
      />
      <Group gap={24} align="flex-start" wrap="wrap" style={{ flexDirection: 'row' }}>
        <Box style={{ flex: 2, minWidth: 0, flexBasis: 600 }}>
          <Stack gap={24}>
            <Tabs defaultValue="general">
              <Tabs.List>
                <Tabs.Tab value="general">Bendra informacija</Tabs.Tab>
                <Tabs.Tab value="hooks">Kablių suvestinė</Tabs.Tab>
                <Tabs.Tab value="orders">Užsakymai ({clientOrders.length})</Tabs.Tab>
                <Tabs.Tab value="invoices">Sąskaitos ({clientInvoices.length})</Tabs.Tab>
              </Tabs.List>

              <Tabs.Panel value="general" pt={24}>
                <Card>
                  <Stack gap={24}>
                    <div>
                      <SectionTitle>Įmonės duomenys</SectionTitle>
                      <DetailGrid items={[
                        { label: 'Įmonės kodas', value: client?.code },
                        { label: 'PVM kodas', value: client?.vatNumber },
                        { label: 'Šalis', value: client?.country },
                        { label: 'Adresas', value: `${client?.address ?? ''}, ${client?.city ?? ''}` },
                        { label: 'Apskaitos kodas', value: client?.accountingCode ? `${client.accountingCode} (kliento identifikatorius apskaitos sistemoje)` : '—' },
                      ]} />
                    </div>
                    <div>
                      <SectionTitle>Kontaktai</SectionTitle>
                      <DetailGrid items={[
                        { label: 'Kontaktinis asmuo', value: client?.contactPerson },
                        { label: 'Kontaktinis el. paštas', value: client?.email },
                        { label: 'El. paštas sąskaitoms', value: client?.invoiceEmail || client?.email },
                        { label: 'Telefonas', value: client?.phone },
                      ]} />
                    </div>
                    <div>
                      <SectionTitle>Sąskaitų duomenys</SectionTitle>
                      <DetailGrid items={[
                        { label: 'Valiuta', value: client?.defaultCurrency },
                        { label: 'Numatytoji banko sąskaita', value: demoBankAccounts.find(a => a.value === client?.defaultBankAccountId)?.label },
                        { label: 'Mokėjimo terminas', value: `${client?.paymentTermDays} d.` },
                      ]} />
                    </div>
                    {client?.notes && (
                      <div>
                        <SectionTitle>Pastabos</SectionTitle>
                        <DetailGrid items={[
                          { label: 'Pastabos', value: client.notes, fullWidth: true },
                        ]} />
                      </div>
                    )}
                  </Stack>
                </Card>
              </Tabs.Panel>

              <Tabs.Panel value="hooks" pt={24}>
                <Card title="Kablių suvestinė">
                  <DetailGrid items={[
                    { label: 'Iš viso pakrauta', value: clientOrders.reduce((sum, item) => sum + (item.hooksLoaded ?? item.hookCount ?? 0), 0) },
                    { label: 'Iš viso atiduota', value: clientOrders.reduce((sum, item) => sum + (item.hooksDelivered ?? 0), 0) },
                  ]} />
                  <DataTable columns={[
                    { accessorKey: 'internalNumber', header: 'Užsakymas' },
                    { id: 'loaded', header: 'Pakrauta', accessorFn: order => order.hooksLoaded ?? order.hookCount ?? 0 },
                    { id: 'delivered', header: 'Atiduota', accessorFn: order => order.hooksDelivered ?? 0 },
                    { id: 'balance', header: 'Likutis', accessorFn: order => (order.hooksLoaded ?? order.hookCount ?? 0) - (order.hooksDelivered ?? 0) },
                  ]} data={clientOrders.filter(order => order.palletExchange === 'Su kabliais' || order.hooksLoaded != null || order.hooksDelivered != null)}
                    onRowClick={order => navigate(`/uzsakymai/${order.id}?tab=pallets`)} emptyState="Kablių judėjimų nėra" />
                </Card>
              </Tabs.Panel>

              <Tabs.Panel value="orders" pt={24}>
                <Card>
                  <DataTable
                    columns={orderColumns}
                    data={clientOrders}
                    onRowClick={(row) => navigate(`/uzsakymai/${row.id}`)}
                    emptyState="Šis klientas neturi užsakymų"
                  />
                </Card>
              </Tabs.Panel>

              <Tabs.Panel value="invoices" pt={24}>
                <Card>
                  <DataTable
                    columns={invoiceColumns}
                    data={clientInvoices}
                    onRowClick={(row) => navigate(`/saskaitos/${row.id}`)}
                    emptyState="Šis klientas neturi sąskaitų"
                  />
                </Card>
              </Tabs.Panel>
            </Tabs>
          </Stack>
        </Box>

        <Box className="sl-aside-under-tabs" style={{ flex: 1, minWidth: 300, maxWidth: 420, flexBasis: 320 }}>
          <Stack gap={24}>
            <Card title="Įrašo informacija">
              <Stack gap={16}>
                <DetailGrid items={[
                  { label: 'Sukurta', value: formatDate(client?.createdAt ?? null) },
                  { label: 'Atnaujinta', value: formatDate(client?.updatedAt ?? null) },
                  { label: 'Duomenų šaltinis', value: 'SALŪNĖ sistema' },
                ]} columns={{ base: 1, md: 1, lg: 1 }} />
              </Stack>
            </Card>
            <Card title="Susiję užsakymai">
              <Stack gap={0}>
                <ListRow isLast={false} onClick={() => navigate(`/uzsakymai?client=${id}`)}>
                  <Text fz="15px" c="var(--color-text-body)">Užsakymai</Text>
                  <Text fz="15px" fw={600} c="var(--color-text-strong)" style={{ marginLeft: 'auto' }}>{clientOrders.length}</Text>
                </ListRow>
                <ListRow isLast onClick={() => navigate(`/saskaitos?client=${id}`)}>
                  <Text fz="15px" c="var(--color-text-body)">Sąskaitos</Text>
                  <Text fz="15px" fw={600} c="var(--color-text-strong)" style={{ marginLeft: 'auto' }}>{clientInvoices.length}</Text>
                </ListRow>
              </Stack>
            </Card>
          </Stack>
        </Box>
      </Group>
    </div>
  );
}
