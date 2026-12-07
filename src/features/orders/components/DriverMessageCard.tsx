import { useMemo, useRef, useState } from 'react';
import { Group, Box, Text, Stack, Select, Textarea, Button, Divider } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { Copy, DownloadSimple } from '@phosphor-icons/react';
import { formatDate, formatDateTime } from '@/utils/format';
import type { Order, TransportLeg } from '@/lib/types';

export interface DriverMessageCardProps {
  order: Order;
  employees: { id: string; firstName: string; lastName: string; phone?: string | null }[];
  trucks: { id: string; plate: string }[];
  trailers: { id: string; plate: string }[];
  onCopy: (message: string) => void;
}

interface PreviewPoint {
  kind: 'point' | 'ferry' | 'swap';
  typeLabel: string;
  date?: string;
  timeWindow?: string;
  addressParts?: string[];
  mapsUrl?: string;
  contact?: string;
  note?: string;
  swapText?: string;
}

const NUMBER_EMOJI = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣'];

const mapsUrl = (address: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

const fmtSwapTime = (iso?: string) => (iso ? formatDateTime(iso).replace(' ', ', ') : '');

export function DriverMessageCard({ order, employees, trucks, trailers, onCopy }: DriverMessageCardProps) {
  const legs = order.transportLegs ?? [];
  const [legIdx, setLegIdx] = useState(0);
  const [extraInfo, setExtraInfo] = useState('');
  const previewRef = useRef<HTMLDivElement>(null);

  const selectedLegIdx = Math.min(Math.max(legIdx, 0), Math.max(legs.length - 1, 0));
  const leg: TransportLeg | undefined = legs[selectedLegIdx];
  const legDriver = leg?.driverId ? employees.find(e => e.id === leg.driverId) : undefined;
  const fallbackDriver = order.driverId ? employees.find(e => e.id === order.driverId) : undefined;
  const driver = legDriver ?? fallbackDriver;

  const preview = useMemo(() => {
    if (!order) return null;
    const legsAll = order.transportLegs ?? [];
    const prev = selectedLegIdx > 0 ? legsAll[selectedLegIdx - 1] : undefined;
    const next = selectedLegIdx < legsAll.length - 1 ? legsAll[selectedLegIdx + 1] : undefined;
    const includeLoad = selectedLegIdx === 0;
    const includeUnload = selectedLegIdx === legsAll.length - 1;

    const points: PreviewPoint[] = [];
    if (prev) {
      points.push({
        kind: 'swap',
        typeLabel: 'Perkabinimas',
        date: fmtSwapTime(leg?.fromTime),
        addressParts: leg?.fromLocation ? [leg.fromLocation] : undefined,
        swapText: `Perimti iš ${prev.truckPlate} / ${prev.driverName ?? ''}`,
      });
    }
    order.routePoints.forEach((rp) => {
      if (rp.type === 'Pakrovimas' && !includeLoad) return;
      if (rp.type === 'Iškrovimas' && !includeUnload) return;
      const addressParts = [rp.address, rp.city, rp.country].filter(v => v && v.trim() !== '');
      points.push({
        kind: 'point',
        typeLabel: rp.type,
        date: rp.date ? formatDate(rp.date) : undefined,
        timeWindow: rp.timeWindow || undefined,
        addressParts: addressParts.length > 0 ? addressParts : undefined,
        mapsUrl: addressParts.length > 0 ? mapsUrl(addressParts.join(', ')) : undefined,
        contact: rp.contact || undefined,
        note: rp.note || undefined,
      });
    });
    const start = (leg?.fromTime ?? '').slice(0, 10);
    const end = (leg?.toTime ?? '').slice(0, 10);
    (order.ferries ?? []).forEach((f) => {
      if (start && end && f.date >= start && f.date <= end) {
        points.push({
          kind: 'ferry',
          typeLabel: 'Keltas',
          date: formatDate(f.date),
          addressParts: f.route ? [f.route] : undefined,
          swapText: `${f.route}${f.type ? ` (${f.type.toLowerCase()})` : ''}`,
        });
      }
    });
    if (next) {
      points.push({
        kind: 'swap',
        typeLabel: 'Perkabinimas',
        date: fmtSwapTime(next.fromTime),
        addressParts: next.fromLocation ? [next.fromLocation] : undefined,
        swapText: `Perduoti ${next.truckPlate} / ${next.driverName ?? ''}`,
      });
    }
    return points;
  }, [order, selectedLegIdx, leg]);

  const weightText = order.weightKg ? `${new Intl.NumberFormat('lt-LT').format(order.weightKg)} kg` : '';
  const palletText =
    order.palletExchange === 'Su kabliais'
      ? `Kabliai: ${order.hookCount ?? 0}`
      : order.palletExchange === 'Su padėklų keitimu'
        ? `Padėklai: ${order.pallets ?? 0} ${order.palletType ?? 'EUR'} (su keitimu)`
        : '';
  const cargoLine = [weightText, palletText].filter(Boolean).join(' · ');
  const truckPlate = leg?.truckPlate ?? (order.truckId ? trucks.find(t => t.id === order.truckId)?.plate : undefined);
  const trailerPlate = leg?.trailerPlate ?? (order.trailerId ? trailers.find(t => t.id === order.trailerId)?.plate : undefined);
  const transportText = [truckPlate, trailerPlate].filter(Boolean).join(' / ');
  const legRoute = leg ? `${leg.fromLocation} → ${leg.toLocation}` : '';
  const managerText = [order.managerName, order.managerPhone].filter(v => v && v.trim() !== '').join(' · ');

  const buildMessageText = (): string => {
    const sections: string[] = [];
    sections.push([`📦 UŽSAKYMAS ${order.internalNumber}`, legRoute].filter(Boolean).join('\n'));

    (preview ?? []).forEach((p, idx) => {
      const num = NUMBER_EMOJI[idx] ?? `${idx + 1}.`;
      const lines: string[] = [`${num} ${p.typeLabel.toUpperCase()}`];
      if (p.kind === 'ferry' && p.swapText) {
        lines.push(`⛴ ${p.swapText}${p.date ? `, ${p.date}` : ''}`);
      } else {
        if (p.date) lines.push(`📅 ${p.timeWindow ? `${p.date}, ${p.timeWindow.replace('-', '–')}` : p.date}`);
        if (p.addressParts?.length) lines.push(`📍 ${p.addressParts.join(', ')}`);
        if (p.mapsUrl) lines.push(`🗺 ${p.mapsUrl}`);
        if (p.contact) lines.push(`📞 ${p.contact}`);
        if (p.swapText) lines.push(`➡️ ${p.swapText}`);
        if (p.note) lines.push(`ℹ️ ${p.note}`);
      }
      sections.push(lines.join('\n'));
    });

    const cargoLines = [order.cargoDescription, cargoLine].filter(v => v && v.trim() !== '');
    if (cargoLines.length > 0) sections.push(['🚛 KROVINYS', ...cargoLines].join('\n'));
    if (transportText) sections.push(['🚚 TRANSPORTAS', transportText].join('\n'));
    if (managerText) sections.push(['👤 VADYBININKAS', managerText].join('\n'));
    if (extraInfo.trim() !== '') sections.push(['💡 PAPILDOMA INFORMACIJA', extraInfo.trim()].join('\n'));
    return sections.join('\n\n');
  };

  const handleCopy = () => {
    const text = buildMessageText();
    navigator.clipboard?.writeText(text).then(() => {
      notifications.show({ message: 'Nukopijuota', color: 'green' });
      onCopy(text);
    });
  };

  const handleDownloadImage = async () => {
    if (!previewRef.current) return;
    const [{ default: html2canvas }] = await Promise.all([import('html2canvas')]);
    const canvas = await html2canvas(previewRef.current, { scale: 2, backgroundColor: '#ffffff', useCORS: true });
    const link = document.createElement('a');
    link.download = `${order.internalNumber.replace(/\s+/g, '-')}-vairuotojui.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const hasExtra = extraInfo.trim() !== '';

  return (
    <Stack gap={16}>
      <Group justify="space-between" align="center" wrap="nowrap">
        <Text fz="16px" fw={500} c="var(--color-text-strong)">Žinutė vairuotojui</Text>
        {!driver ? null : (
          <Group gap={8} wrap="nowrap">
            <Button variant="outline" size="sm" leftSection={<DownloadSimple size={16} />} onClick={handleDownloadImage} styles={{ root: { height: 36 } }}>Atsisiųsti paveikslėlį</Button>
            <Button size="sm" leftSection={<Copy size={16} />} onClick={handleCopy} styles={{ root: { height: 40 } }}>Kopijuoti tekstą</Button>
          </Group>
        )}
      </Group>

      {!driver ? (
        <Text c="var(--color-text-muted)">Pirmiausia priskirkite vairuotoją</Text>
      ) : (
        <>
          {legs.length > 1 && (
            <Select
              label="Vairuotojas"
              value={String(selectedLegIdx)}
              onChange={(v) => setLegIdx(Number(v ?? 0))}
              data={legs.map((l, i) => ({ value: String(i), label: `${i + 1}. ${l.driverName ?? ''} · ${l.fromLocation} → ${l.toLocation}` }))}
              w={340}
            />
          )}

          <Group gap={24} align="flex-start" wrap="wrap">
            <Box
              ref={previewRef}
              style={{
                maxWidth: 400, width: '100%', backgroundColor: '#ffffff',
                border: '1px solid var(--color-border)', borderRadius: 12, padding: 16,
              }}
            >
              <Stack gap={12}>
                <Stack gap={2}>
                  <Text fz="15px" fw={500} c="var(--color-text-strong)">Užsakymas {order.internalNumber}</Text>
                  {legRoute && <Text fz="14px" c="var(--color-text-secondary)">{legRoute}</Text>}
                </Stack>
                <Divider color="var(--color-border)" />
                {preview && preview.length > 0 && (
                  <Stack gap={12}>
                    <Text fz="12px" c="var(--color-text-hint)">Maršrutas</Text>
                    {preview.map((p, idx) => (
                      <Box key={idx} style={{ position: 'relative', paddingLeft: 24 }}>
                        <Box style={{
                          position: 'absolute', left: 0, top: 2, width: 18, height: 18, borderRadius: '50%',
                          backgroundColor: 'var(--color-accentTint)', color: 'var(--color-accent)',
                          fontSize: 11, display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>{idx + 1}</Box>
                        <Stack gap={2}>
                          <Text fz="14px" fw={500} c="var(--color-text-strong)">{p.typeLabel}</Text>
                          {p.date && <Text fz="13px" c="var(--color-text-secondary)">{p.timeWindow ? `${p.date}, ${p.timeWindow.replace('-', '–')}` : p.date}</Text>}
                          {p.addressParts?.length ? <Text fz="13px" c="var(--color-text-secondary)">{p.addressParts.join(', ')}</Text> : null}
                          {p.mapsUrl && (
                            <Text component="a" href={p.mapsUrl} target="_blank" rel="noreferrer" fz="13px" c="var(--color-accent)">Atidaryti žemėlapyje</Text>
                          )}
                          {p.contact && <Text fz="13px" c="var(--color-text-secondary)">{p.contact}</Text>}
                          {p.swapText && <Text fz="13px" c="var(--color-text-secondary)">{p.swapText}</Text>}
                          {p.note && <Text fz="13px" c="var(--color-text-secondary)">{p.note}</Text>}
                        </Stack>
                      </Box>
                    ))}
                  </Stack>
                )}
                <Divider color="var(--color-border)" />
                <Stack gap={2}>
                  <Text fz="12px" c="var(--color-text-hint)">Krovinys</Text>
                  {order.cargoDescription && <Text fz="14px" c="var(--color-text-strong)">{order.cargoDescription}</Text>}
                  {cargoLine && <Text fz="13px" c="var(--color-text-secondary)">{cargoLine}</Text>}
                </Stack>
                <Divider color="var(--color-border)" />
                {transportText && (
                  <Stack gap={2}>
                    <Text fz="12px" c="var(--color-text-hint)">Transportas</Text>
                    <Text fz="14px" c="var(--color-text-strong)">{transportText}</Text>
                  </Stack>
                )}
                <Divider color="var(--color-border)" />
                {managerText && (
                  <Stack gap={2}>
                    <Text fz="12px" c="var(--color-text-hint)">Vadybininkas</Text>
                    <Text fz="14px" c="var(--color-text-strong)">{managerText}</Text>
                  </Stack>
                )}
                {hasExtra && (
                  <>
                    <Divider color="var(--color-border)" />
                    <Stack gap={2}>
                      <Text fz="12px" c="var(--color-text-hint)">Papildoma informacija</Text>
                      <Text fz="14px" c="var(--color-text-secondary)" style={{ whiteSpace: 'pre-wrap' }}>{extraInfo.trim()}</Text>
                    </Stack>
                  </>
                )}
              </Stack>
            </Box>

            <Stack
              gap={12}
              style={{
                flex: 1, minWidth: 300, alignSelf: 'stretch',
                backgroundColor: 'var(--color-page-bg)', border: '1px solid var(--color-border)', borderRadius: 12, padding: 16,
              }}
            >
              <Text fz="14px" fw={500} c="var(--color-text-strong)">Papildoma informacija</Text>
              <Stack gap={4}>
                <Textarea
                  value={extraInfo}
                  onChange={(e) => setExtraInfo(e.currentTarget.value)}
                  minRows={4}
                  autosize
                />
                <Text fz="12px" c="var(--color-text-hint)">Bus pridėta žinutės pabaigoje</Text>
              </Stack>
            </Stack>
          </Group>
        </>
      )}
    </Stack>
  );
}
