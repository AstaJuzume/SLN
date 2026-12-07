import { useState, useRef, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Group, Box, Text, Stack, SimpleGrid, Divider, Alert, NumberInput } from '@mantine/core';
import { FloppyDisk, X, ArrowRight, Paperclip } from '@phosphor-icons/react';
import { useCreateBusinessTrip, useGetBusinessTrips } from './api/hooks';
import { useGetEmployees, useGetOrders, useGetTrucks, useGetTrailers } from '@/lib/hooks';
import { useCurrentUserValue } from '@/features/auth/api/hooks';
import { PageHeader, Card, SectionTitle } from '@/components/ui';
import { TextField, TextAreaField, SelectField, DateTimeField } from '@/components/ui';
import { routePointDateAndCountry } from './order-route-dates';

export default function BusinessTripFormPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const presetEmployeeId = searchParams.get('employeeId');
  const presetOrderId = searchParams.get('orderId');
  const { data: employees } = useGetEmployees();
  const { data: orders } = useGetOrders();
  const { data: trucks } = useGetTrucks();
  const { data: trailers } = useGetTrailers();
  const createMut = useCreateBusinessTrip();

  const presetOrder = orders?.find(o => o.id === presetOrderId);
  const presetEmp = employees?.find(e => e.id === presetEmployeeId) ?? employees?.find(e => e.id === presetOrder?.driverId);
  const currentUser = useCurrentUserValue();
  const { data: existingTrips } = useGetBusinessTrips();

  const nextDocNumber = `KMD-2026-${String(
    Math.max(0, ...(existingTrips ?? []).map(b => parseInt(b.documentNumber.replace('KMD-2026-', '')) || 0)) + 1
  ).padStart(3, '0')}`;

  const presetDepartureDate = presetOrder?.routePoints.find(p => p.type === 'Pakrovimas')?.date;
  const presetReturnDate = presetOrder?.routePoints.find(p => p.type === 'Iškrovimas')?.date;

  const [employeeId, setEmployeeId] = useState(presetEmp?.id ?? '');
  const [departureDate, setDepartureDate] = useState(presetDepartureDate ? `${presetDepartureDate}T00:00` : '');
  const [returnDate, setReturnDate] = useState(presetReturnDate ? `${presetReturnDate}T00:00` : '');
  const [purpose, setPurpose] = useState(presetOrder ? `Krovinių gabenimas pagal užsakymą ${presetOrder.internalNumber}` : '');
  const [countries, setCountries] = useState<string[]>([...new Set(presetOrder?.routePoints.map(p => p.country) ?? [])]);
  const [cities, setCities] = useState([...new Set(presetOrder?.routePoints.map(p => p.city) ?? [])].join(', '));
  const [route, setRoute] = useState([...new Set(presetOrder?.routePoints.map(p => p.city) ?? [])].join(' → '));
  const [truckId, setTruckId] = useState(presetOrder?.truckId ?? '');
  const [trailerId, setTrailerId] = useState(presetOrder?.trailerId ?? '');
  const [perDiemByRoutePoint, setPerDiemByRoutePoint] = useState<Record<string, Record<string, number>>>({});
  const [linkedOrderIds, setLinkedOrderIds] = useState<string[]>(presetOrder ? [presetOrder.id] : []);
  const [notes, setNotes] = useState('');
  const [preparerId, setPreparerId] = useState(currentUser?.id ?? '');
  const [approverId, setApproverId] = useState('');
  const [extraText, setExtraText] = useState('');
  const [attachments, setAttachments] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedEmployee = employees?.find(e => e.id === employeeId);
  const empOrders = orders?.filter(o => o.driverId === employeeId) ?? [];

  const toggleOrder = (orderId: string, checked: boolean) => {
    const newLinkedIds = checked ? [...linkedOrderIds, orderId] : linkedOrderIds.filter(oid => oid !== orderId);
    setLinkedOrderIds(newLinkedIds);
    const linked = orders?.filter(o => newLinkedIds.includes(o.id)) ?? [];
    setCountries([...new Set(linked.flatMap(o => o.routePoints.map(p => p.country)))]);
    setCities([...new Set(linked.flatMap(o => o.routePoints.map(p => p.city)))].join(', '));
    setRoute([...new Set(linked.flatMap(o => o.routePoints.map(p => p.city)))].join(' → '));
  };

  const presetApplied = useRef(false);
  useEffect(() => {
    if (presetApplied.current || (!presetEmp && !presetOrder)) return;
    if (presetOrderId && !presetOrder) return;
    presetApplied.current = true;
    if (presetEmp) setEmployeeId(current => current || presetEmp.id);
    if (!presetOrder) return;
    setLinkedOrderIds(current => current.length ? current : [presetOrder.id]);
    setDepartureDate(current => current || (presetDepartureDate ? `${presetDepartureDate.slice(0, 10)}T00:00` : ''));
    setReturnDate(current => current || (presetReturnDate ? `${presetReturnDate.slice(0, 10)}T00:00` : ''));
    setCountries(current => current.length ? current : [...new Set(presetOrder.routePoints.map(point => point.country).filter(Boolean))]);
    setTruckId(current => current || presetOrder.truckId || '');
    setTrailerId(current => current || presetOrder.trailerId || '');
  }, [presetEmp, presetOrder, presetOrderId, presetDepartureDate, presetReturnDate]);

  const handleSave = (status: 'Juodraštis' | 'Patvirtinta') => {
    const emp = employees?.find(e => e.id === employeeId);
    if (!emp) return;
    const citiesList = cities.split(',').map(c => c.trim()).filter(Boolean);
    createMut.mutateAsync({
      employeeId,
      departureDate: departureDate ? new Date(departureDate).toISOString() : new Date().toISOString(),
      returnDate: returnDate ? new Date(returnDate).toISOString() : new Date().toISOString(),
      purpose,
      countries,
      cities: citiesList,
      route,
      linkedOrderIds,
      perDiemByRoutePoint,
      truckId: truckId || null,
      trailerId: trailerId || null,
      assignmentNotes: notes,
      preparerId,
      approverId: approverId || null,
      extraText,
      status,
    }).then((bt) => navigate(`/komandiruotes/${bt.id}`));
  };

  return (
    <div>
      <PageHeader
        title="Nauja komandiruotė"
        code="E23"
        showBack
        breadcrumbs={[{ label: 'Komandiruotės', href: '/komandiruotes' }, { label: 'Nauja' }]}
        actions={[
          { label: 'Atšaukti', icon: <X size={16} />, variant: 'tertiary', onClick: () => navigate('/komandiruotes') },
          { label: 'Išsaugoti juodraštį', icon: <FloppyDisk size={16} />, variant: 'secondary', onClick: () => handleSave('Juodraštis') },
          { label: 'Patvirtinti', icon: <ArrowRight size={16} />, variant: 'primary', onClick: () => handleSave('Patvirtinta') },
        ]}
      />
      <Stack gap={24}>
        <div>
          <Card>
            <Stack gap={24}>
              <div>
                <SectionTitle>Darbuotojas</SectionTitle>
                <SimpleGrid cols={{ base: 1, md: 3 }} spacing={16}>
                  <SelectField label="Darbuotojas" required value={employeeId || null} onChange={(v) => setEmployeeId(v ?? '')} data={employees?.filter(e => e.active).map(e => ({ value: e.id, label: `${e.firstName} ${e.lastName} (${e.position})` })) ?? []} searchable />
                  <TextField label="Pareigos" value={selectedEmployee?.position ?? ''} onChange={() => {}} />
                  <TextField label="Dokumento nr." value={nextDocNumber} onChange={() => {}} />
                </SimpleGrid>
              </div>
            </Stack>
          </Card>
        </div>

        <div>
          <Card>
            <Stack gap={24}>
              <div>
                <SectionTitle>Laikotarpis</SectionTitle>
                <SimpleGrid cols={{ base: 1, md: 2 }} spacing={16}>
                  <DateTimeField label="Išvykimas" value={departureDate || null} onChange={(v) => setDepartureDate(v ?? '')} />
                  <DateTimeField label="Grįžimas" value={returnDate || null} onChange={(v) => setReturnDate(v ?? '')} />
                </SimpleGrid>
              </div>
            </Stack>
          </Card>
        </div>

        <div>
          <Card>
            <Stack gap={24}>
              <div>
                <SectionTitle>Tikslas ir maršrutas</SectionTitle>
                <SimpleGrid cols={{ base: 1 }} spacing={16}>
                  <TextField label="Tikslas" value={purpose} onChange={setPurpose} />
                </SimpleGrid>
                <SimpleGrid cols={{ base: 1, md: 2 }} spacing={16} mt={16}>
                  <SelectField label="Šalys" value={countries.length > 0 ? countries[0] : null} onChange={(v) => setCountries(v ? [v] : [])} data={['Lietuva', 'Vokietija', 'Švedija', 'Lenkija', 'Estija', 'Latvija', 'Suomija', 'Čekija', 'Nyderlandai']} />
                  <TextField label="Miestai" value={cities} onChange={setCities} />
                </SimpleGrid>
                <SimpleGrid cols={{ base: 1 }} spacing={16} mt={16}>
                  <TextField label="Maršrutas" value={route} onChange={setRoute} />
                </SimpleGrid>
              </div>
              <div>
                <Text fz="15px" fw={400} c="var(--color-text-secondary)" mb="xs">Susieti užsakymai</Text>
                {!employeeId ? (
                  <Text c="var(--color-text-hint)">Pasirinkite darbuotoją</Text>
                ) : empOrders.length === 0 ? (
                  <Text c="var(--color-text-hint)">Šio darbuotojo užsakymų nėra.</Text>
                ) : (
                  <Box style={{ border: '1px solid var(--color-border)', borderRadius: 8, overflow: 'hidden' }}>
                    <Group gap="sm" style={{ padding: '8px 12px', backgroundColor: 'var(--color-row-hover)', borderBottom: '1px solid var(--color-border)' }}>
                      <Box style={{ width: 24 }} />
                      <Text fz="13px" c="var(--color-text-hint)" style={{ flex: 1 }}>Užsakymo nr.</Text>
                      <Text fz="13px" c="var(--color-text-hint)" style={{ flex: 1.5 }}>Maršrutas</Text>
                      <Text fz="13px" c="var(--color-text-hint)" style={{ flex: 3 }}>Pakrovimo ir iškrovimo taškai</Text>
                    </Group>
                    {empOrders.map(o => {
                      const loading = o.routePoints.find(p => p.type === 'Pakrovimas');
                      const unloading = o.routePoints.find(p => p.type === 'Iškrovimas');
                      const routeStr = `${loading?.city ?? '—'} → ${unloading?.city ?? '—'}`;
                      return (
                        <Group key={o.id} gap="sm" style={{ padding: '8px 12px', borderBottom: '1px solid var(--color-border)' }}>
                          <input type="checkbox" aria-label={`Pridėti užsakymą ${o.internalNumber}`} checked={linkedOrderIds.includes(o.id)} onChange={(e) => toggleOrder(o.id, e.currentTarget.checked)} style={{ width: 16, height: 16 }} />
                          <Text fz="13px" style={{ flex: 1 }}>{o.internalNumber}</Text>
                          <Text fz="13px" style={{ flex: 1.5 }}>{routeStr}</Text>
                          <Stack gap="xs" style={{ flex: 3 }}>
                            {o.routePoints.length === 0 && <Text size="sm" c="dimmed">Maršruto taškų nėra.</Text>}
                            {o.routePoints.map((point, index) => (
                              <Group key={point.id} gap="xs" justify="space-between">
                                <Text size="sm">{index + 1}. {point.type} · {routePointDateAndCountry(point)}</Text>
                                <NumberInput label="Dienpinigiai (€)" aria-label={`Dienpinigiai ${o.internalNumber}, ${index + 1}. ${point.type}`}
                                  w={125} min={0} decimalScale={2} disabled={!linkedOrderIds.includes(o.id)}
                                  value={perDiemByRoutePoint[o.id]?.[point.id] ?? ''}
                                  onChange={value => setPerDiemByRoutePoint(current => ({
                                    ...current,
                                    [o.id]: { ...current[o.id], [point.id]: typeof value === 'number' ? value : 0 },
                                  }))} />
                              </Group>
                            ))}
                          </Stack>
                        </Group>
                      );
                    })}
                  </Box>
                )}
              </div>
            </Stack>
          </Card>
        </div>

        <div>
          <Card>
            <Stack gap={24}>
              <div>
                <SectionTitle>Transportas</SectionTitle>
                <SimpleGrid cols={{ base: 1, md: 2 }} spacing={16}>
                  <SelectField label="Vilkikas" value={truckId || null} onChange={(v) => setTruckId(v ?? '')} data={trucks?.filter(t => t.active).map(t => ({ value: t.id, label: t.plate })) ?? []} searchable clearable />
                  <SelectField label="Puspriekabė" value={trailerId || null} onChange={(v) => setTrailerId(v ?? '')} data={trailers?.filter(t => t.active).map(t => ({ value: t.id, label: t.plate })) ?? []} searchable clearable />
                </SimpleGrid>
              </div>
            </Stack>
          </Card>
        </div>

        <div>
          <Card>
            <Stack gap={24}>
              <div>
                <SectionTitle>Papildoma informacija</SectionTitle>
                <TextAreaField label="Pastabos" value={notes} onChange={setNotes} minRows={2} />
                <SimpleGrid cols={{ base: 1, md: 2 }} spacing={16} mt={16}>
                  <SelectField label="Rengia" value={preparerId || null} onChange={(v) => setPreparerId(v ?? '')} data={employees?.map(e => ({ value: e.id, label: `${e.firstName} ${e.lastName}` })) ?? []} searchable />
                  <SelectField label="Tvirtina" value={approverId || null} onChange={(v) => setApproverId(v ?? '')} data={employees?.map(e => ({ value: e.id, label: `${e.firstName} ${e.lastName}` })) ?? []} searchable clearable />
                </SimpleGrid>
                <SimpleGrid cols={{ base: 1 }} spacing={16} mt={16}>
                  <TextField label="Papildomas tekstas" value={extraText} onChange={setExtraText} />
                </SimpleGrid>
              </div>
              <div>
                <Text fz="15px" fw={400} c="var(--color-text-secondary)" mb="xs">Priedai</Text>
                <Box
                  style={{ border: '1px dashed var(--color-border)', borderRadius: 8, padding: '24px 16px', textAlign: 'center', cursor: 'pointer' }}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Stack gap={4} align="center">
                    <Paperclip size={20} color="var(--color-text-hint)" />
                    <Text fz="13px" c="var(--color-text-hint)">Vilkite failus čia arba spustelėkite pridėti</Text>
                  </Stack>
                </Box>
                <input type="file" multiple ref={fileInputRef} style={{ display: 'none' }} onChange={(e) => {
                  const files = Array.from(e.currentTarget.files ?? []).map(f => f.name);
                  setAttachments([...attachments, ...files]);
                }} />
                {attachments.length > 0 && (
                  <Stack gap="xs" mt="xs">
                    {attachments.map((name, i) => (
                      <Group key={i} gap="sm">
                        <Paperclip size={14} color="var(--color-text-secondary)" />
                        <Text fz="13px">{name}</Text>
                      </Group>
                    ))}
                  </Stack>
                )}
              </div>
            </Stack>
          </Card>
        </div>

        <Alert color="blue" variant="light">
          Komandiruotės dokumento pakeitimai nekeičia automatiškai susijusių užsakymų. Dienpinigių tarifai ir darbo laiko apskaita neapima šio prototipo.
        </Alert>
      </Stack>
    </div>
  );
}
