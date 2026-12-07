import { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Card, Group, Button, Box, Text, Tabs, Stack, Divider, Alert, Table, Modal, TextInput, Badge, Select, Textarea, Switch, NumberInput, MultiSelect } from '@mantine/core';
import { FloppyDisk, X, Pencil, AirplaneTilt, Warning, Archive, Plus, PaperPlaneTilt } from '@phosphor-icons/react';
import { useGetEmployeeById, useUpdateEmployeeDocument, useCreateEmployee, useUpdateEmployee, useArchiveEmployee } from './api/hooks';
import { useSendTestMessage } from '@/features/orders/api/hooks';
import { fuelCardAssignment } from '@/features/fuel-cards/fuel-card-assignment';
import { useGetFuelCards } from '@/features/fuel-cards/api/hooks';
import { useGetOrders, useGetBusinessTrips } from '@/lib/hooks';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge, ActiveBadge } from '@/components/common/StatusBadge';
import { formatDate, formatDateTime, isExpired, isExpiringSoon } from '@/utils/format';

interface Props {
  mode?: 'create' | 'edit';
}

export default function EmployeeDetailPage({ mode }: Props) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isCreate = mode === 'create' || !id;
  const { data: emp, isLoading } = useGetEmployeeById(isCreate ? undefined : id);
  const { data: orders } = useGetOrders();
  const { data: fuelCards } = useGetFuelCards();
  const { data: trips } = useGetBusinessTrips();
  const updateDocMut = useUpdateEmployeeDocument();
  const createMut = useCreateEmployee();
  const updateMut = useUpdateEmployee();
  const archiveMut = useArchiveEmployee();
  const sendTestMut = useSendTestMessage();

  const isEditing = isCreate || searchParams.get('edit') === 'true';
  const [editingDoc, setEditingDoc] = useState<{ docId: string; currentValidTo: string } | null>(null);
  const [newValidTo, setNewValidTo] = useState('');
  const [addingDoc, setAddingDoc] = useState(false);
  const [newDoc, setNewDoc] = useState({ type: '', number: '', validFrom: '', validTo: '', fileName: '', responsiblePerson: '' });

  const [form, setForm] = useState({
    firstName: '', lastName: '', employeeCode: '', position: 'Vairuotojas', phone: '', email: '',
    employmentStart: '', employmentEnd: '', active: true,
    driverLicenceNumber: '', licenceCategories: [] as string[], licenceExpiry: '',
    documents: [] as any[], assignments: [] as any[], businessTripIds: [] as string[],
    channel: null as string | null, channelStatus: 'Neprijungtas' as 'Prijungtas' | 'Neprijungtas',
  });

  useEffect(() => {
    if (emp) {
      setForm({
        firstName: emp.firstName, lastName: emp.lastName, employeeCode: emp.employeeCode,
        position: emp.position, phone: emp.phone, email: emp.email,
        employmentStart: emp.employmentStart, employmentEnd: emp.employmentEnd ?? '',
        active: emp.active,
        driverLicenceNumber: emp.driverLicenceNumber ?? '', licenceCategories: emp.licenceCategories,
        licenceExpiry: emp.licenceExpiry ?? '',
        documents: emp.documents, assignments: emp.assignments, businessTripIds: emp.businessTripIds,
        channel: emp.channel, channelStatus: emp.channelStatus,
      });
    }
  }, [emp]);

  const handleSave = () => {
    const payload = {
      ...form,
      employmentEnd: form.employmentEnd || null,
      driverLicenceNumber: form.driverLicenceNumber || null,
      licenceExpiry: form.licenceExpiry || null,
    };
    if (isCreate) {
      createMut.mutateAsync(payload as any).then((e) => navigate(`/personalas/${e.id}`));
    } else if (id) {
      updateMut.mutateAsync({ id, data: payload as any }).then(() => navigate(`/personalas/${id}`));
    }
  };

  if (isLoading && !isCreate) {
    return <Text c="var(--color-text-hint)">Kraunama...</Text>;
  }

  if (isEditing) {
    return (
      <Box>
        <PageHeader
          title={isCreate ? 'Naujas darbuotojas' : `Redaguoti – ${emp?.firstName ?? ''} ${emp?.lastName ?? ''}`}
          code="E18"
          showBack
          breadcrumbs={isCreate ? [{ label: 'Personalas', href: '/personalas' }, { label: 'Naujas' }] : [{ label: 'Personalas', href: '/personalas' }, { label: `${emp?.firstName} ${emp?.lastName}`, href: `/personalas/${id}` }, { label: 'Redaguoti' }]}
          actions={[
            { label: 'Atšaukti', icon: <X size={16} />, variant: 'tertiary' as const, onClick: () => navigate(isCreate ? '/personalas' : `/personalas/${id}`) },
            { label: 'Išsaugoti', icon: <FloppyDisk size={16} />, variant: 'primary' as const, onClick: handleSave },
          ]}
        />
        <Card radius="sm" style={{ backgroundColor: 'var(--color-surface)' }}>
          <Stack gap="md">
            <Text fz="16px" fw={500}>Bendra informacija</Text>
            <Group gap="md" grow>
              <TextInput label="Vardas *" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.currentTarget.value })} error={form.firstName ? '' : 'Vardas privalomas'} />
              <TextInput label="Pavardė *" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.currentTarget.value })} error={form.lastName ? '' : 'Pavardė privaloma'} />
              <TextInput label="Kodas *" value={form.employeeCode} onChange={(e) => setForm({ ...form, employeeCode: e.currentTarget.value })} error={form.employeeCode ? '' : 'Kodas privalomas'} />
            </Group>
            <Group gap="md" grow>
              <Select label="Pareigos" data={['Vairuotojas', 'Vadybininkas', 'Vadybininkė', 'Mechanikas', 'Sandėlininkas']} value={form.position} onChange={(v) => setForm({ ...form, position: v ?? 'Vairuotojas' })} />
              <TextInput label="Telefonas" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.currentTarget.value })} />
              <TextInput label="El. paštas" value={form.email} onChange={(e) => setForm({ ...form, email: e.currentTarget.value })} />
            </Group>
            <Group gap="md" grow>
              <TextInput label="Įdarbinimo pradžia" value={form.employmentStart} onChange={(e) => setForm({ ...form, employmentStart: e.currentTarget.value })} />
              <TextInput label="Įdarbinimo pabaiga" value={form.employmentEnd} onChange={(e) => setForm({ ...form, employmentEnd: e.currentTarget.value })} />
              <Group align="flex-end" pb="6px">
                <Switch label="Aktyvus" checked={form.active} onChange={(e) => setForm({ ...form, active: e.currentTarget.checked })} />
              </Group>
            </Group>
            {form.position === 'Vairuotojas' && (
              <>
                <Divider />
                <Text fz="16px" fw={500}>Vairuotojo duomenys</Text>
                <Group gap="md" grow>
                  <TextInput label="Pažymėjimo nr." value={form.driverLicenceNumber} onChange={(e) => setForm({ ...form, driverLicenceNumber: e.currentTarget.value })} />
                  <MultiSelect label="Kategorijos" data={['B', 'C', 'CE', 'D']} value={form.licenceCategories} onChange={(v) => setForm({ ...form, licenceCategories: v })} clearable searchable />
                  <TextInput label="Galioja iki" value={form.licenceExpiry} onChange={(e) => setForm({ ...form, licenceExpiry: e.currentTarget.value })} />
                </Group>
              </>
            )}
          </Stack>
        </Card>
      </Box>
    );
  }

  if (!emp) return <Text>Darbuotojas nerastas</Text>;

  const empOrders = orders?.filter(o => o.driverId === id) ?? [];
  const empTrips = trips?.filter(t => t.employeeId === id) ?? [];
  const employeeCards = (fuelCards ?? []).filter(card => fuelCardAssignment(card)?.responsibleEmployeeId === emp.id);
  const hasExpiringDoc = emp.documents.some(d => isExpired(d.validTo) || isExpiringSoon(d.validTo, 30));

  return (
    <Box>
      <PageHeader
        title={`${emp.firstName} ${emp.lastName}`}
        code="E18"
        showBack
        breadcrumbs={[{ label: 'Personalas', href: '/personalas' }, { label: `${emp.firstName} ${emp.lastName}` }]}
        actions={[
            { label: 'Redaguoti', icon: <Pencil size={16} />, variant: 'secondary' as const, onClick: () => navigate(`/personalas/${id}?edit=true`) },
            { label: 'Parengti komandiruotę', icon: <AirplaneTilt size={16} />, variant: 'primary' as const, onClick: () => navigate(`/komandiruotes/nauja?employeeId=${emp.id}`) },
            { label: 'Archyvuoti', icon: <Archive size={16} />, variant: 'danger' as const, onClick: () => id && archiveMut.mutateAsync(id).then(() => navigate('/personalas')) },
          ]}
      />
      {hasExpiringDoc && (
        <Alert icon={<Warning size={16} />} color="orange" variant="light" mb="md">
          Kai kurių dokumentų galiojimo terminas baigiasi arba jau pasibaigęs. Žr. „Dokumentai“ skeltyje.
        </Alert>
      )}

      <Card radius="sm" mb="md" style={{ backgroundColor: 'var(--color-surface)' }}>
        <Group gap="xl">
          <Box><Text fz="13px" c="var(--color-text-hint)">Pareigos</Text><Text fw={500}>{emp.position}</Text></Box>
          <Box><Text fz="13px" c="var(--color-text-hint)">Kodas</Text><Text>{emp.employeeCode}</Text></Box>
          <Box><Text fz="13px" c="var(--color-text-hint)">Būsena</Text><ActiveBadge active={emp.active} /></Box>
          <Box><Text fz="13px" c="var(--color-text-hint)">Telefonas</Text><Text>{emp.phone}</Text></Box>
        </Group>
      </Card>

      <Tabs defaultValue="general">
        <Tabs.List>
          <Tabs.Tab value="general">Bendra</Tabs.Tab>
          <Tabs.Tab value="driver">Vairuotojo duomenys</Tabs.Tab>
          <Tabs.Tab value="documents">Dokumentai</Tabs.Tab>
          <Tabs.Tab value="fuel-cards">Kuro kortelės</Tabs.Tab>
          <Tabs.Tab value="assignments">Priskyrimai</Tabs.Tab>
          <Tabs.Tab value="trips">Komandiruotės</Tabs.Tab>
          <Tabs.Tab value="orders">Užsakymai ir istorija</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="general" pt="md">
          <Card radius="sm"><Stack gap="md">
            <Group gap="md" grow>
              <Box><Text fz="13px" c="var(--color-text-hint)">Vardas</Text><Text fw={500}>{emp.firstName}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Pavardė</Text><Text fw={500}>{emp.lastName}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Kodas</Text><Text>{emp.employeeCode}</Text></Box>
            </Group>
            <Group gap="md" grow>
              <Box><Text fz="13px" c="var(--color-text-hint)">Pareigos</Text><Text>{emp.position}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">El. paštas</Text><Text>{emp.email}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Telefonas</Text><Text>{emp.phone}</Text></Box>
            </Group>
            <Group gap="md" grow>
              <Box><Text fz="13px" c="var(--color-text-hint)">Įdarbinimo pradžia</Text><Text>{formatDate(emp.employmentStart)}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Įdarbinimo pabaiga</Text><Text>{formatDate(emp.employmentEnd)}</Text></Box>
            </Group>
            <Divider />
            <Group gap="md" grow>
              <Box><Text fz="13px" c="var(--color-text-hint)">Sukurta</Text><Text>{formatDate(emp.createdAt)}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Paskutinis atnaujinimas</Text><Text>{formatDate(emp.updatedAt)}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Duomenų šaltinis</Text><Text>SALŪNĖ sistema</Text></Box>
            </Group>
          </Stack></Card>
        </Tabs.Panel>

        <Tabs.Panel value="driver" pt="md">
          {emp.position === 'Vairuotojas' ? (
            <Card radius="sm"><Stack gap="md">
              <Group gap="md" grow>
                <Box><Text fz="13px" c="var(--color-text-hint)">Pažymėjimo nr.</Text><Text>{emp.driverLicenceNumber || '—'}</Text></Box>
                <Box>
                  <Text fz="13px" c="var(--color-text-hint)">Kategorijos</Text>
                  <Group gap="xs" mt={4}>
                    {emp.licenceCategories.length > 0
                      ? emp.licenceCategories.map(c => <Badge key={c} variant="light" size="lg">{c}</Badge>)
                      : <Text c="var(--color-text-hint)">—</Text>}
                  </Group>
                </Box>
                <Box>
                  <Text fz="13px" c="var(--color-text-hint)">Galioja iki</Text>
                  <Text c={isExpired(emp.licenceExpiry ?? '') ? 'var(--color-error)' : isExpiringSoon(emp.licenceExpiry ?? '', 30) ? 'var(--color-warning)' : undefined}>
                    {formatDate(emp.licenceExpiry)}
                  </Text>
                </Box>
              </Group>
            </Stack></Card>
          ) : (
            <Card radius="sm"><Text c="var(--color-text-hint)">Ši skiltis taikoma tik vairuotojams.</Text></Card>
          )}
          {emp.position === 'Vairuotojas' && (
            <Card radius="sm"><Stack gap="md">
              <Text fw={500} fz="16px">Ryšys su vairuotoju</Text>
              <Group gap="md" grow>
                <Box><Text fz="13px" c="var(--color-text-hint)">Pageidaujamas kanalas</Text><Text>{emp.channel ?? '—'}</Text></Box>
                <Box><Text fz="13px" c="var(--color-text-hint)">Kanalo būsena</Text><StatusBadge status={emp.channelStatus} /></Box>
                <Box><Text fz="13px" c="var(--color-text-hint)">Telefonas</Text><Text>{emp.phone}</Text></Box>
              </Group>
              {emp.channelStatus === 'Neprijungtas' && (
                <Alert icon={<Warning size={16} />} color="orange" variant="light">
                  Vairuotojas neprijungęs {emp.channel ?? 'pranešimo'} kanalo. Bandomosios žinutės siuntimas gali nesuveikti.
                </Alert>
              )}
              <Group>
                <Button variant="outline" size="sm" leftSection={<PaperPlaneTilt size={16} />} loading={sendTestMut.isPending} onClick={() => sendTestMut.mutateAsync(emp.id)} styles={{ root: { height: 36 } }}>
                  Siųsti bandomąją žinutę
                </Button>
              </Group>
            </Stack></Card>
          )}
        </Tabs.Panel>

        <Tabs.Panel value="fuel-cards" pt="md">
          <Card radius="sm"><Stack>
            {employeeCards.map(card => (
              <Group key={card.id}><Text fw={500}>{card.cardIdentifier}</Text><Text>{card.supplier}</Text><Text c="dimmed">{card.maskedNumber}</Text></Group>
            ))}
            {!employeeCards.length && <Text c="dimmed">Priskirtų kuro kortelių nėra.</Text>}
            <Button component={Link} to="/kuro-kortes" variant="light" w="fit-content">Tvarkyti kuro korteles</Button>
          </Stack></Card>
        </Tabs.Panel>
        <Tabs.Panel value="documents" pt="md">
          <Card radius="sm"><Stack gap="md">
            <Group justify="space-between">
              <Text fw={500}>Dokumentai</Text>
              <Button size="sm" variant="light" leftSection={<Plus size={14} />} onClick={() => setAddingDoc(true)}>Pridėti dokumentą</Button>
            </Group>
            {emp.documents.length === 0 ? <Text c="var(--color-text-hint)">Dokumentų nėra.</Text> : (
              <Table>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Tipas</Table.Th>
                    <Table.Th>Numeris</Table.Th>
                    <Table.Th>Galioja nuo</Table.Th>
                    <Table.Th>Galioja iki</Table.Th>
                    <Table.Th>Failas</Table.Th>
                    <Table.Th>Atsakingas asmuo</Table.Th>
                    <Table.Th></Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {emp.documents.map(d => {
                    const expired = isExpired(d.validTo);
                    const soon = isExpiringSoon(d.validTo, 30);
                    return (
                      <Table.Tr key={d.id}>
                        <Table.Td><Text fw={500}>{d.type}</Text></Table.Td>
                        <Table.Td>{d.number}</Table.Td>
                        <Table.Td>{formatDate(d.validFrom)}</Table.Td>
                        <Table.Td>
                          <Text c={expired ? 'var(--color-error)' : soon ? 'var(--color-warning)' : undefined}>
                            {formatDate(d.validTo)}
                          </Text>
                          {expired && <Badge color="red" variant="light" size="sm" ml={4}>Pasibaigė</Badge>}
                          {soon && !expired && <Badge color="orange" variant="light" size="sm" ml={4}>Greit baigsis</Badge>}
                        </Table.Td>
                        <Table.Td>{d.fileName ? <Text fz="13px">{d.fileName}</Text> : <Text c="var(--color-text-hint)">—</Text>}</Table.Td>
                        <Table.Td>{d.responsiblePerson}</Table.Td>
                        <Table.Td>
                          <Button size="xs" variant="subtle" onClick={() => { setEditingDoc({ docId: d.id, currentValidTo: d.validTo }); setNewValidTo(d.validTo); }}>Atnaujinti</Button>
                        </Table.Td>
                      </Table.Tr>
                    );
                  })}
                </Table.Tbody>
              </Table>
            )}
          </Stack></Card>
        </Tabs.Panel>

        <Tabs.Panel value="assignments" pt="md">
          <Card radius="sm"><Stack gap="md">
            {emp.assignments.length === 0 ? <Text c="var(--color-text-hint)">Priskyrimų nėra.</Text> :
              emp.assignments.map(a => (
                <Group key={a.id} gap="md">
                  <Text fz="13px">{a.truckPlate} — {a.orderNumber ? <Link to={`/uzsakymai/${a.orderId ?? ''}`} style={{ color: 'var(--color-accent)', textDecoration: 'none' }}>{a.orderNumber}</Link> : ''} — {formatDate(a.start.slice(0, 10))}</Text>
                </Group>
              ))
            }
          </Stack></Card>
        </Tabs.Panel>

        <Tabs.Panel value="trips" pt="md">
          <Card radius="sm"><Stack gap="md">
            {empTrips.length === 0 ? <Text c="var(--color-text-hint)">Komandiruočių nėra.</Text> : (
              <Table>
                <Table.Thead><Table.Tr><Table.Th>Nr.</Table.Th><Table.Th>Išvykimas</Table.Th><Table.Th>Grįžimas</Table.Th><Table.Th>Būsena</Table.Th></Table.Tr></Table.Thead>
                <Table.Tbody>
                  {empTrips.map(t => (
                    <Table.Tr key={t.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/komandiruotes/${t.id}`)}>
                      <Table.Td><Text fw={500}>{t.documentNumber}</Text></Table.Td>
                      <Table.Td>{formatDate(t.departureDate)}</Table.Td>
                      <Table.Td>{formatDate(t.returnDate)}</Table.Td>
                      <Table.Td><StatusBadge status={t.status} /></Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            )}
          </Stack></Card>
        </Tabs.Panel>

        <Tabs.Panel value="orders" pt="md">
          <Card radius="sm"><Stack gap="md">
            {empOrders.length === 0 ? <Text c="var(--color-text-hint)">Užsakymų nėra.</Text> : (
              <Table>
                <Table.Thead><Table.Tr><Table.Th>Nr.</Table.Th><Table.Th>Klientas</Table.Th><Table.Th>Būsena</Table.Th><Table.Th>Data</Table.Th></Table.Tr></Table.Thead>
                <Table.Tbody>
                  {empOrders.map(o => (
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
            <Button onClick={() => { if (id && editingDoc) updateDocMut.mutateAsync({ employeeId: id, docId: editingDoc.docId, validTo: newValidTo }).then(() => setEditingDoc(null)); }}>Išsaugoti</Button>
          </Group>
        </Stack>
      </Modal>

      <Modal opened={addingDoc} onClose={() => setAddingDoc(false)} title="Pridėti dokumentą" size="md">
        <Stack gap="md">
          <Group gap="md" grow>
            <TextInput label="Tipas" placeholder="Pvz. Vairuotojo pažymėjimas" value={newDoc.type} onChange={(e) => setNewDoc({ ...newDoc, type: e.currentTarget.value })} />
            <TextInput label="Numeris" value={newDoc.number} onChange={(e) => setNewDoc({ ...newDoc, number: e.currentTarget.value })} />
          </Group>
          <Group gap="md" grow>
            <TextInput label="Galioja nuo" type="date" value={newDoc.validFrom} onInput={(e) => setNewDoc({ ...newDoc, validFrom: e.currentTarget.value })} />
            <TextInput label="Galioja iki" type="date" value={newDoc.validTo} onInput={(e) => setNewDoc({ ...newDoc, validTo: e.currentTarget.value })} />
          </Group>
          <TextInput label="Failo pavadinimas" value={newDoc.fileName} onChange={(e) => setNewDoc({ ...newDoc, fileName: e.currentTarget.value })} />
          <TextInput label="Atsakingas asmuo" value={newDoc.responsiblePerson} onChange={(e) => setNewDoc({ ...newDoc, responsiblePerson: e.currentTarget.value })} />
          <Group justify="flex-end">
            <Button variant="subtle" onClick={() => setAddingDoc(false)}>Atšaukti</Button>
            <Button disabled={!newDoc.type.trim() || !newDoc.validTo || Boolean(newDoc.validFrom && newDoc.validFrom > newDoc.validTo)} loading={updateMut.isPending} onClick={() => {
              if (!id) return;
              updateMut.mutate({ id, data: { documents: [...emp.documents, { ...newDoc, id: crypto.randomUUID() }] } }, { onSuccess: () => {
                setAddingDoc(false);
                setNewDoc({ type: '', number: '', validFrom: '', validTo: '', fileName: '', responsiblePerson: '' });
              } });
            }}>Išsaugoti</Button>
          </Group>
        </Stack>
      </Modal>
    </Box>
  );
}
