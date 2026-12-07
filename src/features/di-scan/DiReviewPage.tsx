import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Group, Button, Box, Text, Stack, Grid, Divider, Alert, Badge, TextInput, Select, NumberInput, Textarea, ActionIcon } from '@mantine/core';
import { X, FloppyDisk, Check, ArrowClockwise, Warning, MagnifyingGlassPlus, MagnifyingGlassMinus } from '@phosphor-icons/react';
import { PageHeader } from '@/components/ui/PageHeader';
import { DateField } from '@/components/ui';
import { notifications } from '@mantine/notifications';
import { useCreateOrder } from '@/features/orders/api/hooks';
import { useGetClients, useGetOrders } from '@/lib/hooks';

export default function DiReviewPage() {
  const navigate = useNavigate();
  const { data: clients } = useGetClients();
  const { data: existingOrders } = useGetOrders();
  const createMut = useCreateOrder();

  const [corrected, setCorrected] = useState({
    clientOrderNumber: 'BK-2026-0145',
    clientId: '',
    loadingCity: 'Vilnius',
    loadingCountry: 'Lietuva',
    loadingDate: '2026-10-08',
    unloadingCity: 'Berlynas',
    unloadingCountry: 'Vokietija',
    unloadingDate: '2026-10-10',
    cargoDescription: 'Buitinės chemijos krovinys, 20 paletės',
    weightKg: 16000,
    pallets: 20,
    price: 1750,
    currency: 'EUR',
    contact: '000 000 000',
  });
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [selectedField, setSelectedField] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);

  const duplicateWarning = useMemo(() => {
    if (!existingOrders || !corrected.clientOrderNumber) return null;
    const dup = existingOrders.find(o => o.clientOrderNumber === corrected.clientOrderNumber);
    return dup ? { number: dup.internalNumber, client: dup.clientName } : null;
  }, [existingOrders, corrected.clientOrderNumber]);

  const buildOrderData = (status: 'Juodraštis' | 'Naujas') => ({
    clientId: corrected.clientId || 'cl-001',
    clientOrderNumber: corrected.clientOrderNumber,
    status,
    routePoints: [
      { id: 'rp-1', type: 'Pakrovimas' as const, country: corrected.loadingCountry, city: corrected.loadingCity, address: '', date: corrected.loadingDate, timeWindow: '', contact: corrected.contact, note: '' },
      { id: 'rp-2', type: 'Iškrovimas' as const, country: corrected.unloadingCountry, city: corrected.unloadingCity, address: '', date: corrected.unloadingDate, timeWindow: '', contact: '', note: '' },
    ],
    cargoDescription: corrected.cargoDescription,
    weightKg: corrected.weightKg,
    pallets: corrected.pallets,
    price: corrected.price,
    currency: corrected.currency,
    sourceDocument: 'order_demo.pdf',
  });

  const handleSaveDraft = () => {
    createMut.mutateAsync(buildOrderData('Juodraštis')).then(() => { notifications.show({ message: 'Juodraštis išsaugotas', color: 'green' }); navigate('/uzsakymai'); });
  };

  const handleConfirmCreate = () => {
    if (saveSuccess || createMut.isPending) return;
    createMut.mutateAsync(buildOrderData('Naujas')).then((order) => {
      setSaveSuccess(true);
      navigate(`/uzsakymai/${order.id}`);
    });
  };

  const matchedClients = clients?.filter(c =>
    c.name.toLowerCase().includes('baltijos') || c.active
  ).slice(0, 3) ?? [];

  const checkTags = [
    { field: 'Klientas', reason: 'Aptiktas keletas galimų atitikmenų — patvirtinkite teisingą' },
    { field: 'Pakrovimo data', reason: 'Datos formatas neaiškus' },
    { field: 'Kaina', reason: 'Valiuta nurodyta neaiškiai' },
  ];

  return (
    <Box>
      <PageHeader
        title="DI ištrauktų duomenų peržiūra"
        code="E08"
        showBack
        breadcrumbs={[{ label: 'DI nuskaitymas', href: '/di-nuskaitymas' }, { label: 'Peržiūra' }]}
        actions={[
          { label: 'Nuskaityti iš naujo', icon: <ArrowClockwise size={16} />, variant: 'tertiary' as const, onClick: () => navigate('/di-nuskaitymas') },
          { label: 'Atšaukti', icon: <X size={16} />, variant: 'secondary' as const, onClick: () => navigate('/di-nuskaitymas') },
          { label: 'Išsaugoti juodraštį', icon: <FloppyDisk size={16} />, variant: 'secondary' as const, onClick: handleSaveDraft },
          { label: 'Patvirtinti ir sukurti užsakymą', icon: <Check size={16} />, variant: 'primary' as const, onClick: () => { if (saveSuccess) { notifications.show({ message: 'Užsakymas jau sukurtas', color: 'blue' }); return; } handleConfirmCreate(); } },
        ]}
      />

      <Grid gutter="md">
        <Grid.Col span={5}>
          <Card radius="sm" style={{ backgroundColor: 'var(--color-surface)', position: 'sticky', top: 0, height: 'calc(100vh - 120px)', display: 'flex', flexDirection: 'column' }}>
            <Stack gap="sm" style={{ flex: 1, minHeight: 0 }}>
              <Group justify="space-between">
                <Text fw={500}>Pirminis dokumentas</Text>
                <Badge size="sm" variant="light">order_demo.pdf</Badge>
              </Group>
              <Divider />
              <Group gap="xs" justify="space-between" align="center">
                <Group gap="xs">
                  <ActionIcon variant="subtle" size="sm" onClick={() => setZoom(z => Math.max(0.5, z - 0.1))}><MagnifyingGlassMinus size={16} /></ActionIcon>
                  <ActionIcon variant="subtle" size="sm" onClick={() => setZoom(z => Math.min(2, z + 0.1))}><MagnifyingGlassPlus size={16} /></ActionIcon>
                  <ActionIcon variant="subtle" size="sm" onClick={() => setZoom(1)}><ArrowClockwise size={16} /></ActionIcon>
                </Group>
                <Text fz="13px" c="var(--color-text-hint)">1/1</Text>
              </Group>
              <Box style={{ flex: 1, overflow: 'hidden', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', position: 'relative' }}>
                <Box
                  style={{
                    backgroundColor: '#fff',
                    border: '1px solid var(--color-border)',
                    borderRadius: 8,
                    padding: 32,
                    transform: `scale(${zoom})`,
                    transformOrigin: 'top center',
                    transition: 'transform 0.2s',
                    width: '100%',
                    maxWidth: zoom > 1 ? 'none' : '100%',
                  }}
                >
                <Stack gap="xs">
                  <Text fz="13px" fw={500}>Demo transporto klientas</Text>
                  <Text fz="13px" c="var(--color-text-secondary)">Savanorių pr. 120, Vilnius</Text>
                  <Text fz="13px" c="var(--color-text-secondary)">Įmonės kodas: 000000000</Text>
                  <Divider my="xs" />
                  <Text fz="13px" style={{ backgroundColor: selectedField === 'Klientas' ? 'rgba(201,151,0,0.15)' : 'transparent', borderRadius: 4, padding: selectedField === 'Klientas' ? '2px 4px' : 0 }}>Užsakymas: BK-2026-0145</Text>
                  <Text fz="13px" style={{ backgroundColor: selectedField === 'Klientas' ? 'rgba(201,151,0,0.15)' : 'transparent', borderRadius: 4, padding: selectedField === 'Klientas' ? '2px 4px' : 0 }}>Pakrovimas: Vilnius, Lietuva</Text>
                  <Text fz="13px" style={{ backgroundColor: selectedField === 'Pakrovimo data' ? 'rgba(201,151,0,0.15)' : 'transparent', borderRadius: 4, padding: selectedField === 'Pakrovimo data' ? '2px 4px' : 0 }}>Pakrovimo data: 2026-10-08</Text>
                  <Text fz="13px">Iškrovimas: Berlynas, Vokietija</Text>
                  <Text fz="13px">Iškrovimo data: 2026-10-10</Text>
                  <Divider my="xs" />
                  <Text fz="13px">Krovinys: Buitinės chemijos krovinys, 20 paletės</Text>
                  <Text fz="13px">Svoris: 16 000 kg</Text>
                  <Divider my="xs" />
                  <Text fz="13px" style={{ backgroundColor: selectedField === 'Kaina' ? 'rgba(201,151,0,0.15)' : 'transparent', borderRadius: 4, padding: selectedField === 'Kaina' ? '2px 4px' : 0 }}>Kaina: 1 750 EUR</Text>
                  <Text fz="13px">Mokėjimo terminas: 30 d.</Text>
                  <Divider my="xs" />
                  <Text fz="13px" c="var(--color-text-hint)">Kontaktas: 000 000 000</Text>
                </Stack>
              </Box>
              </Box>
            </Stack>
          </Card>
        </Grid.Col>

        <Grid.Col span={7}>
          <Card radius="sm" style={{ backgroundColor: 'var(--color-surface)' }}>
            <Stack gap="md">
              <Text fw={500} fz="16px">Ištraukti duomenys</Text>

              <Alert color="orange" variant="light" title="Aptiktos galimos problemos">
                <Stack gap={4}>
                  {checkTags.map(tag => (
                    <Text
                      key={tag.field}
                      fz="13px"
                      style={{ cursor: 'pointer', color: selectedField === tag.field ? 'var(--color-warning)' : undefined }}
                      onClick={() => setSelectedField(selectedField === tag.field ? null : tag.field)}
                    >
                      • {tag.field} — {tag.reason}
                    </Text>
                  ))}
                </Stack>
              </Alert>

              <Box style={{ borderLeft: '3px solid var(--color-warning, #f59e0b)', paddingLeft: 12 }}>
                <Group gap="xs" mb="xs" align="center">
                  <Text fz="13px" c="var(--color-text-hint)">Klientas (rasti galimi atitikmenys)</Text>
                  <Badge color="orange" variant="light" size="xs" style={{ cursor: 'pointer' }} onClick={() => setSelectedField(selectedField === 'Klientas' ? null : 'Klientas')}>Patikrinkite</Badge>
                </Group>
                <Stack gap="xs">
                  {matchedClients.map((c, i) => (
                    <Group key={c.id} gap="sm">
                      <input type="radio" name="client" checked={corrected.clientId === c.id || (i === 0 && !corrected.clientId)} onChange={() => setCorrected({ ...corrected, clientId: c.id })} />
                      <Text fz="13px">{c.name} ({c.code})</Text>
                      {i === 0 && <Badge size="xs" variant="light" color="blue">Geriausias atitikmuo</Badge>}
                    </Group>
                  ))}
                  <Text fz="13px" c="var(--color-text-hint)">Neaiškus klientas nėra automatiškai parenkamas. Patvirtinkite teisingą.</Text>
                </Stack>
              </Box>

              <Divider />

              <Group gap="md" grow>
                <TextInput label="Kliento užsakymo nr." value={corrected.clientOrderNumber} onChange={(e) => setCorrected({ ...corrected, clientOrderNumber: e.currentTarget.value })} />
                <TextInput label="Kontaktas" value={corrected.contact} onChange={(e) => setCorrected({ ...corrected, contact: e.currentTarget.value })} />
              </Group>

              <Group gap="md" grow>
                <TextInput label="Pakrovimo miestas" value={corrected.loadingCity} onChange={(e) => setCorrected({ ...corrected, loadingCity: e.currentTarget.value })} />
                <Select label="Pakrovimo šalis" data={['Lietuva', 'Vokietija', 'Švedija', 'Lenkija', 'Estija', 'Latvija', 'Suomija']} value={corrected.loadingCountry} onChange={(v) => setCorrected({ ...corrected, loadingCountry: v ?? '' })} />
                <Box style={{ borderLeft: '3px solid var(--color-warning)', paddingLeft: 12 }}>
                  <Text fz="13px" fw={500} c="var(--color-text-secondary)" mb={4}>Pakrovimo data <Badge color="orange" variant="light" size="xs" ml={4}>Patikrinkite</Badge></Text>
                  <DateField value={corrected.loadingDate} onChange={(v) => setCorrected({ ...corrected, loadingDate: v ?? '' })} />
                </Box>
              </Group>

              <Group gap="md" grow>
                <TextInput label="Iškrovimo miestas" value={corrected.unloadingCity} onChange={(e) => setCorrected({ ...corrected, unloadingCity: e.currentTarget.value })} />
                <Select label="Iškrovimo šalis" data={['Vokietija', 'Lietuva', 'Švedija', 'Lenkija', 'Estija', 'Latvija', 'Suomija']} value={corrected.unloadingCountry} onChange={(v) => setCorrected({ ...corrected, unloadingCountry: v ?? '' })} />
                <DateField label="Iškrovimo data" value={corrected.unloadingDate} onChange={(v) => setCorrected({ ...corrected, unloadingDate: v ?? '' })} />
              </Group>

              <Divider />

              <Group gap="md" grow>
                <TextInput label="Krovinio aprašymas" value={corrected.cargoDescription} onChange={(e) => setCorrected({ ...corrected, cargoDescription: e.currentTarget.value })} />
              </Group>
              <Group gap="md" grow>
                <NumberInput label="Svoris (kg)" value={corrected.weightKg} onChange={(v) => setCorrected({ ...corrected, weightKg: Number(v) ?? 0 })} />
                <NumberInput label="Paletės" value={corrected.pallets} onChange={(v) => setCorrected({ ...corrected, pallets: Number(v) ?? 0 })} />
              </Group>

              <Divider />

              <Group gap="md" grow>
                <NumberInput
                  label={<>Kaina <Badge color="orange" variant="light" size="xs" ml={4}>Patikrinkite</Badge></>}
                  value={corrected.price}
                  onChange={(v) => setCorrected({ ...corrected, price: Number(v) ?? 0 })}
                  styles={{ root: { borderLeft: '3px solid var(--color-warning, #f59e0b)', paddingLeft: 12 } }}
                />
                <Select label="Valiuta" data={['EUR', 'USD', 'SEK']} value={corrected.currency} onChange={(v) => setCorrected({ ...corrected, currency: v ?? 'EUR' })} />
              </Group>

              {duplicateWarning && (
                <Alert icon={<Warning size={16} />} color="orange" variant="light">
                  Galimas dublikatas. Užsakymas su klientu nr. „{corrected.clientOrderNumber}“ jau egzistuoja: {duplicateWarning.number} ({duplicateWarning.client}). Patikrinkite, ar nekuriate dublikato.
                </Alert>
              )}

              <Alert color="blue" variant="light">
                <Text fz="13px">Laukai pažymėti „Patikrinkite“ yra neaiškiai ištraukti. Pakeistas data ir kaina bus išsaugoti su užsakymu.</Text>
              </Alert>
            </Stack>
          </Card>
        </Grid.Col>
      </Grid>

    </Box>
  );
}
