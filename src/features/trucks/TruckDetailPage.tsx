import { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Card, Group, Button, Box, Text, Tabs, Stack, Divider, Alert, Table, TextInput, Modal, Select, NumberInput, Textarea, Switch, Badge } from '@mantine/core';
import { FloppyDisk, X, Pencil, MapPin, Warning, ArrowClockwise } from '@phosphor-icons/react';
import { useGetTruckById, useUpdateTruckDocument, useCreateTruck, useUpdateTruck } from './api/hooks';
import { useGetOrders, useGetFuelTransactions, useGetFuelNormsByModel } from '@/lib/hooks';
import { AddVehicleDocument } from '@/components/common/VehicleDocuments';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge, ActiveBadge } from '@/components/common/StatusBadge';
import { formatDate, formatDateTime, formatLitres } from '@/utils/format';
import { isExpired, isExpiringSoon } from '@/utils/format';
import { notifications } from '@mantine/notifications';

interface Props {
  mode?: 'create' | 'edit';
}

export default function TruckDetailPage({ mode }: Props) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isCreate = mode === 'create' || !id;
  const isEditing = isCreate || searchParams.get('edit') === 'true';

  const { data: truck, isLoading } = useGetTruckById(isCreate ? undefined : id);
  const { data: orders } = useGetOrders();
  const { data: fuelTxns } = useGetFuelTransactions();
  const { data: fuelNormsByModel } = useGetFuelNormsByModel();
  const updateDocMut = useUpdateTruckDocument();
  const createMut = useCreateTruck();
  const updateMut = useUpdateTruck();

  const [editingDoc, setEditingDoc] = useState<{ docId: string; currentValidTo: string } | null>(null);
  const [newValidTo, setNewValidTo] = useState('');

  const [form, setForm] = useState({
    plate: '', vin: '', make: '', model: '', year: new Date().getFullYear(),
    fuelType: 'Dyzelinas', tankCapacity: 0, active: true, notes: '',
    fuelNorm: 30, hasFms: false,
  });

  useEffect(() => {
    if (truck) {
      setForm({
        plate: truck.plate, vin: truck.vin, make: truck.make, model: truck.model,
        year: truck.year, fuelType: truck.fuelType, tankCapacity: truck.tankCapacity ?? 0,
        active: truck.active, notes: truck.notes,
        fuelNorm: truck.fuelNorm ?? 30, hasFms: truck.hasFms ?? false,
      });
    }
  }, [truck]);

  const handleSave = () => {
    if (isCreate) {
      createMut.mutateAsync({ ...form, fuelNormOverride: false } as any).then((t) => navigate(`/vilkikai/${t.id}`));
    } else if (id) {
      const overrideChanged = truck && form.fuelNorm !== truck.fuelNorm;
      updateMut.mutateAsync({ id, data: { ...form, fuelNormOverride: overrideChanged ? true : truck?.fuelNormOverride } }).then(() => navigate(`/vilkikai/${id}`));
    }
  };

  if (isLoading && !isCreate) return <Text c="var(--color-text-hint)">Kraunama...</Text>;

  if (isEditing) {
    return (
      <Box>
        <PageHeader
          title={isCreate ? 'Naujas vilkikas' : `Redaguoti – ${truck?.plate ?? ''}`}
          code="E13"
          showBack
          breadcrumbs={isCreate ? [{ label: 'Vilkikai', href: '/vilkikai' }, { label: 'Naujas' }] : [{ label: 'Vilkikai', href: '/vilkikai' }, { label: truck?.plate ?? '', href: `/vilkikai/${id}` }, { label: 'Redaguoti' }]}
          actions={[
            { label: 'Atšaukti', icon: <X size={16} />, variant: 'tertiary' as const, onClick: () => navigate(isCreate ? '/vilkikai' : `/vilkikai/${id}`) },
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
              <TextInput label="Markė *" value={form.make} onChange={(e) => setForm({ ...form, make: e.currentTarget.value })} error={form.make ? '' : 'Markė privaloma'} />
              <TextInput label="Modelis" value={form.model} onChange={(e) => setForm({ ...form, model: e.currentTarget.value })} />
              <NumberInput label="Metai" value={form.year} onChange={(v) => setForm({ ...form, year: Number(v) ?? new Date().getFullYear() })} />
            </Group>
            <Group gap="md" grow>
              <Select label="Kuro tipas" data={['Dyzelinas', 'Benzinas', 'Dujos']} value={form.fuelType} onChange={(v) => setForm({ ...form, fuelType: v ?? 'Dyzelinas' })} />
              <NumberInput label="Bako talpa (l)" value={form.tankCapacity} onChange={(v) => setForm({ ...form, tankCapacity: Number(v) ?? 0 })} />
              <NumberInput label="Kuro norma (l/100km)" value={form.fuelNorm} onChange={(v) => setForm({ ...form, fuelNorm: Number(v) ?? 30 })} step={0.5} min={0} />
              <Group pb="6px"><Switch label="Turi FMS" checked={form.hasFms} onChange={(e) => setForm({ ...form, hasFms: e.currentTarget.checked })} /></Group>
            </Group>
            <Group gap="md" grow align="flex-end">
              <Textarea label="Pastabos" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.currentTarget.value })} autosize minRows={2} style={{ flex: 1 }} />
              <Group pb="6px"><Switch label="Aktyvus" checked={form.active} onChange={(e) => setForm({ ...form, active: e.currentTarget.checked })} /></Group>
            </Group>
          </Stack>
        </Card>
      </Box>
    );
  }

  if (!truck) return <Text>Vilkikas nerastas</Text>;

  const truckOrders = (orders?.filter(o => o.truckId === id || (o.transportLegs?.some(leg => leg.truckId === id) ?? false)) ?? []).slice().sort((a, b) => (b.receivedDate ?? '').localeCompare(a.receivedDate ?? ''));
  const truckFuelTxns = fuelTxns?.filter(t => t.vehicleId === id) ?? [];
  const currentAssignment = truck.assignments.find(a => !a.end);
  const ta = truck.documents.find(d => d.type === 'Techninė apžiūra');
  const taExpired = ta ? isExpired(ta.validTo) : false;
  const taSoon = ta ? isExpiringSoon(ta.validTo, 30) : false;

  const getModelNorm = (make: string, model: string): number => {
    const match = fuelNormsByModel?.find(n => n.make === make && n.model === model);
    return match?.norm ?? 28;
  };

  return (
    <Box>
      <PageHeader
        title={truck.plate}
        code="E13"
        showBack
        breadcrumbs={[{ label: 'Vilkikai', href: '/vilkikai' }, { label: truck.plate }]}
        actions={[
            { label: 'Redaguoti', icon: <Pencil size={16} />, variant: 'secondary' as const, onClick: () => navigate(`/vilkikai/${id}?edit=true`) },
            ...(truck.fuelNormOverride === true ? [{ label: 'Grąžinti pagal modelį', icon: <ArrowClockwise size={16} />, variant: 'tertiary' as const, onClick: () => {
              if (!id || !truck) return;
              const modelNorm = getModelNorm(truck.make, truck.model);
              updateMut.mutateAsync({ id, data: { fuelNorm: modelNorm, fuelNormOverride: false } }).then(() => {
                notifications.show({ message: `Kuro norma grąžinta pagal modelį: ${modelNorm} l/100km`, color: 'green' });
              });
            }}] : []),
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
          <Box><Text fz="13px" c="var(--color-text-hint)">Markė</Text><Text fw={500}>{truck.make} {truck.model}</Text></Box>
          <Box><Text fz="13px" c="var(--color-text-hint)">Metai</Text><Text>{truck.year}</Text></Box>
          <Box><Text fz="13px" c="var(--color-text-hint)">Kuro tipas</Text><Text>{truck.fuelType}</Text></Box>
          <Box><Text fz="13px" c="var(--color-text-hint)">Bako talpa</Text><Text>{truck.tankCapacity ? `${truck.tankCapacity} l` : '—'}</Text></Box>
          <Box><Text fz="13px" c="var(--color-text-hint)">Būsena</Text><ActiveBadge active={truck.active} /></Box>
          <Box><Text fz="13px" c="var(--color-text-hint)">Kuro norma</Text><Group gap="xs" align="center"><Text>{truck.fuelNorm} l/100km</Text><Badge variant="light" size="sm" radius="xl">{truck.fuelNormOverride ? 'Individuali' : 'Pagal modelį'}</Badge></Group></Box>
          <Box><Text fz="13px" c="var(--color-text-hint)">FMS</Text><Text>{truck.hasFms ? 'Taip' : 'Ne'}</Text></Box>
        </Group>
      </Card>

      <Tabs defaultValue="general">
        <Tabs.List>
          <Tabs.Tab value="general">Bendra</Tabs.Tab>
          <Tabs.Tab value="documents">Dokumentai</Tabs.Tab>
          <Tabs.Tab value="assignments">Priskyrimai</Tabs.Tab>
          <Tabs.Tab value="tracking">Sekimas</Tabs.Tab>
          <Tabs.Tab value="fuel">Kuras ir kortelės</Tabs.Tab>
          <Tabs.Tab value="orders">Užsakymai ir istorija</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="general" pt="md">
          <Card radius="sm"><Stack gap="md">
            <Group gap="md" grow>
              <Box><Text fz="13px" c="var(--color-text-hint)">Valst. nr.</Text><Text fw={500}>{truck.plate}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">VIN</Text><Text>{truck.vin}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Metai</Text><Text>{truck.year}</Text></Box>
            </Group>
            <Group gap="md" grow>
              <Box><Text fz="13px" c="var(--color-text-hint)">Markė / modelis</Text><Text>{truck.make} {truck.model}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Kuro tipas</Text><Text>{truck.fuelType}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Bako talpa</Text><Text>{truck.tankCapacity ? `${truck.tankCapacity} l` : '—'}</Text></Box>
            </Group>
            {truck.notes && <Box><Text fz="13px" c="var(--color-text-hint)">Pastabos</Text><Text>{truck.notes}</Text></Box>}
            <Divider />
            <Group gap="md" grow>
              <Box><Text fz="13px" c="var(--color-text-hint)">Sukurta</Text><Text>{formatDate(truck.createdAt)}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Paskutinis atnaujinimas</Text><Text>{formatDate(truck.updatedAt)}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Duomenų šaltinis</Text><Text>SALŪNĖ sistema</Text></Box>
            </Group>
          </Stack></Card>
        </Tabs.Panel>

        <Tabs.Panel value="documents" pt="md">
          <Card radius="sm"><Stack gap="md">
            <AddVehicleDocument onAdd={document => updateMut.mutateAsync({ id: truck.id, data: { documents: [...truck.documents, document] } })} />
            {truck.documents.map(d => {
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
                      {soon && !expired && <Text fz="13px" c="var(--color-warning)">Greit baigsis</Text>}
                    </Group>
                    {d.assetUrl && <Button component="a" href={d.assetUrl} download={d.fileName ?? undefined} variant="subtle" size="sm">Atsisiųsti priedą</Button>}
                    <Button size="sm" variant="subtle" onClick={() => { setEditingDoc({ docId: d.id, currentValidTo: d.validTo }); setNewValidTo(d.validTo); }}>Atnaujinti galiojimą</Button>
                  </Group>
                </Box>
              );
            })}
          </Stack></Card>
        </Tabs.Panel>

        <Tabs.Panel value="assignments" pt="md">
          <Card radius="sm"><Stack gap="md">
            {currentAssignment && (
              <Box>
                <Text fw={500} mb="xs">Dabartinis priskyrimas</Text>
                <Group gap="md">
                  <Text>Vairuotojas: {currentAssignment.driverName}</Text>
                  <Text>Puspriekabė: {currentAssignment.trailerPlate ?? '—'}</Text>
                  <Text>Užsakymas: <Text component={Link} to={`/uzsakymai/${currentAssignment.orderId}`} c="var(--color-accent)">{currentAssignment.orderNumber}</Text></Text>
                  <Text>{formatDateTime(currentAssignment.start)} – {formatDateTime(currentAssignment.end)}</Text>
                </Group>
              </Box>
            )}
            <Divider />
            <Text fw={500}>Istorija</Text>
            {truck.assignments.filter(a => a.end).length === 0 && !currentAssignment ? (
              <Text c="var(--color-text-hint)">Priskyrimų nėra.</Text>
            ) : (
              truck.assignments.map(a => (
                <Group key={a.id} gap="md">
                  <Text fz="13px">{a.driverName} — {a.orderNumber} — {formatDate(a.start.slice(0, 10))}</Text>
                </Group>
              ))
            )}
          </Stack></Card>
        </Tabs.Panel>

        <Tabs.Panel value="tracking" pt="md">
          <Card radius="sm"><Stack gap="md">
            <Group gap="md" grow>
              <Box><Text fz="13px" c="var(--color-text-hint)">Šaltinis</Text><Text>{truck.tracking.source}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Objekto nuoroda</Text><Text>{truck.tracking.objectLink ?? 'Nesusietas'}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Duomenų aktualumas</Text><StatusBadge status={truck.tracking.freshness} /></Box>
            </Group>
            <Divider />
            <Group gap="md" grow>
              <Box><Text fz="13px" c="var(--color-text-hint)">Paskutinė vieta</Text><Text fw={500}>{truck.tracking.lastLocation ?? 'Vieta negauta'}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Matavimo laikas</Text><Text>{formatDateTime(truck.tracking.lastMeasurementTime)}</Text></Box>
            </Group>
            {truck.tracking.lastLatitude && truck.tracking.lastLongitude && (
              <Box><Text fz="13px" c="var(--color-text-hint)">Koordinatės</Text><Text>{truck.tracking.lastLatitude}, {truck.tracking.lastLongitude}</Text></Box>
            )}
          </Stack></Card>
        </Tabs.Panel>

        <Tabs.Panel value="fuel" pt="md">
          <Card radius="sm"><Stack gap="md">
            <Text fw={500}>Priskirtos kuro kortelės</Text>
            {truck.fuelCardIds.length === 0 ? <Text c="var(--color-text-hint)">Kortelių nėra.</Text> : (
              <Text>Žr. kuro kortelių modulį</Text>
            )}
            <Divider />
            <Text fw={500}>Kuro operacijos ({truckFuelTxns.length})</Text>
            {truckFuelTxns.length === 0 ? <Text c="var(--color-text-hint)">Operacijų nėra.</Text> : (
              <Table>
                <Table.Thead><Table.Tr><Table.Th>Data</Table.Th><Table.Th>Tiekėjas</Table.Th><Table.Th>Litrai</Table.Th><Table.Th>Suma</Table.Th><Table.Th>Rezultatas</Table.Th></Table.Tr></Table.Thead>
                <Table.Tbody>
                  {truckFuelTxns.map(t => (
                    <Table.Tr key={t.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/kuras/${t.id}`)}>
                      <Table.Td>{formatDate(t.date)}</Table.Td>
                      <Table.Td>{t.supplier}</Table.Td>
                      <Table.Td>{formatLitres(t.litres)}</Table.Td>
                      <Table.Td>{t.amount} {t.currency}</Table.Td>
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
            <Text fw={500}>Susiję užsakymai ({truckOrders.length})</Text>
            {truckOrders.length === 0 ? <Text c="var(--color-text-hint)">Užsakymų nėra.</Text> : (
              <Table>
                <Table.Thead><Table.Tr><Table.Th>Nr.</Table.Th><Table.Th>Klientas</Table.Th><Table.Th>Būsena</Table.Th><Table.Th>Data</Table.Th></Table.Tr></Table.Thead>
                <Table.Tbody>
                  {truckOrders.map(o => (
                    <Table.Tr key={o.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/uzsakymai/${o.id}`)}>
                      <Table.Td><Text fw={500}>{o.internalNumber}</Text></Table.Td>
                      <Table.Td>{o.clientName}</Table.Td>
                      <Table.Td><StatusBadge status={o.status} /></Table.Td>
                      <Table.Td>{formatDate(o.receivedDate)}</Table.Td>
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
            <Button onClick={() => { if (id && editingDoc) updateDocMut.mutateAsync({ truckId: id, docId: editingDoc.docId, validTo: newValidTo }).then(() => setEditingDoc(null)); }}>Išsaugoti</Button>
          </Group>
        </Stack>
      </Modal>
    </Box>
  );
}
