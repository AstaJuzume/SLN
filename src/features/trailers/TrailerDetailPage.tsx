import { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Card, Group, Button, Box, Text, Tabs, Stack, Divider, Alert, Table, Modal, TextInput, Select, NumberInput, Textarea, Switch } from '@mantine/core';
import { FloppyDisk, X, Pencil, MapPin, Warning } from '@phosphor-icons/react';
import { useGetTrailerById, useUpdateTrailerDocument, useCreateTrailer, useUpdateTrailer } from './api/hooks';
import { useGetOrders, useGetFuelTransactions } from '@/lib/hooks';
import { AddVehicleDocument } from '@/components/common/VehicleDocuments';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge, ActiveBadge } from '@/components/common/StatusBadge';
import { formatDate, formatDateTime, formatLitres } from '@/utils/format';
import { isExpired, isExpiringSoon } from '@/utils/format';
import { notifications } from '@mantine/notifications';

interface Props {
  mode?: 'create' | 'edit';
}

export default function TrailerDetailPage({ mode }: Props) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isCreate = mode === 'create' || !id;
  const isEditing = isCreate || searchParams.get('edit') === 'true';

  const { data: trailer, isLoading } = useGetTrailerById(isCreate ? undefined : id);
  const { data: orders } = useGetOrders();
  const { data: fuelTxns } = useGetFuelTransactions();
  const updateDocMut = useUpdateTrailerDocument();
  const createMut = useCreateTrailer();
  const updateMut = useUpdateTrailer();

  const [editingDoc, setEditingDoc] = useState<{ docId: string; currentValidTo: string } | null>(null);
  const [newValidTo, setNewValidTo] = useState('');
  const [hasReefer, setHasReefer] = useState(true);

  const [form, setForm] = useState({
    plate: '', vin: '', type: 'Šaldytuvas', make: '', model: '', year: new Date().getFullYear(),
    active: true, notes: '', reeferUnitNumber: '', reeferFuelType: 'Dyzelinas', reeferCapacity: 0,
  });

  useEffect(() => {
    if (trailer) {
      setForm({
        plate: trailer.plate, vin: trailer.vin, type: trailer.type, make: trailer.make, model: trailer.model,
        year: trailer.year, active: trailer.active, notes: trailer.notes,
        reeferUnitNumber: trailer.reeferUnitNumber ?? '', reeferFuelType: trailer.reeferFuelType ?? 'Dyzelinas',
        reeferCapacity: trailer.reeferCapacity ?? 0,
      });
      setHasReefer(!!trailer.reeferUnitNumber);
    }
  }, [trailer]);

  const handleSave = () => {
    const payload = {
      ...form,
      reeferUnitNumber: form.reeferUnitNumber || null,
      reeferFuelType: form.reeferUnitNumber ? form.reeferFuelType : null,
      reeferCapacity: form.reeferUnitNumber ? form.reeferCapacity : null,
    };
    if (isCreate) {
      createMut.mutateAsync(payload as any).then((t) => navigate(`/puspriekabes/${t.id}`));
    } else if (id) {
      updateMut.mutateAsync({ id, data: payload }).then(() => navigate(`/puspriekabes/${id}`));
    }
  };

  if (isLoading && !isCreate) return <Text c="var(--color-text-hint)">Kraunama...</Text>;

  if (isEditing) {
    return (
      <Box>
        <PageHeader
          title={isCreate ? 'Nauja puspriekabė' : `Redaguoti – ${trailer?.plate ?? ''}`}
          code="E15"
          showBack
          breadcrumbs={isCreate ? [{ label: 'Puspriekabės', href: '/puspriekabes' }, { label: 'Nauja' }] : [{ label: 'Puspriekabės', href: '/puspriekabes' }, { label: trailer?.plate ?? '', href: `/puspriekabes/${id}` }, { label: 'Redaguoti' }]}
          actions={[
            { label: 'Atšaukti', icon: <X size={16} />, variant: 'tertiary' as const, onClick: () => navigate(isCreate ? '/puspriekabes' : `/puspriekabes/${id}`) },
            { label: 'Išsaugoti', icon: <FloppyDisk size={16} />, variant: 'primary' as const, onClick: handleSave },
          ]}
        />
        <Card radius="sm" style={{ backgroundColor: 'var(--color-surface)' }}>
          <Stack gap="md">
            <Text fz="16px" fw={500}>Bendra informacija</Text>
            <Group gap="md" grow>
              <TextInput label="Valst. nr. *" value={form.plate} onChange={(e) => setForm({ ...form, plate: e.currentTarget.value })} error={form.plate ? '' : 'Valstybinis numeris privalomas'} />
              <TextInput label="VIN *" value={form.vin} onChange={(e) => setForm({ ...form, vin: e.currentTarget.value })} error={form.vin ? '' : 'VIN privalomas'} />
            </Group>
            <Group gap="md" grow>
              <Select label="Tipas" data={['Šaldytuvas', 'Uždangalas', 'Konteinerinis']} value={form.type} onChange={(v) => setForm({ ...form, type: v ?? 'Šaldytuvas' })} />
              <TextInput label="Markė *" value={form.make} onChange={(e) => setForm({ ...form, make: e.currentTarget.value })} error={form.make ? '' : 'Markė privaloma'} />
              <TextInput label="Modelis" value={form.model} onChange={(e) => setForm({ ...form, model: e.currentTarget.value })} />
            </Group>
            <Group gap="md" grow>
              <NumberInput label="Metai" value={form.year} onChange={(v) => setForm({ ...form, year: Number(v) ?? new Date().getFullYear() })} />
              <Group align="flex-end" pb="6px"><Switch label="Aktyvus" checked={form.active} onChange={(e) => setForm({ ...form, active: e.currentTarget.checked })} /></Group>
            </Group>
            <Divider />
            <Text fz="16px" fw={500}>Šaldymo agregatas</Text>
            <Group align="flex-end" pb="6px"><Switch label="Turi šaldymo agregatą" checked={hasReefer} onChange={(e) => setHasReefer(e.currentTarget.checked)} /></Group>
            {hasReefer && (
              <Group gap="md" grow>
                <TextInput label="Agregato nr." value={form.reeferUnitNumber} onChange={(e) => setForm({ ...form, reeferUnitNumber: e.currentTarget.value })} placeholder="Palikite tuščia jei nėra" />
                <Select label="Kuro tipas" data={['Dyzelinas', 'Benzinas']} value={form.reeferFuelType} onChange={(v) => setForm({ ...form, reeferFuelType: v ?? 'Dyzelinas' })} />
                <NumberInput label="Talpa (l)" value={form.reeferCapacity} onChange={(v) => setForm({ ...form, reeferCapacity: Number(v) ?? 0 })} />
              </Group>
            )}
            <Textarea label="Pastabos" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.currentTarget.value })} autosize minRows={2} />
          </Stack>
        </Card>
      </Box>
    );
  }

  if (!trailer) return <Text>Puspriekabė nerasta</Text>;

  const trailerOrders = orders?.filter(o => o.trailerId === id) ?? [];
  const trailerFuelTxns = fuelTxns?.filter(t => t.vehicleId === id) ?? [];
  const ta = trailer.documents.find(d => d.type === 'Techninė apžiūra');
  const taExpired = ta ? isExpired(ta.validTo) : false;
  const taSoon = ta ? isExpiringSoon(ta.validTo, 30) : false;

  return (
    <Box>
      <PageHeader
        title={trailer.plate}
        code="E15"
        showBack
        breadcrumbs={[{ label: 'Puspriekabės', href: '/puspriekabes' }, { label: trailer.plate }]}
        actions={[
            { label: 'Redaguoti', icon: <Pencil size={16} />, variant: 'secondary' as const, onClick: () => navigate(`/puspriekabes/${id}?edit=true`) },
            { label: 'Rodyti žemėlapyje', icon: <MapPin size={16} />, variant: 'secondary' as const, onClick: () => navigate('/zemelapis') },
            { label: 'Archyvuoti', icon: <X size={16} />, variant: 'danger' as const, onClick: () => notifications.show({ message: 'Archyvavimas – demo', color: 'blue' }) },
          ]}
      />
      {(taExpired || taSoon) && (
        <Alert icon={<Warning size={16} />} color={taExpired ? 'red' : 'orange'} variant="light" mb="md">
          {taExpired ? 'Techninė apžiūra pasibaigusi' : 'Techninė apžiūra greit baigsis'}: {formatDate(ta?.validTo ?? null)}
        </Alert>
      )}
      <Card radius="sm" mb="md" style={{ backgroundColor: 'var(--color-surface)' }}>
        <Group gap="xl">
          <Box><Text fz="13px" c="var(--color-text-hint)">Tipas</Text><Text fw={500}>{trailer.type}</Text></Box>
          <Box><Text fz="13px" c="var(--color-text-hint)">Markė</Text><Text>{trailer.make} {trailer.model}</Text></Box>
          <Box><Text fz="13px" c="var(--color-text-hint)">Metai</Text><Text>{trailer.year}</Text></Box>
          <Box><Text fz="13px" c="var(--color-text-hint)">Būsena</Text><ActiveBadge active={trailer.active} /></Box>
          {trailer.reeferUnitNumber && <Box><Text fz="13px" c="var(--color-text-hint)">Šaldymo agregatas</Text><Text>{trailer.reeferUnitNumber}</Text></Box>}
        </Group>
      </Card>

      <Tabs defaultValue="general">
        <Tabs.List>
          <Tabs.Tab value="general">Bendra</Tabs.Tab>
          <Tabs.Tab value="documents">Dokumentai</Tabs.Tab>
          <Tabs.Tab value="assignments">Priskyrimai</Tabs.Tab>
          <Tabs.Tab value="schmitz">Schmitz duomenys</Tabs.Tab>
          <Tabs.Tab value="fuel">Kuras</Tabs.Tab>
          <Tabs.Tab value="orders">Užsakymai</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="general" pt="md">
          <Card radius="sm"><Stack gap="md">
            <Group gap="md" grow>
              <Box><Text fz="13px" c="var(--color-text-hint)">Valst. nr.</Text><Text fw={500}>{trailer.plate}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">VIN</Text><Text>{trailer.vin}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Tipas</Text><Text>{trailer.type}</Text></Box>
            </Group>
            <Group gap="md" grow>
              <Box><Text fz="13px" c="var(--color-text-hint)">Markė / modelis</Text><Text>{trailer.make} {trailer.model}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Metai</Text><Text>{trailer.year}</Text></Box>
            </Group>
            {trailer.reeferUnitNumber && (
              <>
                <Divider />
                <Text fw={500}>Šaldymo agregatas</Text>
                <Group gap="md" grow>
                  <Box><Text fz="13px" c="var(--color-text-hint)">Agregato nr.</Text><Text>{trailer.reeferUnitNumber}</Text></Box>
                  <Box><Text fz="13px" c="var(--color-text-hint)">Kuro tipas</Text><Text>{trailer.reeferFuelType}</Text></Box>
                  <Box><Text fz="13px" c="var(--color-text-hint)">Talpa</Text><Text>{trailer.reeferCapacity ? `${trailer.reeferCapacity} l` : 'Duomenų nėra'}</Text></Box>
                </Group>
              </>
            )}
            {trailer.notes && <Box><Text fz="13px" c="var(--color-text-hint)">Pastabos</Text><Text>{trailer.notes}</Text></Box>}
            <Divider />
            <Group gap="md" grow>
              <Box><Text fz="13px" c="var(--color-text-hint)">Sukurta</Text><Text>{formatDate(trailer.createdAt)}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Paskutinis atnaujinimas</Text><Text>{formatDate(trailer.updatedAt)}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Duomenų šaltinis</Text><Text>SALŪNĖ sistema</Text></Box>
            </Group>
          </Stack></Card>
        </Tabs.Panel>

        <Tabs.Panel value="documents" pt="md">
          <Card radius="sm"><Stack gap="md">
            <AddVehicleDocument onAdd={document => updateMut.mutateAsync({ id: trailer.id, data: { documents: [...trailer.documents, document] } })} />
            {trailer.documents.map(d => {
              const expired = isExpired(d.validTo);
              const soon = isExpiringSoon(d.validTo, 30);
              return (
                <Box key={d.id} style={{ border: '1px solid var(--color-border)', borderRadius: 8, padding: 16 }}>
                  <Group justify="space-between">
                    <Group gap="md">
                      <Box><Text fz="13px" c="var(--color-text-hint)">Tipas</Text><Text fw={500}>{d.type}</Text></Box>
                      <Box><Text fz="13px" c="var(--color-text-hint)">Nr.</Text><Text>{d.number}</Text></Box>
                      <Box><Text fz="13px" c="var(--color-text-hint)">Galioja iki</Text><Text c={expired ? 'var(--color-error)' : soon ? 'var(--color-warning)' : undefined}>{formatDate(d.validTo)}</Text></Box>
                      {expired && <Text fz="13px" c="var(--color-error)">Pasibaigęs</Text>}
                    </Group>
                    {d.assetUrl && <Button component="a" href={d.assetUrl} download={d.fileName ?? undefined} variant="subtle" size="sm">Atsisiųsti priedą</Button>}
                    <Button size="sm" variant="subtle" onClick={() => { setEditingDoc({ docId: d.id, currentValidTo: d.validTo }); setNewValidTo(d.validTo); }}>Atnaujinti</Button>
                  </Group>
                </Box>
              );
            })}
          </Stack></Card>
        </Tabs.Panel>

        <Tabs.Panel value="assignments" pt="md">
          <Card radius="sm"><Stack gap="md">
            {trailer.assignments.length === 0 ? <Text c="var(--color-text-hint)">Priskyrimų nėra.</Text> :
              trailer.assignments.map(a => (
                <Group key={a.id} gap="md">
                  <Text fz="13px">{a.driverName} — <Text component={Link} to={`/uzsakymai/${a.orderId}`} c="var(--color-accent)">{a.orderNumber}</Text> — {formatDate(a.start.slice(0,10))}</Text>
                </Group>
              ))
            }
          </Stack></Card>
        </Tabs.Panel>

        <Tabs.Panel value="schmitz" pt="md">
          <Card radius="sm"><Stack gap="md">
            <Group gap="md" grow>
              <Box><Text fz="13px" c="var(--color-text-hint)">Šaltinis</Text><Text>{trailer.tracking.source}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Objekto nuoroda</Text><Text>{trailer.tracking.objectLink ?? 'Nesusietas'}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Aktualumas</Text><StatusBadge status={trailer.tracking.freshness} /></Box>
            </Group>
            <Divider />
            <Group gap="md" grow>
              <Box><Text fz="13px" c="var(--color-text-hint)">Paskutinė vieta</Text><Text fw={500}>{trailer.tracking.lastLocation ?? 'Vieta negauta'}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Matavimo laikas</Text><Text>{formatDateTime(trailer.tracking.lastMeasurementTime)}</Text></Box>
            </Group>
            {trailer.tracking.lastLatitude && (
              <Box><Text fz="13px" c="var(--color-text-hint)">Koordinatės</Text><Text>{trailer.tracking.lastLatitude}, {trailer.tracking.lastLongitude}</Text></Box>
            )}
            {!trailer.reeferUnitNumber && <Text fz="13px" c="var(--color-text-hint)">Šaldymo agregato duomenys: Duomenų nėra</Text>}
          </Stack></Card>
        </Tabs.Panel>

        <Tabs.Panel value="fuel" pt="md">
          <Card radius="sm"><Stack gap="md">
            <Text fw={500}>Kuro operacijos ({trailerFuelTxns.length})</Text>
            {trailerFuelTxns.length === 0 ? <Text c="var(--color-text-hint)">Operacijų nėra.</Text> : (
              <Table>
                <Table.Thead><Table.Tr><Table.Th>Data</Table.Th><Table.Th>Litrai</Table.Th><Table.Th>Rezultatas</Table.Th></Table.Tr></Table.Thead>
                <Table.Tbody>
                  {trailerFuelTxns.map(t => (
                    <Table.Tr key={t.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/kuras/${t.id}`)}>
                      <Table.Td>{formatDate(t.date)}</Table.Td>
                      <Table.Td>{formatLitres(t.litres)}</Table.Td>
                      <Table.Td><StatusBadge status={t.comparisonResult} /></Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            )}
          </Stack></Card>
        </Tabs.Panel>

        <Tabs.Panel value="orders" pt="md">
          <Card radius="sm"><Stack gap="md">
            {trailerOrders.length === 0 ? <Text c="var(--color-text-hint)">Užsakymų nėra.</Text> : (
              <Table>
                <Table.Thead><Table.Tr><Table.Th>Nr.</Table.Th><Table.Th>Klientas</Table.Th><Table.Th>Būsena</Table.Th></Table.Tr></Table.Thead>
                <Table.Tbody>
                  {trailerOrders.map(o => (
                    <Table.Tr key={o.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/uzsakymai/${o.id}`)}>
                      <Table.Td><Text fw={500}>{o.internalNumber}</Text></Table.Td>
                      <Table.Td>{o.clientName}</Table.Td>
                      <Table.Td><StatusBadge status={o.status} /></Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            )}
          </Stack></Card>
        </Tabs.Panel>
      </Tabs>

      <Modal opened={!!editingDoc} onClose={() => setEditingDoc(null)} title="Atnaujinti dokumento galiojimą" size="sm">
        <Stack gap="md">
          <TextInput label="Galioja iki" value={newValidTo} onChange={(e) => setNewValidTo(e.currentTarget.value)} />
          <Group justify="flex-end">
            <Button variant="subtle" onClick={() => setEditingDoc(null)}>Atšaukti</Button>
            <Button onClick={() => { if (id && editingDoc) updateDocMut.mutateAsync({ trailerId: id, docId: editingDoc.docId, validTo: newValidTo }).then(() => setEditingDoc(null)); }}>Išsaugoti</Button>
          </Group>
        </Stack>
      </Modal>
    </Box>
  );
}
