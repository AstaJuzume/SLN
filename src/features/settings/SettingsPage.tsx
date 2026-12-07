import { useState } from 'react';
import {
  Card, Group, Box, Text, Stack, Divider, Table, Badge, TextInput, NumberInput, Select,
  Tabs, Button, Menu, ActionIcon, Modal,
} from '@mantine/core';
import { RowActions, RowAction } from '@/components/data-table/RowActions';
import { PageHeader } from '@/components/ui/PageHeader';
import { Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Plug, Database, DotsThree, UserPlus, Pencil, Lock, Trash, ArrowRight,
  ArrowSquareOut, ListBullets, ShieldCheck, Buildings, UsersThree, CaretRight, Check,
} from '@phosphor-icons/react';
import { ROUTES } from '@/config/routes';
import { notifications } from '@mantine/notifications';
import { dataStore } from '@/lib/data-store';

const USERS = [
  { name: 'Demo Vadybininkė', email: 'demo-1@example.invalid', role: 'Vadybininkas', active: true },
  { name: 'Demo Administratorius', email: 'demo-2@example.invalid', role: 'Transporto administratorius', active: true },
  { name: 'Demo Buhalterė', email: 'demo-3@example.invalid', role: 'Buhalterija', active: true },
  { name: 'Demo Vadovas', email: 'demo-4@example.invalid', role: 'Vadovas', active: true },
  { name: 'Demo Sistemų administratorius', email: 'demo-5@example.invalid', role: 'Sistemos administratorius', active: true },
];

// Permissions matrix: which roles have which capabilities
// columns: Modulių peržiūra | Redagavimas | Finansiniai duomenys | Dokumentų tvirtinimas
const PERMISSIONS: {
  role: string;
  modules: string;
  view: boolean;
  edit: boolean;
  financial: boolean;
  approval: boolean;
}[] = [
  { role: 'Vadybininkas', modules: 'Klientai, užsakymai, sąskaitos', view: true, edit: true, financial: false, approval: false },
  { role: 'Transporto administratorius', modules: 'Transportas, personalas, kuras', view: true, edit: true, financial: false, approval: false },
  { role: 'Buhalterija', modules: 'Sąskaitos, kuras, nurašymai', view: true, edit: true, financial: true, approval: true },
  { role: 'Vadovas', modules: 'Visi moduliai (peržiūra)', view: true, edit: false, financial: true, approval: true },
  { role: 'Sistemos administratorius', modules: 'Nustatymai, integracijos, migracija', view: true, edit: true, financial: false, approval: false },
];

const REFERENCE_LISTS = [
  { name: 'Klientų tipai', count: 4, updated: '2026-09-21' },
  { name: 'Krovų tipai', count: 12, updated: '2026-08-30' },
  { name: 'Padėklų tipai', count: 2, updated: '2026-09-28' },
  { name: 'Kuro rūšys', count: 5, updated: '2026-09-15' },
  { name: 'Mokėjimo metodai', count: 6, updated: '2026-07-12' },
  { name: 'Dokumentų būsenos', count: 8, updated: '2026-09-28' },
  { name: 'Maršruto taškų šalys', count: 27, updated: '2026-06-02' },
  { name: 'Kuro normos pagal modelį', count: 9, updated: '2026-10-01' },
  { name: 'Kuro tiekėjai', count: 5, updated: '2026-10-01' },
];

const TEMPLATES = [
  { name: 'Sąskaitos faktūros šablonas', type: 'PDF', updated: '2026-09-30' },
  { name: 'Važtaraščio šablonas (CMR)', type: 'PDF', updated: '2026-09-18' },
  { name: 'Kuro nurašymo aktas', type: 'XLSX', updated: '2026-08-22' },
  { name: 'Priminimo el. laiško šablonas', type: 'El. paštas', updated: '2026-09-05' },
];

const VALIDATION_HISTORY = [
  { field: 'Kuro palyginimo tolerancija (l)', from: '3', to: '5', changedBy: 'Demo Sistemų administratorius', changedAt: '2026-09-28 14:12' },
  { field: 'Terminų įspėjimo laikotarpis (d.)', from: '14', to: '30', changedBy: 'Demo Vadovas', changedAt: '2026-09-15 09:40' },
  { field: 'Sekimo duomenų aktualumo riba (min)', from: '60', to: '45', changedBy: 'Demo Administratorius', changedAt: '2026-08-30 11:05' },
  { field: 'Atsakingi darbuotojai (kuras)', from: 'Demo Administratorius', to: 'Demo Administratorius, Demo Buhalterė', changedBy: 'Demo Sistemų administratorius', changedAt: '2026-08-12 16:28' },
];

