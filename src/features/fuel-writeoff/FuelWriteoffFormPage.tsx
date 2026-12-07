import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Group, Box, Text, Stack, SimpleGrid, Divider, Alert, Table, ThemeIcon } from '@mantine/core';
import { FloppyDisk, X, ArrowRight, Check, Warning } from '@phosphor-icons/react';
import { useCreateFuelWriteoff } from './api/hooks';
import { useGetTrucks, useGetTrailers, useGetFuelTransactions, useGetEmployees } from '@/lib/hooks';
import { PageHeader, Card, SectionTitle } from '@/components/ui';
import { TextField, TextAreaField, SelectField, NumberField, DateField } from '@/components/ui';
import { formatDate, formatLitres } from '@/utils/format';

export default function FuelWriteoffFormPage() {
  const navigate = useNavigate();
  const { data: trucks } = useGetTrucks();
  const { data: trailers } = useGetTrailers();
  const { data: fuelTxns } = useGetFuelTransactions();
  const { data: employees } = useGetEmployees();
  const createMut = useCreateFuelWriteoff();

  const [periodStart, setPeriodStart] = useState('2026-10-01');
  const [periodEnd, setPeriodEnd] = useState('2026-10-31');
  const [vehicleType, setVehicleType] = useState<'Vilkikas' | 'Puspriekabė'>('Vilkikas');
  const [vehicleId, setVehicleId] = useState('');
  const [fuelProduct, setFuelProduct] = useState('Dyzelinas');
  const [method, setMethod] = useState('Nuolatinis matavimas');
  const [openingBalance, setOpeningBalance] = useState<number | null>(null);
  const [openingDate, setOpeningDate] = useState('2026-10-01');
  const [openingSource, setOpeningSource] = useState('Rankinis įvedimas');
  const [openingExplanation, setOpeningExplanation] = useState('');
  const [closingBalance, setClosingBalance] = useState<number | null>(null);
  const [closingDate, setClosingDate] = useState('2026-10-31');
  const [closingSource, setClosingSource] = useState('Rankinis įvedimas');
  const [closingExplanation, setClosingExplanation] = useState('');
  const [notes, setNotes] = useState('');
  const [preparerId, setPreparerId] = useState('');
  const [approverId, setApproverId] = useState<string | null>(null);

  const vehicles = vehicleType === 'Vilkikas' ? trucks : trailers;
  const linkedTxns = fuelTxns?.filter(t => t.vehicleId === vehicleId && t.date >= periodStart && t.date <= periodEnd) ?? [];
  const fuelReceived = linkedTxns.reduce((s, t) => s + t.litres, 0);
  const canCalculate = openingBalance !== null && closingBalance !== null && !!vehicleId;
  const writeoffQty = canCalculate ? openingBalance! + fuelReceived - closingBalance! : null;

  const completeness: { ok: boolean; reasons: string[] } = (() => {
    const reasons: string[] = [];
    if (!vehicleId) reasons.push('Nepasirinktas transportas');
    if (openingBalance === null) reasons.push('Trūksta pradžios likučio');
    if (closingBalance === null) reasons.push('Trūksta pabaigos likučio');
    if (openingSource === 'Rankinis įvedimas' && !openingExplanation) reasons.push('Trūksta pradžios likučio paaiškinimo');
    if (closingSource === 'Rankinis įvedimas' && !closingExplanation) reasons.push('Trūksta pabaigos likučio paaiškinimo');
    return { ok: reasons.length === 0, reasons };
  })();

  const employeeOptions = employees?.map(e => ({ value: e.id, label: `${e.firstName} ${e.lastName} — ${e.position}` })) ?? [];
  const fmtQty = (v: number | null) => (v === null ? '—' : formatLitres(v));

  const handleSave = (status: 'Juodraštis' | 'Patvirtinta') => {
    const preparer = employees?.find(e => e.id === preparerId);
    const approver = employees?.find(e => e.id === approverId);
    createMut.mutateAsync({
      periodStart,
      periodEnd,
      vehicleId,
      vehicleType,
      fuelProduct,
      method,
      openingBalance,
      openingBalanceDate: openingDate || null,
      openingBalanceSource: openingSource,
      openingBalanceExplanation: openingExplanation,
      closingBalance,
      closingBalanceDate: closingDate || null,
      closingBalanceSource: closingSource,
      closingBalanceExplanation: closingExplanation,
      fuelReceived,
      notes,
      preparerId,
      preparerName: preparer ? `${preparer.firstName} ${preparer.lastName}` : '',
      approverId,
      approverName: approver ? `${approver.firstName} ${approver.lastName}` : null,
      transactionRows: linkedTxns.map(t => ({ id: t.id, date: t.date, litres: t.litres, supplier: t.supplier })),
    } as any).then((fw) => navigate(`/kuro-nurasymas/${fw.id}`));
  };

  return (
    <div>
      <PageHeader
        title="Naujas kuro nurašymas"
        code="E26"
        showBack
        breadcrumbs={[{ label: 'Kuro nurašymas', href: '/kuro-nurasymas' }, { label: 'Naujas' }]}
        actions={[
          { label: 'Atšaukti', icon: <X size={16} />, variant: 'tertiary', onClick: () => navigate('/kuro-nurasymas') },
          { label: 'Išsaugoti juodraštį', icon: <FloppyDisk size={16} />, variant: 'secondary', onClick: () => handleSave('Juodraštis') },
          { label: 'Patvirtinti', icon: <ArrowRight size={16} />, variant: 'primary', onClick: () => handleSave('Patvirtinta') },
        ]}
      />
      <Stack gap={24}>
        <div>
          <Card>
            <Stack gap={24}>
              <div>
                <SectionTitle>Laikotarpis ir objektas</SectionTitle>
                <SimpleGrid cols={{ base: 1, md: 2 }} spacing={16}>
                  <DateField label="Laikotarpio pradžia" value={periodStart || null} onChange={(v) => setPeriodStart(v ?? '')} clearable />
                  <DateField label="Laikotarpio pabaiga" value={periodEnd || null} onChange={(v) => setPeriodEnd(v ?? '')} clearable />
                </SimpleGrid>
                <SimpleGrid cols={{ base: 1, md: 2 }} spacing={16} mt={16}>
                  <SelectField label="Objekto tipas" value={vehicleType} onChange={(v) => { setVehicleType((v ?? 'Vilkikas') as 'Vilkikas' | 'Puspriekabė'); setVehicleId(''); }} data={['Vilkikas', 'Puspriekabė']} />
                  <SelectField label="Transportas" value={vehicleId || null} onChange={(v) => setVehicleId(v ?? '')} data={vehicles?.map(v => ({ value: v.id, label: v.plate })) ?? []} searchable clearable />
                </SimpleGrid>
                <SimpleGrid cols={{ base: 1, md: 2 }} spacing={16} mt={16}>
                  <SelectField label="Kuro produktas" value={fuelProduct} onChange={(v) => setFuelProduct(v ?? 'Dyzelinas')} data={['Dyzelinas', 'AdBlue']} />
                  <SelectField label="Metodika" value={method} onChange={(v) => setMethod(v ?? 'Nuolatinis matavimas')} data={['Nuolatinis matavimas', 'Periodinis matavimas', 'Rankinis įvedimas']} />
                </SimpleGrid>
              </div>
            </Stack>
          </Card>
        </div>

        <div>
          <Card>
            <Stack gap={24}>
              <div>
                <Group justify="space-between" align="center">
                  <SectionTitle>Likučiai</SectionTitle>
                  {completeness.ok ? (
                    <Group gap="xs">
                      <ThemeIcon color="teal" size={18} variant="light"><Check size={12} /></ThemeIcon>
                      <Text fz="13px" c="var(--color-success)">Pilni duomenys</Text>
                    </Group>
                  ) : (
                    <Group gap="xs">
                      <ThemeIcon color="orange" size={18} variant="light"><Warning size={12} /></ThemeIcon>
                      <Text fz="13px" c="var(--color-warning)">Trūksta duomenų: {completeness.reasons.join(', ')}</Text>
                    </Group>
                  )}
                </Group>

                {!vehicleId ? (
                  <Alert color="gray" variant="light" icon={<Warning size={16} />} mt={16}>
                    Pasirinkite transportą, kad matytumėte likučius.
                  </Alert>
                ) : (
                  <Stack gap={16} mt={16}>
                    <Box style={{ border: '1px solid var(--color-border)', borderRadius: 8, padding: 16 }}>
                      <Text fw={500} fz="15px" mb="xs">Pradžios likutis</Text>
                      <SimpleGrid cols={{ base: 1, md: 3 }} spacing={16}>
                        <NumberField label="Kiekis (l)" value={openingBalance ?? 0} onChange={(v) => setOpeningBalance(v)} unit="l" />
                        <DateField label="Data" value={openingDate || null} onChange={(v) => setOpeningDate(v ?? '')} clearable />
                        <SelectField label="Šaltinis" value={openingSource} onChange={(v) => setOpeningSource(v ?? 'Rankinis įvedimas')} data={['Nuolatinis matavimas', 'Periodinis matavimas', 'Rankinis įvedimas']} />
                      </SimpleGrid>
                      {openingSource === 'Rankinis įvedimas' && (
                        <Box mt={16}>
                          <TextField label="Paaiškinimas" required value={openingExplanation} onChange={setOpeningExplanation} placeholder="Kodėl įvedama rankiniu būdu?" />
                          {openingBalance !== null && !openingExplanation && (
                            <Text fz="13px" c="var(--color-error)" mt={4}>Paaiškinimas privalomas</Text>
                          )}
                        </Box>
                      )}
                    </Box>

                    <Box style={{ border: '1px solid var(--color-border)', borderRadius: 8, padding: 16 }}>
                      <Text fw={500} fz="15px" mb="xs">Pabaigos likutis</Text>
                      <SimpleGrid cols={{ base: 1, md: 3 }} spacing={16}>
                        <NumberField label="Kiekis (l)" value={closingBalance ?? 0} onChange={(v) => setClosingBalance(v)} unit="l" />
                        <DateField label="Data" value={closingDate || null} onChange={(v) => setClosingDate(v ?? '')} clearable />
                        <SelectField label="Šaltinis" value={closingSource} onChange={(v) => setClosingSource(v ?? 'Rankinis įvedimas')} data={['Nuolatinis matavimas', 'Periodinis matavimas', 'Rankinis įvedimas']} />
                      </SimpleGrid>
                      {closingSource === 'Rankinis įvedimas' && (
                        <Box mt={16}>
                          <TextField label="Paaiškinimas" required value={closingExplanation} onChange={setClosingExplanation} placeholder="Kodėl įvedama rankiniu būdu?" />
                          {closingBalance !== null && !closingExplanation && (
                            <Text fz="13px" c="var(--color-error)" mt={4}>Paaiškinimas privalomas</Text>
                          )}
                        </Box>
                      )}
                    </Box>
                  </Stack>
                )}
              </div>
            </Stack>
          </Card>
        </div>

        <div>
          <Card>
            <Stack gap={24}>
              <div>
                <SectionTitle>Gautas kuras</SectionTitle>
                {linkedTxns.length === 0 ? (
                  <Text c="var(--color-text-hint)">Šio laikotarpio operacijų nėra.</Text>
                ) : (
                  <Table>
                    <Table.Thead><Table.Tr><Table.Th>Data</Table.Th><Table.Th>Tiekėjas</Table.Th><Table.Th>Litrai</Table.Th></Table.Tr></Table.Thead>
                    <Table.Tbody>
                      {linkedTxns.map(t => (
                        <Table.Tr key={t.id}><Table.Td>{formatDate(t.date)}</Table.Td><Table.Td>{t.supplier}</Table.Td><Table.Td>{formatLitres(t.litres)}</Table.Td></Table.Tr>
                      ))}
                    </Table.Tbody>
                  </Table>
                )}
                <Text fw={500} mt={8}>Gauta iš viso: {vehicleId ? fmtQty(fuelReceived) : '—'}</Text>
              </div>
              <Divider />
              <div>
                <Text fz="13px" c="var(--color-text-hint)">Nurašymo kiekis</Text>
                {writeoffQty !== null ? (
                  <Text fw={700} fz="24px" c="var(--color-accent)">{formatLitres(writeoffQty)}</Text>
                ) : (
                  <Text c="var(--color-error)" fz="15px">Neskaičiuota — trūksta likučio</Text>
                )}
                <Text fz="13px" c="var(--color-text-hint)">Formulė: {fmtQty(openingBalance)} + {fmtQty(fuelReceived)} − {fmtQty(closingBalance)} = {writeoffQty !== null ? formatLitres(writeoffQty) : '—'}</Text>
              </div>
            </Stack>
          </Card>
        </div>

        <div>
          <Card>
            <Stack gap={24}>
              <div>
                <SectionTitle>Pastabos ir patvirtinimas</SectionTitle>
                <TextAreaField label="Pastabos" value={notes} onChange={setNotes} minRows={2} />
                <SimpleGrid cols={{ base: 1, md: 2 }} spacing={16} mt={16}>
                  <SelectField label="Rengia" required value={preparerId || null} onChange={(v) => setPreparerId(v ?? '')} data={employeeOptions} searchable />
                  <SelectField label="Tvirtina" value={approverId} onChange={(v) => setApproverId(v ?? null)} data={employeeOptions} searchable clearable />
                </SimpleGrid>
              </div>
            </Stack>
          </Card>
        </div>

        <Alert color="blue" variant="light">
          <Text fz="13px">Vilkikų ir puspriekabių likučiai niekada nėra sujungiami. Trūkstama reikšmė nėra pakeičiama nuliu. Patvirtinimas blokuojamas, jei trūksta reikalingo likučio.</Text>
        </Alert>
      </Stack>
    </div>
  );
}
