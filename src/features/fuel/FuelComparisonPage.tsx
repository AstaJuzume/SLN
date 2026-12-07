import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Group, Button, Box, Text, Stack, Divider, Textarea, Alert, SimpleGrid, Modal, Select, NumberInput } from '@mantine/core';
import { Warning, Play, FloppyDisk, Link as LinkIcon, Paperclip, ChatTeardropText, CheckCircle, ArrowsClockwise } from '@phosphor-icons/react';
import { useGetFuelTransactionById, useStartReview, useSaveReviewNote, useLinkTransaction, useMoveFuelToTrailer } from './api/hooks';
import { useGetTrailers, useGetTrucks } from '@/lib/hooks';
import type { VehicleType } from '@/lib/types';
import { needsFuelAllocationReview, fuelCheckThreshold } from './fuel-allocation';
import { PageHeader } from '@/components/ui/PageHeader';
import { notifications } from '@mantine/notifications';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDateTime, formatLitres, formatCurrency } from '@/utils/format';

export default function FuelComparisonPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: txn, isLoading } = useGetFuelTransactionById(id);
  const startReviewMut = useStartReview();
  const saveNoteMut = useSaveReviewNote();
  const linkMut = useLinkTransaction();
  const [noteText, setNoteText] = useState('');
  const { data: trailers } = useGetTrailers();
  const { data: trucks } = useGetTrucks();
  const moveFuel = useMoveFuelToTrailer();
  const [moving, setMoving] = useState(false);
  const [trailerId, setTrailerId] = useState<string | null>(null);
  const [litres, setLitres] = useState<number | string>('');
  const [linking, setLinking] = useState(false);
  const [vehicleId, setVehicleId] = useState<string | null>(null);


  if (isLoading) return <Text c="var(--color-text-hint)">Kraunama...</Text>;
  if (!txn) return <Text>Operacija nerasta</Text>;

  const handleSaveNote = () => {
    if (!id || !noteText) return;
    saveNoteMut.mutateAsync({ id, note: noteText }).then(() => setNoteText(''));
  };

  const isTruck = txn.vehicleType === 'Vilkikas';
  // Trucks get location only from "e. transportas" — no fuel telemetry is available,
  // so any truck transaction is always treated as "Trūksta duomenų" regardless of seed data.
  const effectiveResult = isTruck ? 'Trūksta duomenų' : txn.comparisonResult;
  const isMismatch = effectiveResult === 'Kiekio neatitikimas';
  const isUnlinked = txn.comparisonResult === 'Nesusieta operacija';
  const vehicles = [
    ...(trucks ?? []).filter(vehicle => vehicle.active).map(vehicle => ({ ...vehicle, type: 'Vilkikas' as VehicleType })),
    ...(trailers ?? []).filter(vehicle => vehicle.active).map(vehicle => ({ ...vehicle, type: 'Puspriekabė' as VehicleType })),
  ];
  const selectedVehicle = vehicles.find(vehicle => vehicle.id === vehicleId);

  return (
    <Box>
      <PageHeader
        title={txn.originalTransactionId}
        code="E21"
        showBack
        breadcrumbs={[{ label: 'Kuras', href: '/kuras' }, { label: txn.originalTransactionId }]}
        status={<StatusBadge status={effectiveResult} />}
        actions={[
          ...(txn.reviewProgress === 'Neperžiūrėta' ? [{ label: 'Pradėti patikrą', icon: <Play size={16} />, variant: 'primary' as const, onClick: () => id && startReviewMut.mutateAsync(id) }] : []),
          ...(txn.reviewProgress === 'Tikrinama' ? [{ label: 'Užbaigti patikrą', icon: <CheckCircle size={16} />, variant: 'primary' as const, onClick: () => { if (txn.reviewNotes.length === 0) { notifications.show({ message: 'Pridėkite bent vieną peržiūros pastabą prieš užbaigdami', color: 'red' }); return; } notifications.show({ message: 'Patikra užbaigta', color: 'green' }); navigate('/kuras'); } }] : []),
          ...(txn.reviewProgress === 'Peržiūrėta' ? [{ label: 'Pakartoti palyginimą', icon: <ArrowsClockwise size={16} />, variant: 'primary' as const, onClick: () => notifications.show({ message: 'Pakartotinas palyginimas – demo', color: 'blue' }) }] : []),
          { label: 'Pridėti paaiškinimą', icon: <ChatTeardropText size={16} />, variant: 'secondary' as const, onClick: () => { if (!noteText) { document.getElementById('review-note-input')?.focus(); return; } handleSaveNote(); } },
          { label: 'Pridėti priedą', icon: <Paperclip size={16} />, variant: 'secondary' as const, onClick: () => notifications.show({ message: 'Priedo pridėjimas – demo', color: 'blue' }) },
          ...(isUnlinked ? [{ label: 'Susieti su transportu', icon: <LinkIcon size={16} />, variant: 'tertiary' as const, onClick: () => setLinking(true) }] : []),
        ]}
      />

      <Modal opened={linking} onClose={() => setLinking(false)} title="Susieti kuro operaciją su transportu">
        <Stack>
          <Select label="Transportas" searchable value={vehicleId} onChange={setVehicleId}
            data={vehicles.map(vehicle => ({ value: vehicle.id, label: `${vehicle.type} · ${vehicle.plate}` }))} />
          <Button loading={linkMut.isPending} disabled={!selectedVehicle} onClick={() => {
            if (!id || !selectedVehicle) return;
            linkMut.mutate({ id, vehicleId: selectedVehicle.id, vehicleType: selectedVehicle.type, vehiclePlate: selectedVehicle.plate },
              { onSuccess: () => setLinking(false) });
          }}>Išsaugoti susiejimą</Button>
        </Stack>
      </Modal>
      {needsFuelAllocationReview(txn) && <Alert color="orange" icon={<Warning size={16} />} mb="md">
        Vilkikui priskirta mažiau nei {fuelCheckThreshold} l. Patikrinkite, ar visas kuras arba jo dalis buvo pilta į puspriekabę.
      </Alert>}
      {(isTruck && txn.litres > 0) && <Button mb="md" variant="outline" onClick={() => { setTrailerId(null); setLitres(txn.litres); setMoving(true); }}>Perskirstyti į puspriekabę</Button>}
      <Modal opened={moving} onClose={() => setMoving(false)} title="Perskirstyti kurą į puspriekabę">
        <Stack>
          <Select label="Puspriekabė" searchable data={(trailers ?? []).filter(item => item.active).map(item => ({ value: item.id, label: item.plate }))} value={trailerId} onChange={setTrailerId} />
          <NumberInput label="Perskirstomas kiekis (l)" value={litres} onChange={setLitres} min={0.01} max={txn.litres} decimalScale={2} />
          <Text size="sm" c="dimmed">Pasirinkus dalį kiekio, suma padalijama proporcingai, o likutis lieka vilkikui.</Text>
          <Button loading={moveFuel.isPending} disabled={!trailerId || typeof litres !== 'number' || litres <= 0 || litres > txn.litres} onClick={() => {
            if (!id || !trailerId || typeof litres !== 'number') return;
            moveFuel.mutate({ id, trailerId, litres }, { onSuccess: () => setMoving(false) });
          }}>Išsaugoti perskirstymą</Button>
        </Stack>
      </Modal>
      <Card radius="sm" mb="md" style={{ backgroundColor: 'var(--color-surface)' }}>
        <SimpleGrid cols={{ base: 2, xl: 3 }} spacing="md">
          <Stack gap={2}><Text fz="13px" c="var(--color-text-hint)">Transportas</Text><Text fw={500}>{txn.vehiclePlate ?? 'Nesusieta'}</Text></Stack>
          <Stack gap={2}><Text fz="13px" c="var(--color-text-hint)">Tipas</Text><Text>{txn.vehicleType ?? '—'}</Text></Stack>
          <Stack gap={2}><Text fz="13px" c="var(--color-text-hint)">Kortelė</Text><Text>{txn.cardIdentifier}</Text></Stack>
          <Stack gap={2}><Text fz="13px" c="var(--color-text-hint)">Tiekėjo data</Text><Text>{formatDateTime(`${txn.date}T${txn.time}:00`)}</Text></Stack>
          <Stack gap={2}><Text fz="13px" c="var(--color-text-hint)">Rezultatas</Text><StatusBadge status={effectiveResult} /></Stack>
          <Stack gap={2}><Text fz="13px" c="var(--color-text-hint)">Peržiūra</Text><StatusBadge status={txn.reviewProgress} /></Stack>
        </SimpleGrid>
      </Card>

      <Group gap="md" align="flex-start">
        <Box style={{ flex: 1 }}>
          <Card radius="sm" mb="md">
            <Text fw={500} mb="sm">Tiekėjo duomenys</Text>
            <SimpleGrid cols={{ base: 2, xl: 3 }} spacing="md">
              <Stack gap={2}><Text fz="13px" c="var(--color-text-hint)">Operacijos ID</Text><Text fz="13px">{txn.originalTransactionId}</Text></Stack>
              <Stack gap={2}><Text fz="13px" c="var(--color-text-hint)">Data ir laikas</Text><Text fz="13px">{formatDateTime(`${txn.date}T${txn.time}:00`)}</Text></Stack>
              <Stack gap={2}><Text fz="13px" c="var(--color-text-hint)">Vieta</Text><Text fz="13px">{txn.location}</Text></Stack>
              <Stack gap={2}><Text fz="13px" c="var(--color-text-hint)">Produktas</Text><Text fz="13px">{txn.product}</Text></Stack>
              <Stack gap={2}><Text fz="13px" c="var(--color-text-hint)">Litrai</Text><Text fw={500} fz="16px">{formatLitres(txn.litres)}</Text></Stack>
              <Stack gap={2}><Text fz="13px" c="var(--color-text-hint)">Suma</Text><Text fz="13px" style={{ fontVariantNumeric: 'tabular-nums' }}>{formatCurrency(txn.amount, txn.currency)}</Text></Stack>
              {txn.sourceDocLink && <Stack gap={2}><Text fz="13px" c="var(--color-text-hint)">Šaltinio dokumentas</Text><Text fz="13px" c="var(--color-accent)">{txn.sourceDocLink}</Text></Stack>}
            </SimpleGrid>
          </Card>
        </Box>

        <Box style={{ flex: 1 }}>
          <Card radius="sm" mb="md">
            <Text fw={500} mb="sm">Telemetrijos duomenys</Text>
            {isTruck ? (
              <Text c="var(--color-text-hint)">Vilkikams kuro telemetrijos duomenys neprieinami — bakų lygio matavimai teikiami tik puspriekabių agregatams (Schmitz).</Text>
            ) : txn.telemetrySource ? (
              <Stack gap="md">
                <SimpleGrid cols={{ base: 2, xl: 3 }} spacing="md">
                  <Stack gap={2}><Text fz="13px" c="var(--color-text-hint)">Šaltinis</Text><Text fz="13px">{txn.telemetrySource}</Text></Stack>
                  <Stack gap={2}><Text fz="13px" c="var(--color-text-hint)">Pildymo laikas</Text><Text fz="13px">{formatDateTime(txn.telemetryFillTime)}</Text></Stack>
                  <Stack gap={2}><Text fz="13px" c="var(--color-text-hint)">Palyginami litrai</Text><Text fw={500} fz="16px">{txn.telemetryLitres != null ? formatLitres(txn.telemetryLitres) : '—'}</Text></Stack>
                  <Stack gap={2}><Text fz="13px" c="var(--color-text-hint)">Matavimo laikai</Text><Text fz="13px">{txn.telemetryMeasurementTimes ?? '—'}</Text></Stack>
                </SimpleGrid>
                {txn.telemetryBefore != null && txn.telemetryAfter != null && (() => {
                  const maxLevel = Math.max(txn.telemetryBefore, txn.telemetryAfter, 1);
                  return (
                    <Box>
                      <Text fz="13px" c="var(--color-text-hint)" mb="xs">Bako lygio pokytis</Text>
                      <Stack gap="xs">
                        <Box>
                          <Group justify="space-between" mb={2}>
                            <Text fz="13px" c="var(--color-text-hint)">Prieš</Text>
                            <Text fz="13px" fw={500}>{formatLitres(txn.telemetryBefore)}</Text>
                          </Group>
                          <Box style={{ height: 8, backgroundColor: 'var(--color-row-hover)', borderRadius: 4, overflow: 'hidden' }}>
                            <Box style={{ height: '100%', width: `${Math.min(100, (txn.telemetryBefore / maxLevel) * 100)}%`, backgroundColor: 'var(--color-text-hint)' }} />
                          </Box>
                        </Box>
                        <Box>
                          <Group justify="space-between" mb={2}>
                            <Text fz="13px" c="var(--color-text-hint)">Po</Text>
                            <Text fz="13px" fw={500}>{formatLitres(txn.telemetryAfter)}</Text>
                          </Group>
                          <Box style={{ height: 8, backgroundColor: 'var(--color-row-hover)', borderRadius: 4, overflow: 'hidden' }}>
                            <Box style={{ height: '100%', width: `${Math.min(100, (txn.telemetryAfter / maxLevel) * 100)}%`, backgroundColor: 'var(--color-accent)' }} />
                          </Box>
                        </Box>
                      </Stack>
                    </Box>
                  );
                })()}
              </Stack>
            ) : (
              <Text c="var(--color-text-hint)">Trūksta duomenų — nėra tinkamų telemetrijos matavimų.</Text>
            )}
          </Card>
        </Box>
      </Group>

      <Card radius="sm" mb="md">
        <Text fw={500} mb="sm">Palyginimo rezultatas</Text>
        <Stack gap="xs">
          <SimpleGrid cols={{ base: 2, xl: 3 }} spacing="md">
            <Stack gap={2}><Text fz="13px" c="var(--color-text-hint)">Tiekėjo kiekis</Text><Text fw={500}>{formatLitres(txn.litres)}</Text></Stack>
            <Stack gap={2}><Text fz="13px" c="var(--color-text-hint)">Telemetrijos kiekis</Text><Text fw={500}>{!isTruck && txn.telemetryLitres != null ? formatLitres(txn.telemetryLitres) : '—'}</Text></Stack>
            <Stack gap={2}><Text fz="13px" c="var(--color-text-hint)">Skirtumas</Text><Text fw={500} c={!isTruck && txn.difference != null ? (Math.abs(txn.difference) > 5 ? 'var(--color-error)' : 'var(--color-success)') : undefined}>{!isTruck && txn.difference != null ? formatLitres(txn.difference) : '—'}</Text></Stack>
          </SimpleGrid>
          <Divider />
          {!isTruck && <Text fz="13px">Demo tolerancijos taisyklė (puspriekabės agregatas): leidžiamas skirtumas 5 l, laiko langas 30 min.</Text>}
          {isMismatch && (
            <Alert icon={<Warning size={16} />} color="red" variant="light">
              Kiekio neatitikimas: {formatLitres(txn.difference ?? 0)} skirtumas. Skirtumas yra peržiūros signalas — sistema nenustato priežasties vien pagal skaičių.
            </Alert>
          )}
          {effectiveResult === 'Trūksta duomenų' && (
            <Alert color="gray" variant="light">
              Palyginimas negalimas — trūksta telemetrijos duomenų. Bakų lygio pokytis nėra automatiškai lygus pilamo kuro kiekiui.
            </Alert>
          )}
        </Stack>
      </Card>

      <Card radius="sm" mb="md">
        <Text fw={500} mb="md">Įvykių laiko juosta</Text>
        {(() => {
          const events: { time: string; label: string }[] = [
            { time: `${txn.date}T${txn.time}:00`, label: 'Tiekėjo operacija' },
          ];
          if (txn.telemetryFillTime) {
            events.push({ time: txn.telemetryFillTime, label: 'Telemetrijos pildymas' });
          }
          if (txn.telemetryMeasurementTimes) {
            const baseDate = (txn.telemetryFillTime ?? `${txn.date}T00:00:00`).slice(0, 10);
            const times = txn.telemetryMeasurementTimes.match(/\d{2}:\d{2}/g);
            if (times) {
              times.forEach((t, idx) => {
                events.push({ time: `${baseDate}T${t}:00`, label: idx === 0 ? 'Matavimas (prieš)' : 'Matavimas (po)' });
              });
            }
          }
          events.sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());
          return (
            <Box style={{ position: 'relative', paddingTop: 8 }}>
              <Box style={{ position: 'absolute', top: 12, left: 12, right: 12, height: 1, backgroundColor: 'var(--color-border)' }} />
              <Group gap="xl" align="flex-start" style={{ position: 'relative' }} wrap="wrap">
                {events.map((ev, i) => (
                  <Stack key={i} gap={4} align="center" style={{ minWidth: 110 }}>
                    <Box style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: i === 0 ? 'var(--color-accent)' : 'var(--color-surface)', border: '2px solid var(--color-accent)', zIndex: 1 }} />
                    <Text fz="13px" c="var(--color-text-secondary)" ta="center">{ev.label}</Text>
                    <Text fz="13px" c="var(--color-text-hint)" ta="center" style={{ fontVariantNumeric: 'tabular-nums' }}>{formatDateTime(ev.time)}</Text>
                  </Stack>
                ))}
              </Group>
            </Box>
          );
        })()}
      </Card>

      <Card radius="sm" mb="md">
        <Text fw={500} mb="sm">Peržiūros istorija ir pastabos</Text>
        <Stack gap="xs">
          {txn.reviewNotes.map(n => (
            <Box key={n.id} style={{ border: '1px solid var(--color-border)', borderRadius: 8, padding: 12 }}>
              <Group justify="space-between">
                <Text fz="13px" fw={500}>{n.user}</Text>
                <Text fz="13px" c="var(--color-text-hint)">{formatDateTime(n.timestamp)}</Text>
              </Group>
              <Text fz="13px" mt="xs">{n.note}</Text>
            </Box>
          ))}
          {txn.reviewNotes.length === 0 && <Text c="var(--color-text-hint)">Pastabų nėra.</Text>}
          <Divider my="sm" />
          <Textarea placeholder="Įrašykite peržiūros pastabą ar išvadą..." value={noteText} onChange={(e) => setNoteText(e.currentTarget.value)} autosize minRows={2} />
          <Group justify="flex-end">
            <Button leftSection={<FloppyDisk size={16} />} onClick={() => { if (!noteText) { notifications.show({ message: 'Įrašykite pastabos tekstą', color: 'red' }); return; } handleSaveNote(); }} loading={saveNoteMut.isPending}>
              Išsaugoti pastabą
            </Button>
          </Group>
        </Stack>
      </Card>

      {isUnlinked && (
        <Alert icon={<LinkIcon size={16} />} color="orange" variant="light">
          Operacija nesusieta su transportu. Susiekite ją su teisingu vilkiku ar puspriekabe.
          <Button size="sm" ml="sm" variant="subtle" onClick={() => setLinking(true)}>Susieti</Button>
        </Alert>
      )}

      <Alert color="blue" variant="light" mt="md">
        <Text fz="13px">Peržiūros užbaigimas nepašalina nustatyto skirtumo. Pirminiai šaltinio duomenys išlaikomi.</Text>
      </Alert>
    </Box>
  );
}