const FIELD_LABELS: Record<string, string> = {
  warningPeriod: 'Terminų įspėjimo laikotarpis (d.)',
  trackingFreshness: 'Sekimo duomenų aktualumo riba (min)',
  fuelTolerance: 'Kuro palyginimo tolerancija (l)',
  fuelReviewResponsible: 'Atsakingi darbuotojai (kuro patikra)',
  termReviewResponsible: 'Atsakingi darbuotojai (terminų stebėjimas)',
  allowedExceedPercent: 'Leistinas viršijimas (%)',
  winterThreshold: 'Žiemos riba (l/100km)',
  winterPeriod: 'Žiemos laikotarpis',
};

const CLASSIFIER_DATA: Record<string, string[]> = {
  'Klientų tipai': ['VIP klientas', 'Standartinis', 'Potencialus', 'Neaktyvus'],
  'Krovų tipai': ['Šaldyti produktai', 'Neparduodami', 'Pavojingi (ADR)', 'Buitinės technikos', 'Biri medžiaga', 'Skysti produktai', 'Ant padėklų', 'Be padėklo', 'Oversize krovimas', 'Mažos pakuotės', 'Grūdai', 'Kita'],
  'Kuro rūšys': ['Dyzelinas D1', 'Dyzelinas D2', 'Benzinas 95', 'Benzinas 98', 'Dujos (LPG)'],
  'Mokėjimo metodai': ['Bankinis pavedimas', 'Grynieji pinigai', 'Mokėjimo kortelė', 'PayPal', 'Apple Pay', 'Google Pay'],
  'Dokumentų būsenos': ['Juodraštis', 'Patvirtinta', 'Išsiųsta', 'Priimta', 'Atmesta', 'Laukiama patvirtinimo', 'Suarchyvuota', 'Panaikinta'],
  'Maršruto taškų šalys': ['Lietuva', 'Latvija', 'Estija', 'Lenkija', 'Vokietija', 'Švedija', 'Suomija', 'Norvegija', 'Danija', 'Olandija', 'Belgija', 'Prancūzija', 'Čekija', 'Austrija', 'Vengrija', 'Slovakija', 'Rumunija', 'Bulgarija', 'Kroatija', 'Slovėnija', 'Italija', 'Ispanija', 'Portugalija', 'Šveicarija', 'Liuksemburgas', 'Airija', 'Jungtinė Karalystė'],
};

const navItemStyle: React.CSSProperties = {
  justifyContent: 'flex-start',
  fontWeight: 500,
  fontSize: '15px',
};

function CheckCell({ ok }: { ok: boolean }) {
  return ok ? (
    <Badge color="green" variant="light" radius="xl" size="sm">Taip</Badge>
  ) : (
    <Badge color="gray" variant="light" radius="xl" size="sm">Ne</Badge>
  );
}

