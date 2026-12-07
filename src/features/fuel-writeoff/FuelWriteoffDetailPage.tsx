import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Card, Group, Button, Box, Text, Stack, Divider, Alert, Modal, Table, TextInput, Textarea, NumberInput } from '@mantine/core';
import { ArrowLeft, Check, Printer, Download, Warning, LockSimple } from '@phosphor-icons/react';
import { useState, useRef, useEffect } from 'react';
import { downloadElementAsPdf, printElement } from '@/utils/documents';
import { useGetFuelWriteoffById, useUpdateFuelWriteoff, useApproveFuelWriteoff } from './api/hooks';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card as UICard, DetailGrid } from '@/components/ui';
import { notifications } from '@mantine/notifications';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatLitres } from '@/utils/format';

export default function FuelWriteoffDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { data: writeoff, isLoading } = useGetFuelWriteoffById(id);
  const updateMut = useUpdateFuelWriteoff();
  const approveMut = useApproveFuelWriteoff();
  const [printOpen, setPrintOpen] = useState(searchParams.get('print') === 'true');
  const docRef = useRef<HTMLDivElement>(null);
  const [pendingDoc, setPendingDoc] = useState<'download' | 'print' | null>(null);
  useEffect(() => {
    if (!pendingDoc || !printOpen) return;
    const t = window.setTimeout(() => {
      if (pendingDoc === 'download') void downloadElementAsPdf(docRef.current, `Kuro_nurasymas_${writeoff?.number ?? ''}.pdf`);
      else printElement(docRef.current, `Kuro nurašymas ${writeoff?.number ?? ''}`);
      setPendingDoc(null);
    }, 350);
    return () => window.clearTimeout(t);
  }, [pendingDoc, printOpen]);
  const [editBalance, setEditBalance] = useState<'opening' | 'closing' | null>(null);
  const [balanceValue, setBalanceValue] = useState<number | null>(null);
  const [balanceExplanation, setBalanceExplanation] = useState('');

  if (isLoading) return <Text c="var(--color-text-hint)">Kraunama...</Text>;
  if (!writeoff) return <Text>Dokumentas nerastas</Text>;

  const canCalculate = writeoff.openingBalance !== null && writeoff.closingBalance !== null;
  const calculatedQuantity = canCalculate ? (writeoff.openingBalance! + writeoff.fuelReceived - writeoff.closingBalance!) : null;

  const fmtQty = (v: number | null) => (v === null ? '—' : formatLitres(v));
  const isApproved = writeoff.status === 'Patvirtinta';

  const handleSaveBalance = () => {
    if (!id || !editBalance) return;
    const data = editBalance === 'opening'
      ? { openingBalance: balanceValue, openingBalanceExplanation: balanceExplanation, openingBalanceSource: 'Rankiniu būdu patvirtinta' }
      : { closingBalance: balanceValue, closingBalanceSource: 'Rankiniu būdu patvirtinta' };
    updateMut.mutateAsync({ id, data }).then(() => setEditBalance(null));
  };

  return (
    <Box>
      <PageHeader
        title={writeoff.number}
        code="E27"
        showBack
        breadcrumbs={[{ label: 'Kuro nurašymas', href: '/kuro-nurasymas' }, { label: writeoff.number }]}
        actions={[
          ...(!isApproved && canCalculate ? [{ label: 'Patvirtinti', icon: <Check size={16} />, variant: 'primary' as const, onClick: () => id && approveMut.mutateAsync(id) }] : []),
          ...(isApproved ? [{ label: 'Atsisiųsti PDF', icon: <Download size={16} />, variant: 'primary' as const, onClick: () => { setPrintOpen(true); setPendingDoc('download'); } }] : []),
          ...(!isApproved ? [{ label: 'Atsisiųsti PDF', icon: <Download size={16} />, variant: 'secondary' as const, onClick: () => { setPrintOpen(true); setPendingDoc('download'); } }] : []),
          { label: 'Spausdinti', icon: <Printer size={16} />, variant: 'secondary' as const, onClick: () => { setPrintOpen(true); setPendingDoc('print'); } },
          ...(!isApproved && !canCalculate ? [{ label: 'Patvirtinti', icon: <Check size={16} />, variant: 'tertiary' as const, onClick: () => { notifications.show({ message: 'Trūksta likučio — patvirtinimas negalimas. Įveskite pradžios ir pabaigos likutį.', color: 'red' }); } }] : []),
        ]}
      />

      {isApproved && (
        <Alert icon={<LockSimple size={16} />} color="green" variant="light" mb="md">
          Dokumentas patvirtintas ir tik skaitomas.
        </Alert>
      )}

      {!canCalculate && (
        <Alert icon={<Warning size={16} />} color="red" variant="light" mb="md">
          Trūksta likučio — skaičiavimas negalimas. {writeoff.openingBalance === null && 'Pradžios likutis neįvestas. '} {writeoff.closingBalance === null && 'Pabaigos likutis neįvestas. '} Patvirtinimas blokuojamas.
        </Alert>
      )}

      <Group gap={24} align="flex-start" wrap="wrap">
        <Box style={{ flex: 2, minWidth: 0, flexBasis: 600 }}>
          <Stack gap={24}>
      {/* Three likučių cards with equal height and aligned tops */}
      <Card radius="sm">
        <Stack gap="md">
          <Text fw={600} fz="18px" c="var(--color-text-strong)">Skaičiavimas</Text>
          <Group gap="md" grow align="stretch">
            <Box style={{ border: '1px solid var(--color-border)', borderRadius: 8, padding: 16, display: 'flex', flexDirection: 'column' }}>
              <Text fz="13px" c="var(--color-text-hint)">Pradžios likutis</Text>
              {writeoff.openingBalance !== null ? (
                <Text fw={500} fz="16px">{formatLitres(writeoff.openingBalance)}</Text>
              ) : (
                <Text c="var(--color-error)" fz="15px">Trūksta</Text>
              )}
              <Text fz="13px" c="var(--color-text-hint)" mt="auto">{writeoff.openingBalanceSource || '—'}</Text>
              {writeoff.openingBalanceDate && <Text fz="13px" c="var(--color-text-hint)">{formatDate(writeoff.openingBalanceDate)}</Text>}
              {writeoff.openingBalanceExplanation && <Text fz="13px" c="var(--color-text-hint)">Paaiškinimas: {writeoff.openingBalanceExplanation}</Text>}
              {!isApproved && (
                <Button size="xs" variant="subtle" mt="auto" onClick={() => { setEditBalance('opening'); setBalanceValue(writeoff.openingBalance); setBalanceExplanation(writeoff.openingBalanceExplanation); }} style={{ alignSelf: 'flex-start' }}>
                  {writeoff.openingBalance === null ? 'Įvesti' : 'Keisti'}
                </Button>
              )}
            </Box>
            <Box style={{ border: '1px solid var(--color-border)', borderRadius: 8, padding: 16, display: 'flex', flexDirection: 'column' }}>
              <Text fz="13px" c="var(--color-text-hint)">Gautas kuras</Text>
              <Text fw={500} fz="16px">{formatLitres(writeoff.fuelReceived)}</Text>
              <Text fz="13px" c="var(--color-text-hint)" mt="auto">{writeoff.transactionRows.length} operacijų</Text>
            </Box>
            <Box style={{ border: '1px solid var(--color-border)', borderRadius: 8, padding: 16, display: 'flex', flexDirection: 'column' }}>
              <Text fz="13px" c="var(--color-text-hint)">Pabaigos likutis</Text>
              {writeoff.closingBalance !== null ? (
                <Text fw={500} fz="16px">{formatLitres(writeoff.closingBalance)}</Text>
              ) : (
                <Text c="var(--color-error)" fz="15px">Trūksta</Text>
              )}
              <Text fz="13px" c="var(--color-text-hint)" mt="auto">{writeoff.closingBalanceSource || '—'}</Text>
              {writeoff.closingBalanceDate && <Text fz="13px" c="var(--color-text-hint)">{formatDate(writeoff.closingBalanceDate)}</Text>}
              {!isApproved && (
                <Button size="xs" variant="subtle" mt="auto" onClick={() => { setEditBalance('closing'); setBalanceValue(writeoff.closingBalance); setBalanceExplanation(''); }} style={{ alignSelf: 'flex-start' }}>
                  {writeoff.closingBalance === null ? 'Įvesti' : 'Keisti'}
                </Button>
              )}
            </Box>
          </Group>
          <Divider />
          <Group gap="md" grow>
            <Box>
              <Text fz="13px" c="var(--color-text-hint)">Nurašymo kiekis</Text>
              {calculatedQuantity !== null ? (
                <Text fw={700} fz="24px" c="var(--color-accent)">{formatLitres(calculatedQuantity)}</Text>
              ) : (
                <Text c="var(--color-error)" fz="15px">Neskaičiuota — trūksta likučio</Text>
              )}
            </Box>
            <Box>
              <Text fz="13px" c="var(--color-text-hint)">Skaičiavimo formulė</Text>
              <Text fz="13px">{fmtQty(writeoff.openingBalance)} + {fmtQty(writeoff.fuelReceived)} − {fmtQty(writeoff.closingBalance)} = {calculatedQuantity !== null ? formatLitres(calculatedQuantity) : '—'}</Text>
            </Box>
          </Group>
        </Stack>
      </Card>

      <Card radius="sm">
        <Stack gap="md">
          <Text fw={600} fz="18px" c="var(--color-text-strong)">Gauto kuro operacijos</Text>
          <Table>
            <Table.Thead><Table.Tr><Table.Th>Data</Table.Th><Table.Th>Tiekėjas</Table.Th><Table.Th>Litrai</Table.Th></Table.Tr></Table.Thead>
            <Table.Tbody>
              {writeoff.transactionRows.map(r => (
                <Table.Tr key={r.id}><Table.Td>{formatDate(r.date)}</Table.Td><Table.Td>{r.supplier}</Table.Td><Table.Td>{formatLitres(r.litres)}</Table.Td></Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Stack>
      </Card>

          </Stack>
        </Box>
        <Box style={{ flex: 1, minWidth: 300, maxWidth: 420, flexBasis: 320 }}>
          <Stack gap={24}>
            <UICard title="Suvestinė">
              <Text fz="13px" fw={500} c="var(--color-text-secondary)">Nurašomas kiekis</Text>
              <Text fz="28px" fw={700} c={calculatedQuantity !== null ? 'var(--color-text-strong)' : 'var(--color-error)'} mb={16}>
                {calculatedQuantity !== null ? formatLitres(calculatedQuantity) : 'Neskaičiuota'}
              </Text>
              <DetailGrid columns={{ base: 1, md: 1, lg: 1 }} items={[
                { label: 'Transportas', value: `${writeoff.vehiclePlate} (${writeoff.vehicleType})` },
                { label: 'Kuro produktas', value: writeoff.fuelProduct },
                { label: 'Laikotarpis', value: `${formatDate(writeoff.periodStart)} – ${formatDate(writeoff.periodEnd)}` },
              ]} />
              <Button variant="default" fullWidth mt={20} leftSection={<Printer size={16} />} onClick={() => setPrintOpen(true)}>Peržiūrėti dokumentą</Button>
            </UICard>
            <UICard title="Tvirtinimas">
              <DetailGrid columns={{ base: 1, md: 1, lg: 1 }} items={[
                { label: 'Rengia', value: writeoff.preparerName },
                { label: 'Tvirtina', value: writeoff.approverName ?? '—' },
                ...(writeoff.notes ? [{ label: 'Pastabos', value: writeoff.notes }] : []),
              ]} />
              <Text fz="13px" c="var(--color-text-muted)" mt={16}>Sukurta {formatDate(writeoff.createdAt)} · Atnaujinta {formatDate(writeoff.updatedAt)} · SALŪNĖ sistema</Text>
            </UICard>
          </Stack>
        </Box>
      </Group>

      <Alert color="blue" variant="light">
        <Text fz="13px">Vilkikų ir puspriekabių likučiai niekada nėra sujungiami. Trūkstama likučio reikšmė niekada nėra pakeičiama nuliu. Kuro pildymo palyginimo rezultatai ir nurašymo likutis yra skirtingi procesai.</Text>
      </Alert>

      <Modal opened={!!editBalance && !isApproved} onClose={() => setEditBalance(null)} title={editBalance === 'opening' ? 'Įvesti pradžios likutį' : 'Įvesti pabaigos likutį'} size="sm">
        <Stack gap="md">
          <NumberInput label="Litrai" value={balanceValue ?? undefined} onChange={(v) => setBalanceValue(Number(v) ?? null)} />
          {editBalance === 'opening' && (
            <Textarea label="Paaiškinimas" value={balanceExplanation} onChange={(e) => setBalanceExplanation(e.currentTarget.value)} autosize minRows={2} placeholder="Kodėl įvedama rankiniu būdu?" />
          )}
          <Group justify="flex-end">
            <Button variant="subtle" onClick={() => setEditBalance(null)}>Atšaukti</Button>
            <Button onClick={handleSaveBalance} loading={updateMut.isPending}>Išsaugoti</Button>
          </Group>
        </Stack>
      </Modal>

      <Modal opened={printOpen} onClose={() => setPrintOpen(false)} title="Kuro nurašymo dokumentas" size="lg">
        <Box ref={docRef} style={{ backgroundColor: '#ffffff', border: '1px solid var(--color-border)', borderRadius: 4, padding: 48, minHeight: 600 }}>
          <Stack gap="sm">
            <Group justify="space-between" align="flex-start">
              <Box>
                <Text fw={700} fz="16px">SALŪNĖ UAB</Text>
                <Text fz="13px" c="dimmed">Įmonės kodas: 000000000</Text>
              </Box>
              <Box style={{ textAlign: 'right' }}>
                <Text fw={700} fz="15px">KURO NURAŠYMO DOKUMENTAS</Text>
                <Text fz="13px">Nr. {writeoff.number}</Text>
              </Box>
            </Group>
            <Divider my="xs" />
            <Group gap="md" grow>
              <Box><Text fz="13px" c="dimmed">Laikotarpis</Text><Text fz="13px">{formatDate(writeoff.periodStart)} – {formatDate(writeoff.periodEnd)}</Text></Box>
              <Box><Text fz="13px" c="dimmed">Transportas</Text><Text fz="13px">{writeoff.vehiclePlate}</Text></Box>
              <Box><Text fz="13px" c="dimmed">Produktas</Text><Text fz="13px">{writeoff.fuelProduct}</Text></Box>
            </Group>
            <Divider my="xs" />
            <Table>
              <Table.Thead><Table.Tr><Table.Th>Eilutė</Table.Th><Table.Th>Šaltinis</Table.Th><Table.Th>Kiekis (l)</Table.Th></Table.Tr></Table.Thead>
              <Table.Tbody>
                <Table.Tr><Table.Td>Pradžios likutis</Table.Td><Table.Td>{writeoff.openingBalanceSource || '—'}</Table.Td><Table.Td>{fmtQty(writeoff.openingBalance)}</Table.Td></Table.Tr>
                <Table.Tr><Table.Td>Gautas kuras</Table.Td><Table.Td>{writeoff.transactionRows.length} operacijų</Table.Td><Table.Td>{formatLitres(writeoff.fuelReceived)}</Table.Td></Table.Tr>
                <Table.Tr><Table.Td>Pabaigos likutis</Table.Td><Table.Td>{writeoff.closingBalanceSource || '—'}</Table.Td><Table.Td>{fmtQty(writeoff.closingBalance)}</Table.Td></Table.Tr>
                <Table.Tr><Table.Td fw={600}>Nurašymo kiekis</Table.Td><Table.Td>Skaičiuota</Table.Td><Table.Td fw={600}>{calculatedQuantity != null ? formatLitres(calculatedQuantity) : '—'}</Table.Td></Table.Tr>
              </Table.Tbody>
            </Table>
            <Divider my="sm" />
            <Group gap="md" grow>
              <Box>
                <Text fz="13px" c="dimmed">Rengia</Text>
                <Box style={{ borderTop: '1px solid #000', marginTop: 24, paddingTop: 4 }}>
                  <Text fz="13px">{writeoff.preparerName || '—'}</Text>
                </Box>
              </Box>
              <Box>
                <Text fz="13px" c="dimmed">Tvirtina</Text>
                <Box style={{ borderTop: '1px solid #000', marginTop: 24, paddingTop: 4 }}>
                  <Text fz="13px">{writeoff.approverName ?? '—'}</Text>
                </Box>
              </Box>
            </Group>
          </Stack>
        </Box>
        <Group justify="flex-end" mt="md">
          <Button variant="default" leftSection={<Printer size={16} />} onClick={() => printElement(docRef.current, `Kuro nurašymas ${writeoff.number}`)}>Spausdinti</Button>
          <Button leftSection={<Download size={16} />} onClick={() => void downloadElementAsPdf(docRef.current, `Kuro_nurasymas_${writeoff.number}.pdf`)}>Atsisiųsti PDF</Button>
        </Group>
      </Modal>
    </Box>
  );
}