export default function SettingsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [ferryPriceOpen, setFerryPriceOpen] = useState(false);
  const [ferryPriceForm, setFerryPriceForm] = useState({ komplektas: 800, puspriekabe: 700 });

  // --- Validation form state ---
  const [validationForm, setValidationForm] = useState({
    warningPeriod: 30,
    trackingFreshness: 45,
    fuelTolerance: 5,
    fuelReviewResponsible: 'Demo Administratorius, Demo Buhalterė',
    termReviewResponsible: 'Demo Vadybininkė',
    allowedExceedPercent: 10,
    winterThreshold: 30,
    winterPeriod: '12-01 – 02-28',
  });
  const [savedValidationForm, setSavedValidationForm] = useState(validationForm);
  const [validationHistory, setValidationHistory] = useState(VALIDATION_HISTORY);
  const isDirty = JSON.stringify(validationForm) !== JSON.stringify(savedValidationForm);

  // --- Classifier modal state ---
  const [classifierModal, setClassifierModal] = useState<string | null>(null);
  const [classifierValues, setClassifierValues] = useState<Record<string, string[]>>(CLASSIFIER_DATA);
  const [newClassifierValue, setNewClassifierValue] = useState('');

  // --- Norms by model state ---
  const [normsByModel, setNormsByModel] = useState(dataStore.fuelNormsByModel);
  const [editingNormId, setEditingNormId] = useState<string | null>(null);
  const [newNormModel, setNewNormModel] = useState('');
  const [newNormValue, setNewNormValue] = useState(28);

  const openClassifierModal = (name: string) => {
    if (name === 'Kuro normos pagal modelį') {
      setNormsByModel(dataStore.fuelNormsByModel.map(n => ({ ...n })));
      setEditingNormId(null);
      setNewNormModel('');
      setNewNormValue(28);
    }
    setNewClassifierValue('');
    setClassifierModal(name);
  };

  const handleSaveValidation = () => {
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const newEntries: { field: string; from: string; to: string; changedBy: string; changedAt: string }[] = [];
    (Object.keys(FIELD_LABELS) as (keyof typeof validationForm)[]).forEach((key) => {
      const oldVal = String(savedValidationForm[key]);
      const newVal = String(validationForm[key]);
      if (oldVal !== newVal) {
        newEntries.push({
          field: FIELD_LABELS[key],
          from: oldVal,
          to: newVal,
          changedBy: 'Demo Vadybininkė',
          changedAt: now,
        });
      }
    });
    if (newEntries.length > 0) {
      setValidationHistory([...newEntries, ...validationHistory]);
    }
    setSavedValidationForm({ ...validationForm });

    // Update dataStore fuel norm settings
    const winterParts = validationForm.winterPeriod.split(' – ').map(s => s.trim());
    dataStore.fuelNormSettings = {
      allowedExceedPercent: validationForm.allowedExceedPercent,
      winterThreshold: validationForm.winterThreshold,
      winterStartMonth: winterParts[0] ?? '12-01',
      winterEndMonth: winterParts[1] ?? '02-28',
    };
    queryClient.invalidateQueries({ queryKey: ['fuel-norm-settings'] });
    notifications.show({ message: 'Nustatymai išsaugoti', color: 'green' });
  };

  const handleCancelValidation = () => {
    setValidationForm({ ...savedValidationForm });
  };

  return (
    <Box>
      <PageHeader title="Nustatymai" code="E29" />
      <Tabs defaultValue="users" orientation="vertical" placement="left" variant="pills" className="sl-settings-nav">
        <Tabs.List style={{ width: 260, flexShrink: 0, alignSelf: 'flex-start' }}>
          <Tabs.Tab value="users" leftSection={<UsersThree size={16} />} style={navItemStyle}>
            Naudotojai ir teisės
          </Tabs.Tab>
          <Tabs.Tab value="company" leftSection={<Buildings size={16} />} style={navItemStyle}>
            Įmonės duomenys
          </Tabs.Tab>
          <Tabs.Tab value="references" leftSection={<ListBullets size={16} />} style={navItemStyle}>
            Žinynai ir šablonai
          </Tabs.Tab>
          <Tabs.Tab value="validation" leftSection={<ShieldCheck size={16} />} style={navItemStyle}>
            Patikrų nustatymai
          </Tabs.Tab>
          <Tabs.Tab value="integrations" leftSection={<Plug size={16} />} style={navItemStyle}>
            Integracijos
          </Tabs.Tab>
          <Tabs.Tab value="migration" leftSection={<Database size={16} />} style={navItemStyle}>
            Duomenų perkėlimas
          </Tabs.Tab>
        </Tabs.List>

        {/* 1. Naudotojai ir teisės */}
        <Tabs.Panel value="users" pl={24} style={{ flex: 1, minWidth: 0 }}>
          <Stack gap="md">
            <Card radius="sm" style={{ backgroundColor: 'var(--color-surface)' }}>
              <Stack gap="md">
                <Group justify="space-between" align="center">
                  <Text fw={500} fz="16px">Naudotojai</Text>
                  <Button leftSection={<UserPlus size={16} />} onClick={() => navigate(ROUTES.PERSONNEL)}>
                    Naujas naudotojas
                  </Button>
                </Group>
                <Table>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Vardas</Table.Th>
                      <Table.Th>El. paštas</Table.Th>
                      <Table.Th>Rolė</Table.Th>
                      <Table.Th>Aktyvus</Table.Th>
                      <Table.Th style={{ width: 48 }} />
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {USERS.map((u) => (
                      <Table.Tr key={u.email}>
                        <Table.Td><Text fw={500}>{u.name}</Text></Table.Td>
                        <Table.Td>{u.email}</Table.Td>
                        <Table.Td>{u.role}</Table.Td>
                        <Table.Td>
                          {u.active
                            ? <Badge color="green" variant="light" radius="xl">Aktyvus</Badge>
                            : <Badge color="gray" variant="light" radius="xl">Neaktyvus</Badge>}
                        </Table.Td>
                        <Table.Td>
                          <RowActions>
                              <RowAction leftSection={<Pencil size={14} />} onClick={() => notifications.show({ message: 'Naudotojo redagavimas – demo', color: 'blue' })}>Redaguoti</RowAction>
                              <RowAction leftSection={<Lock size={14} />} onClick={() => notifications.show({ message: 'Teisių keitimas – demo', color: 'blue' })}>Keisti teises</RowAction>
                              <RowAction leftSection={<ShieldCheck size={14} />} onClick={() => notifications.show({ message: u.active ? 'Naudotojas užblokuotas' : 'Naudotojas aktyvuotas', color: 'green' })}>
                                {u.active ? 'Užblokuoti' : 'Aktyvuoti'}
                              </RowAction>
                              <Menu.Divider />
                              <RowAction color="red" leftSection={<Trash size={14} />} onClick={() => notifications.show({ message: 'Naudotojas pašalintas – demo', color: 'red' })}>Pašalinti</RowAction>
                            </RowActions>
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Stack>
            </Card>

            <Card radius="sm" style={{ backgroundColor: 'var(--color-surface)' }}>
              <Stack gap="md">
                <Text fw={500} fz="16px">Teisių matrica pagal roles</Text>
                <Text fz="13px" c="var(--color-text-hint)">
                  Kiekvienai rolei nurodyta, prie kurių modulių prieinama peržiūra, leidžiamas redagavimas,
                  ar matomi finansiniai duomenys ir ar galima tvirtinti dokumentus.
                </Text>
                <Table>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Rolė</Table.Th>
                      <Table.Th>Moduliai (peržiūra)</Table.Th>
                      <Table.Th>Redagavimas</Table.Th>
                      <Table.Th>Finansiniai duomenys</Table.Th>
                      <Table.Th>Dokumentų tvirtinimas</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {PERMISSIONS.map((p) => (
                      <Table.Tr key={p.role}>
                        <Table.Td><Text fw={500}>{p.role}</Text></Table.Td>
                        <Table.Td>{p.modules}</Table.Td>
                        <Table.Td><CheckCell ok={p.edit} /></Table.Td>
                        <Table.Td><CheckCell ok={p.financial} /></Table.Td>
                        <Table.Td><CheckCell ok={p.approval} /></Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Stack>
            </Card>
          </Stack>
        </Tabs.Panel>

        {/* 2. Įmonės duomenys */}
        <Tabs.Panel value="company" pl={24} style={{ flex: 1, minWidth: 0 }}>
          <Card radius="sm" style={{ backgroundColor: 'var(--color-surface)' }}>
            <Stack gap="md">
              <Text fw={500} fz="16px">Bendri duomenys</Text>
              <Group gap="md" grow>
                <TextInput label="Įmonės pavadinimas" defaultValue="SALŪNĖ UAB" />
                <TextInput label="Įmonės kodas" defaultValue="000000000" />
                <TextInput label="PVM kodas" defaultValue="DEMO-PVM" />
              </Group>

              <Divider />
              <Text fw={500} fz="16px">Adresas</Text>
              <Group gap="md" grow>
                <TextInput label="Gatvė, namas" defaultValue="Demonstracinė vieta" />
                <TextInput label="Miestas" defaultValue="Vilnius" />
                <TextInput label="Pašto kodas" defaultValue="LT-00000" />
                <Select label="Šalis" data={['Lietuva', 'Vokietija', 'Švedija', 'Lenkija', 'Estija', 'Latvija', 'Suomija']} defaultValue="Lietuva" />
              </Group>

              <Divider />
              <Text fw={500} fz="16px">Banko rekvizitai</Text>
              <Group gap="md" grow>
                <TextInput label="Banko pavadinimas" defaultValue="Swedbank, AB" />
                <TextInput label="IBAN" defaultValue="DEMO-IBAN" />
                <TextInput label="SWIFT" defaultValue="DEMO-SWIFT" />
              </Group>

              <Divider />
              <Text fw={500} fz="16px">Sąskaitų numeravimas</Text>
              <Group gap="md" grow>
                <TextInput label="Sąskaitų prefiksas" defaultValue="SSG-2026-" />
                <NumberInput label="Kitas sąskaitos numeris" defaultValue={1} min={1} />
                <TextInput label="Numatytasis el. paštas" defaultValue="demo-6@example.invalid" />
              </Group>

              <Divider />
              <Text fw={500} fz="16px">Numatytosios dokumentų reikšmės</Text>
              <Group gap="md" grow>
                <Select label="Numatytoji valiuta" data={['EUR', 'USD', 'SEK', 'PLN']} defaultValue="EUR" />
                <NumberInput label="Numatytasis mokėjimo terminas (d.)" defaultValue={30} min={0} />
                <Select label="Numatytoji dokumento būsena" data={['Juodraštis', 'Patvirtinta', 'Išsiųsta']} defaultValue="Juodraštis" />
              </Group>
            </Stack>
          </Card>
        </Tabs.Panel>

        {/* 3. Žinynai ir šablonai */}
        <Tabs.Panel value="references" pl={24} style={{ flex: 1, minWidth: 0 }}>
          <Stack gap="md">
            <Card radius="sm" style={{ backgroundColor: 'var(--color-surface)' }}>
              <Stack gap="md">
                <Text fw={500} fz="16px">Žinynai (klasifikatoriai)</Text>
                <Table>
                  <Table.Thead>
                    <Table.Tr><Table.Th>Pavadinimas</Table.Th><Table.Th>Įrašų</Table.Th><Table.Th>Atnaujinta</Table.Th><Table.Th style={{ width: 40 }} /></Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {REFERENCE_LISTS.map((r) => (
                      <Table.Tr
                        key={r.name}
                        onClick={() => openClassifierModal(r.name)}
                        style={{ cursor: 'pointer' }}
                        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--color-row-hover)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                      >
                        <Table.Td><Text fw={500}>{r.name}</Text></Table.Td>
                        <Table.Td>{r.count}</Table.Td>
                        <Table.Td c="var(--color-text-hint)">{r.updated}</Table.Td>
                        <Table.Td style={{ textAlign: 'right' }}><CaretRight size={16} color="var(--color-text-muted)" /></Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Stack>
            </Card>

            <Card radius="sm" style={{ backgroundColor: 'var(--color-surface)' }}>
              <Stack gap="md">
                <Group justify="space-between" align="center">
                  <Text fw={500} fz="16px">Dokumentų šablonai</Text>
                  <Button variant="subtle" rightSection={<ArrowSquareOut size={14} />}>Tvarkyti</Button>
                </Group>
                <Table>
                  <Table.Thead>
                    <Table.Tr><Table.Th>Pavadinimas</Table.Th><Table.Th>Tipas</Table.Th><Table.Th>Atnaujinta</Table.Th></Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {TEMPLATES.map((t) => (
                      <Table.Tr key={t.name}>
                        <Table.Td><Text fw={500}>{t.name}</Text></Table.Td>
                        <Table.Td><Badge variant="light" radius="xl" size="sm">{t.type}</Badge></Table.Td>
                        <Table.Td c="var(--color-text-hint)">{t.updated}</Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Stack>
            </Card>
            <Card radius="sm" style={{ backgroundColor: 'var(--color-surface)' }}>
              <Stack gap="md">
                <Group justify="space-between" align="center">
                  <Text fw={500} fz="16px">Keltų kainynas</Text>
                  <Button variant="subtle" rightSection={<ArrowSquareOut size={14} />} onClick={() => setFerryPriceOpen(true)}>Redaguoti</Button>
                </Group>
                <Table>
                  <Table.Thead>
                    <Table.Tr><Table.Th>Tipas</Table.Th><Table.Th>Kaina</Table.Th></Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    <Table.Tr><Table.Td><Text fw={500}>Komplektas</Text></Table.Td><Table.Td>800,00 €</Table.Td></Table.Tr>
                    <Table.Tr><Table.Td><Text fw={500}>Tik puspriekabė</Text></Table.Td><Table.Td>700,00 €</Table.Td></Table.Tr>
                  </Table.Tbody>
                </Table>
              </Stack>
            </Card>
          </Stack>
        </Tabs.Panel>

        {/* 4. Patikrų nustatymai */}
        <Tabs.Panel value="validation" pl={24} style={{ flex: 1, minWidth: 0 }}>
          <Stack gap="md">
            <Card radius="sm" style={{ backgroundColor: 'var(--color-surface)' }}>
              <Stack gap="md">
                <Group justify="space-between" align="center">
                  <Text fw={500} fz="16px">Patikrų nustatymai</Text>
                  {isDirty && (
                    <Group gap="sm">
                      <Button variant="subtle" onClick={handleCancelValidation}>Atšaukti</Button>
                      <Button onClick={handleSaveValidation}>Išsaugoti</Button>
                    </Group>
                  )}
                </Group>
                <Group gap="md" grow>
                  <NumberInput label="Terminų įspėjimo laikotarpis (d.)" value={validationForm.warningPeriod} min={1} onChange={(v) => setValidationForm({ ...validationForm, warningPeriod: Number(v) || 0 })} />
                  <NumberInput label="Sekimo duomenų aktualumo riba (min)" value={validationForm.trackingFreshness} min={1} onChange={(v) => setValidationForm({ ...validationForm, trackingFreshness: Number(v) || 0 })} />
                  <NumberInput label="Kuro palyginimo tolerancija (l)" value={validationForm.fuelTolerance} min={0} onChange={(v) => setValidationForm({ ...validationForm, fuelTolerance: Number(v) || 0 })} />
                </Group>
                <Group gap="md" grow>
                  <Select
                    label="Atsakingi darbuotojai (kuro patikra)"
                    data={['Demo Administratorius', 'Demo Buhalterė', 'Demo Administratorius, Demo Buhalterė']}
                    value={validationForm.fuelReviewResponsible}
                    onChange={(v) => setValidationForm({ ...validationForm, fuelReviewResponsible: v ?? '' })}
                  />
                  <Select
                    label="Atsakingi darbuotojai (terminų stebėjimas)"
                    data={['Demo Vadybininkė', 'Demo Vadovas', 'Demo Vadybininkė, Demo Vadovas']}
                    value={validationForm.termReviewResponsible}
                    onChange={(v) => setValidationForm({ ...validationForm, termReviewResponsible: v ?? '' })}
                  />
                </Group>
                <Divider />
                <Text fw={500} fz="16px">Kuro normų nustatymai</Text>
                <Group gap="md" grow>
                  <NumberInput label="Leistinas viršijimas (%)" value={validationForm.allowedExceedPercent} min={0} max={100} onChange={(v) => setValidationForm({ ...validationForm, allowedExceedPercent: Number(v) || 0 })} />
                  <NumberInput label="Žiemos riba (l/100km)" value={validationForm.winterThreshold} min={0} onChange={(v) => setValidationForm({ ...validationForm, winterThreshold: Number(v) || 0 })} />
                  <TextInput label="Žiemos laikotarpis" value={validationForm.winterPeriod} onChange={(e) => setValidationForm({ ...validationForm, winterPeriod: e.currentTarget.value })} />
                </Group>
              </Stack>
            </Card>

            <Card radius="sm" style={{ backgroundColor: 'var(--color-surface)' }}>
              <Stack gap="md">
                <Text fw={500} fz="16px">Pakeitimų istorija</Text>
                <Table>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Laukas</Table.Th>
                      <Table.Th>Senoji reikšmė</Table.Th>
                      <Table.Th>Naujoji reikšmė</Table.Th>
                      <Table.Th>Atliko</Table.Th>
                      <Table.Th>Data</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {validationHistory.map((h, i) => (
                      <Table.Tr key={i}>
                        <Table.Td><Text fw={500}>{h.field}</Text></Table.Td>
                        <Table.Td c="var(--color-text-hint)">{h.from}</Table.Td>
                        <Table.Td>{h.to}</Table.Td>
                        <Table.Td>{h.changedBy}</Table.Td>
                        <Table.Td c="var(--color-text-hint)">{h.changedAt}</Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Stack>
            </Card>
          </Stack>
        </Tabs.Panel>

        {/* 5. Integracijos (E30) — nuoroda į atskirą puslapį */}
        <Tabs.Panel value="integrations" pl={24} style={{ flex: 1, minWidth: 0 }}>
          <Card radius="sm" style={{ backgroundColor: 'var(--color-surface)' }}>
            <Stack gap="md" align="center" py="xl">
              <Plug size={32} color="var(--color-accent)" />
              <Text fw={500} fz="16px">Integracijos</Text>
              <Text fz="13px" c="var(--color-text-hint)" ta="center" maw={420}>
                e. transportas, Schmitz, kuro tiekėjai, apskaita. Konfigūracija, ryšio būsenos
                ir atvaizdavimai — atskirame integracijų puslapyje.
              </Text>
              <Button
                variant="subtle"
                rightSection={<ArrowRight size={16} />}
                component={Link}
                to={ROUTES.SETTINGS_INTEGRATIONS}
              >
                Atidaryti integracijas
              </Button>
            </Stack>
          </Card>
        </Tabs.Panel>

        {/* 6. Duomenų perkėlimas (E31) — nuoroda į atskirą puslapį */}
        <Tabs.Panel value="migration" pl={24} style={{ flex: 1, minWidth: 0 }}>
          <Card radius="sm" style={{ backgroundColor: 'var(--color-surface)' }}>
            <Stack gap="md" align="center" py="xl">
              <Database size={32} color="var(--color-accent)" />
              <Text fw={500} fz="16px">Duomenų perkėlimas (KLEVAS)</Text>
              <Text fz="13px" c="var(--color-text-hint)" ta="center" maw={420}>
                Importo paketai ir patikros rezultatai. Pirmasis perkėlimas migruoja vilkikus,
                vairuotojus, technines apžiūras, kuro korteles ir jų priskyrimus.
              </Text>
              <Button
                variant="subtle"
                rightSection={<ArrowRight size={16} />}
                component={Link}
                to={ROUTES.SETTINGS_MIGRATION}
              >
                Atidaryti perkėlimą
              </Button>
            </Stack>
          </Card>
        </Tabs.Panel>
      </Tabs>
      <Modal opened={ferryPriceOpen} onClose={() => setFerryPriceOpen(false)} title="Keltų kainynas" size="sm" padding={24}>
        <Stack gap="md">
          <NumberInput label="Komplektas (€)" value={ferryPriceForm.komplektas} onChange={(v) => setFerryPriceForm({ ...ferryPriceForm, komplektas: Number(v) ?? 0 })} min={0} step={10} />
          <NumberInput label="Tik puspriekabė (€)" value={ferryPriceForm.puspriekabe} onChange={(v) => setFerryPriceForm({ ...ferryPriceForm, puspriekabe: Number(v) ?? 0 })} min={0} step={10} />
          <Group justify="flex-end">
            <Button variant="subtle" onClick={() => setFerryPriceOpen(false)}>Atšaukti</Button>
            <Button onClick={() => { setFerryPriceOpen(false); notifications.show({ message: 'Kainynas atnaujintas', color: 'green' }); }}>Išsaugoti</Button>
          </Group>
        </Stack>
      </Modal>

      {/* Classifier modal — handles all reference list types */}
      <Modal
        opened={classifierModal !== null}
        onClose={() => setClassifierModal(null)}
        title={classifierModal ?? ''}
        size={classifierModal === 'Kuro normos pagal modelį' ? 'lg' : 'sm'}
        padding={24}
      >
        {classifierModal === 'Kuro normos pagal modelį' ? (
          <Stack gap="md">
            <Table>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Modelis</Table.Th>
                  <Table.Th style={{ textAlign: 'right' }}>Norma l/100 km</Table.Th>
                  <Table.Th style={{ width: 80 }} />
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {normsByModel.map((item) => (
                  <Table.Tr key={item.id}>
                    <Table.Td>
                      {editingNormId === item.id ? (
                        <TextInput
                          value={item.model}
                          onChange={(e) => setNormsByModel(normsByModel.map(n => n.id === item.id ? { ...n, model: e.currentTarget.value } : n))}
                          size="xs"
                        />
                      ) : (
                        <Text fw={500}>{`${item.make} ${item.model}`.trim()}</Text>
                      )}
                    </Table.Td>
                    <Table.Td style={{ textAlign: 'right' }}>
                      {editingNormId === item.id ? (
                        <NumberInput
                          value={item.norm}
                          onChange={(v) => setNormsByModel(normsByModel.map(n => n.id === item.id ? { ...n, norm: Number(v) || 0 } : n))}
                          size="xs"
                          min={0}
                          style={{ width: 100, marginLeft: 'auto' }}
                        />
                      ) : (
                        <Text style={{ fontVariantNumeric: 'tabular-nums' }}>{item.norm}</Text>
                      )}
                    </Table.Td>
                    <Table.Td>
                      <Group gap={4} wrap="nowrap">
                        {editingNormId === item.id ? (
                          <ActionIcon variant="subtle" size={28} onClick={() => setEditingNormId(null)}>
                            <Check size={14} />
                          </ActionIcon>
                        ) : (
                          <ActionIcon variant="subtle" size={28} onClick={() => setEditingNormId(item.id)}>
                            <Pencil size={14} />
                          </ActionIcon>
                        )}
                        <ActionIcon variant="subtle" color="red" size={28} onClick={() => setNormsByModel(normsByModel.filter(n => n.id !== item.id))}>
                          <Trash size={14} />
                        </ActionIcon>
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
            <Divider />
            <Group gap="sm" align="flex-end">
              <TextInput
                label="Modelis"
                placeholder="Naujas modelis"
                value={newNormModel}
                onChange={(e) => setNewNormModel(e.currentTarget.value)}
                style={{ flex: 1 }}
              />
              <NumberInput
                label="Norma l/100 km"
                value={newNormValue}
                onChange={(v) => setNewNormValue(Number(v) || 0)}
                min={0}
                style={{ width: 140 }}
              />
              <Button onClick={() => {
                if (newNormModel.trim()) {
                  setNormsByModel([...normsByModel, { id: `fnm-new-${Date.now()}`, make: '', model: newNormModel.trim(), norm: newNormValue }]);
                  setNewNormModel('');
                  setNewNormValue(28);
                }
              }}>Pridėti</Button>
            </Group>
            <Group justify="flex-end">
              <Button variant="subtle" onClick={() => setClassifierModal(null)}>Atšaukti</Button>
              <Button onClick={() => {
                dataStore.fuelNormsByModel = normsByModel.map(n => ({ ...n }));
                queryClient.invalidateQueries({ queryKey: ['fuel-norms-by-model'] });
                setClassifierModal(null);
                notifications.show({ message: 'Kuro normos išsaugotos', color: 'green' });
              }}>Išsaugoti</Button>
            </Group>
          </Stack>
        ) : (
          <Stack gap="md">
            {(classifierModal === 'Padėklų tipai' ? dataStore.palletTypes : classifierModal === 'Kuro tiekėjai' ? dataStore.fuelSuppliers.map(s => s.name) : (classifierValues[classifierModal ?? ''] ?? [])).map((value) => (
              <Group key={value} justify="space-between">
                <Text>{value}</Text>
                <ActionIcon
                  variant="subtle"
                  color="red"
                  size={28}
                  onClick={() => {
                    if (classifierModal === 'Padėklų tipai') {
                      dataStore.palletTypes = dataStore.palletTypes.filter(t => t !== value);
                      queryClient.invalidateQueries({ queryKey: ['pallet-types'] });
                    } else if (classifierModal === 'Kuro tiekėjai') {
                      dataStore.fuelSuppliers = dataStore.fuelSuppliers.filter(s => s.name !== value);
                      queryClient.invalidateQueries({ queryKey: ['fuel-suppliers'] });
                    } else {
                      setClassifierValues({
                        ...classifierValues,
                        [classifierModal ?? '']: (classifierValues[classifierModal ?? ''] ?? []).filter(v => v !== value),
                      });
                    }
                  }}
                >
                  <Trash size={14} />
                </ActionIcon>
              </Group>
            ))}
            <Divider />
            <Group gap="sm">
              <TextInput
                placeholder="Nauja reikšmė"
                value={newClassifierValue}
                onChange={(e) => setNewClassifierValue(e.currentTarget.value)}
                style={{ flex: 1 }}
              />
              <Button onClick={() => {
                if (newClassifierValue.trim()) {
                  if (classifierModal === 'Padėklų tipai') {
                      dataStore.palletTypes = [...dataStore.palletTypes, newClassifierValue.trim()];
                      queryClient.invalidateQueries({ queryKey: ['pallet-types'] });
                  } else if (classifierModal === 'Kuro tiekėjai') {
                    dataStore.fuelSuppliers = [...dataStore.fuelSuppliers, { id: dataStore.nextId('fs'), name: newClassifierValue.trim(), country: '—', active: true }];
                    queryClient.invalidateQueries({ queryKey: ['fuel-suppliers'] });
                  } else {
                    setClassifierValues({
                      ...classifierValues,
                      [classifierModal ?? '']: [...(classifierValues[classifierModal ?? ''] ?? []), newClassifierValue.trim()],
                    });
                  }
                  setNewClassifierValue('');
                }
              }}>Pridėti</Button>
            </Group>
          </Stack>
        )}
      </Modal>
    </Box>
  );
}
