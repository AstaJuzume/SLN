import { useNavigate } from 'react-router-dom';
import { Box, Text, Stack, SimpleGrid, Alert, Group } from '@mantine/core';
import { Scan, MapPin, Plus, Clock, Receipt, GasPump, Warning, Truck, ArrowUpRight, ArrowRight, Info } from '@phosphor-icons/react';
import { PageHeader, KpiCard, Card, ListRow } from '@/components/ui';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useGetOrders, useGetInvoices, useGetFuelTransactions, useGetReminders, useGetMonthlyFuelBalances, useGetFuelNormSettings } from '@/lib/hooks';
import { formatDate, isExpired, isExpiringSoon } from '@/utils/format';

export default function OverviewPage() {
  const navigate = useNavigate();
  const { data: orders } = useGetOrders();
  const { data: invoices } = useGetInvoices();
  const { data: fuelTxns } = useGetFuelTransactions();
  const { data: reminders } = useGetReminders();
  const { data: monthlyBalances } = useGetMonthlyFuelBalances();
  const { data: normSettings } = useGetFuelNormSettings();

  const inProgressOrders = orders?.filter(o => o.status === 'Vykdomas') ?? [];
  const invoiceWaitOrders = orders?.filter(o => o.status === 'Įvykdytas' && !o.invoiceId) ?? [];
  const mismatchFuel = fuelTxns?.filter(t => t.comparisonResult === 'Kiekio neatitikimas') ?? [];
  const unlinkedFuel = fuelTxns?.filter(t => t.comparisonResult === 'Nesusieta operacija') ?? [];
  const missingDataFuel = fuelTxns?.filter(t => t.comparisonResult === 'Trūksta duomenų') ?? [];
  const duplicateFuel = fuelTxns?.filter(t => t.comparisonResult === 'Galimas dublikatas') ?? [];
  const tolerance = normSettings?.allowedExceedPercent ?? 10;
  const winterLimit = normSettings?.winterThreshold ?? 30;
  const currentMonthReds = (monthlyBalances ?? []).filter(b => {
    if (b.month !== '2026-10') return false;
    const dev = b.deviationPercent ?? 0;
    const isWinter = false;
    const isRed = dev > tolerance || (isWinter && (b.actualConsumption ?? 0) > winterLimit);
    return isRed;
  });
  const fuelIssuesTotal = mismatchFuel.length + unlinkedFuel.length + missingDataFuel.length + duplicateFuel.length;
  const expiredReminders = reminders?.filter(r => isExpired(r.deadline)) ?? [];
  const upcomingReminders = reminders?.filter(r => isExpiringSoon(r.deadline, 30) && !isExpired(r.deadline)) ?? [];
  const invoiceSendErrors = invoices?.filter(i => i.sendStatus === 'Siuntimo klaida') ?? [];
  const invoiceTransferErrors = invoices?.filter(i => i.transferStatus === 'Perdavimo klaida') ?? [];
  const invoiceDrafts = invoices?.filter(i => i.docStatus === 'Juodraštis') ?? [];
  const todaysWorkCount = inProgressOrders.length + expiredReminders.filter(r => r.category === 'fuel' || r.category === 'invoice').length;

  const reminderNav = (r: typeof expiredReminders[number]) => {
    if (r.relatedObjectId.startsWith('tr-') && !r.relatedObjectName.startsWith('T-')) navigate(`/vilkikai/${r.relatedObjectId}`);
    else if (r.relatedObjectId.startsWith('emp-')) navigate(`/personalas/${r.relatedObjectId}`);
    else if (r.relatedObjectId.startsWith('fc-')) navigate('/kuro-kortes');
    else navigate('/priminimai');
  };

  const BADGE_MIN_WIDTH = 120;

  return (
    <Box>
      <PageHeader
        title="Apžvalga"
        code="E01"
        actions={[
          { label: 'Nuskaityti su DI', icon: <Scan size={16} />, variant: 'secondary', onClick: () => navigate('/di-nuskaitymas') },
          { label: 'Žemėlapis', icon: <MapPin size={16} />, variant: 'secondary', onClick: () => navigate('/zemelapis') },
          { label: 'Naujas užsakymas', icon: <Plus size={16} />, variant: 'primary', onClick: () => navigate('/uzsakymai/naujas') },
        ]}
      />

      <Stack gap={24}>
        <SimpleGrid cols={{ base: 2, sm: 3, xl: 5, lg: 5 }} spacing={20}>
          <KpiCard icon={<Truck size={18} />} label="Vykdomi užsakymai" value={inProgressOrders.length} meta="Aktyvūs reisai" onClick={() => navigate('/uzsakymai?status=Vykdomas')} />
          <KpiCard icon={<Receipt size={18} />} label="Laukia sąskaitos" value={invoiceWaitOrders.length} meta="Įvykdyti be sąskaitos" semantic={invoiceWaitOrders.length > 0 ? 'warning' : 'neutral'} onClick={() => navigate('/uzsakymai?quick=invoicewait')} />
          <KpiCard icon={<GasPump size={18} />} label="Kuro neatitikimai" value={fuelIssuesTotal} meta="Reikia peržiūros" semantic={fuelIssuesTotal > 0 ? 'error' : 'neutral'} onClick={() => navigate('/kuras?result=Kiekio neatitikimas')} />
          <KpiCard icon={<Clock size={18} />} label="Pasibaigę terminai" value={expiredReminders.length} meta="Skubūs priminimai" semantic={expiredReminders.length > 0 ? 'error' : 'neutral'} onClick={() => navigate('/priminimai?filter=expired')} />
          <KpiCard icon={<ArrowUpRight size={18} />} label="Šiandienos darbai" value={todaysWorkCount} meta="Reisai ir užduotys" onClick={() => navigate('/uzsakymai?status=Vykdomas')} />
        </SimpleGrid>

        <SimpleGrid cols={{ base: 1, lg: 2 }} spacing={20}>
          {/* Užsakymai — one row pattern */}
          <Card title="Užsakymai" headerActions={<Group gap="xs" onClick={() => navigate('/uzsakymai')} style={{ cursor: 'pointer' }}><Text fz="15px" c="var(--color-text-secondary)">Visi</Text><ArrowRight size={14} color="var(--color-text-muted)" /></Group>}>
            <Stack gap={0}>
              {inProgressOrders.slice(0, 5).map((o, i) => {
                const loading = o.routePoints.find(p => p.type === 'Pakrovimas');
                const unloading = o.routePoints.find(p => p.type === 'Iškrovimas');
                const routeStr = `${loading?.city ?? '—'} → ${unloading?.city ?? '—'}`;
                return (
                  <ListRow key={o.id} isLast={i === Math.min(inProgressOrders.length, 5) - 1} onClick={() => navigate(`/uzsakymai/${o.id}`)}
                    rightSection={
                      <Group gap="sm" align="center" wrap="nowrap">
                        <Text fz="13px" c="var(--color-text-muted)" style={{ fontVariantNumeric: 'tabular-nums', width: 96, flexShrink: 0, textAlign: 'right' }}>{loading ? formatDate(loading.date) : ''}</Text>
                        <Box style={{ width: 120, flexShrink: 0, display: 'flex', justifyContent: 'flex-start' }}><StatusBadge status={o.status} /></Box>
                      </Group>
                    }>
                    <Stack gap={2}>
                      <Text fz="15px" fw={600} c="var(--color-text-strong)">{o.internalNumber} · {o.clientName}</Text>
                      <Text fz="13px" c="var(--color-text-muted)">{routeStr}</Text>
                    </Stack>
                  </ListRow>
                );
              })}
              {inProgressOrders.length === 0 && <Text fz="13px" c="var(--color-text-muted)">Vykdomų užsakymų nėra.</Text>}
            </Stack>
          </Card>

          {/* Terminai — stat tiles + list */}
          <Card title="Terminai" headerActions={<Group gap="xs" onClick={() => navigate('/priminimai')} style={{ cursor: 'pointer' }}><Text fz="15px" c="var(--color-text-secondary)">Visi priminimai</Text><ArrowRight size={14} color="var(--color-text-muted)" /></Group>}>
            <Stack gap={16}>
              <Group gap={12} grow>
                <Box
                  onClick={() => navigate('/priminimai?filter=expired')}
                  style={{
                    cursor: 'pointer',
                    borderRadius: 12,
                    border: '1px solid var(--color-error-tint)',
                    backgroundColor: 'var(--color-error-tint)',
                    padding: '16px 20px',
                  }}
                >
                  <Stack gap={4}>
                    <Text fz="13px" c="var(--color-text-secondary)">Pasibaigę terminai</Text>
                    <Text fz="28px" fw={700} c="var(--color-error)" style={{ fontVariantNumeric: 'tabular-nums', lineHeight: 1.2 }}>{expiredReminders.length}</Text>
                  </Stack>
                </Box>
                <Box
                  onClick={() => navigate('/priminimai?filter=upcoming')}
                  style={{
                    cursor: 'pointer',
                    borderRadius: 12,
                    border: '1px solid var(--color-warning-tint)',
                    backgroundColor: 'var(--color-warning-tint)',
                    padding: '16px 20px',
                  }}
                >
                  <Stack gap={4}>
                    <Text fz="13px" c="var(--color-text-secondary)">Artėjantys terminai</Text>
                    <Text fz="28px" fw={700} c="var(--color-warning)" style={{ fontVariantNumeric: 'tabular-nums', lineHeight: 1.2 }}>{upcomingReminders.length}</Text>
                  </Stack>
                </Box>
              </Group>
              <Stack gap={0}>
                {expiredReminders.slice(0, 5).map((r, i) => {
                  const days = Math.ceil((new Date('2026-10-06').getTime() - new Date(r.deadline).getTime()) / 86400000);
                  return (
                    <ListRow key={r.id} isLast={i === Math.min(expiredReminders.length, 5) - 1} onClick={() => reminderNav(r)}
                      rightSection={
                        <Group gap="sm" align="center" wrap="nowrap">
                          <Text fz="13px" c="var(--color-text-muted)" style={{ fontVariantNumeric: 'tabular-nums', width: 96, flexShrink: 0, textAlign: 'right' }}>{formatDate(r.deadline)}</Text>
                          <Box style={{ width: 190, flexShrink: 0, display: 'flex', justifyContent: 'flex-start' }}>
                            <Box style={{ display: 'inline-flex', alignItems: 'center', gap: 6, backgroundColor: 'var(--color-error-tint)', borderRadius: 999, padding: '4px 10px' }}>
                              <Box style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'var(--color-error)' }} />
                              <Text fz="13px" fw={500} c="var(--color-error)">Pasibaigė prieš {days} d.</Text>
                            </Box>
                          </Box>
                        </Group>
                      }>
                      <Stack gap={2}>
                        <Text fz="15px" fw={600} c="var(--color-text-strong)">{r.type}</Text>
                        <Text fz="13px" c="var(--color-text-muted)">{r.relatedObjectName}</Text>
                      </Stack>
                    </ListRow>
                  );
                })}
                {expiredReminders.length === 0 && <Text fz="13px" c="var(--color-text-muted)">Pasibaigusių terminų nėra.</Text>}
              </Stack>
            </Stack>
          </Card>

          {/* Kuro patikra — rows with icon, label, count badge aligned right */}
          <Card title="Kuro patikra" meta="Atnaujinta: 2026-10-06 08:00" headerActions={<Group gap="xs" onClick={() => navigate('/kuras')} style={{ cursor: 'pointer' }}><Text fz="15px" c="var(--color-text-secondary)">Visos operacijos</Text><ArrowRight size={14} color="var(--color-text-muted)" /></Group>}>
            <Stack gap={0}>
              <ListRow isLast={false} onClick={() => navigate('/kuras?result=Kiekio neatitikimas')} rightSection={<Box style={{ minWidth: 32, textAlign: 'right' }}><Text fw={600} fz="15px" c="var(--color-error)">{mismatchFuel.length}</Text></Box>}>
                <Group gap="sm"><GasPump size={18} color="var(--color-error)" /><Text fz="15px" c="var(--color-text-body)">Kiekio neatitikimai</Text></Group>
              </ListRow>
              <ListRow isLast={false} onClick={() => navigate('/kuras?result=Nesusieta operacija')} rightSection={<Box style={{ minWidth: 32, textAlign: 'right' }}><Text fw={600} fz="15px" c="var(--color-text-secondary)">{unlinkedFuel.length}</Text></Box>}>
                <Group gap="sm"><GasPump size={18} color="var(--color-text-muted)" /><Text fz="15px" c="var(--color-text-body)">Nesusietos operacijos</Text></Group>
              </ListRow>
              <ListRow isLast={false} onClick={() => navigate('/kuras?result=Trūksta duomenų')} rightSection={<Box style={{ minWidth: 32, textAlign: 'right' }}><Text fw={600} fz="15px" c="var(--color-text-secondary)">{missingDataFuel.length}</Text></Box>}>
                <Group gap="sm"><GasPump size={18} color="var(--color-text-muted)" /><Text fz="15px" c="var(--color-text-body)">Trūksta duomenų</Text></Group>
              </ListRow>
              <ListRow isLast={false} onClick={() => navigate('/kuras?result=Galimas dublikatas')} rightSection={<Box style={{ minWidth: 32, textAlign: 'right' }}><Text fw={600} fz="15px" c="var(--color-warning)">{duplicateFuel.length}</Text></Box>}>
                <Group gap="sm"><Warning size={18} color="var(--color-warning)" /><Text fz="15px" c="var(--color-text-body)">Galimi dublikatai</Text></Group>
              </ListRow>
              <ListRow isLast onClick={() => navigate('/kuras?tab=menesio-likuciai&month=2026-10')} rightSection={<Box style={{ minWidth: 32, textAlign: 'right' }}><Text fw={600} fz="15px" c="var(--color-error)">{currentMonthReds.length}</Text></Box>}>
                <Group gap="sm"><GasPump size={18} color="var(--color-error)" /><Text fz="15px" c="var(--color-text-body)">Viršytos normos</Text></Group>
              </ListRow>
            </Stack>
          </Card>

          {/* Sąskaitos — rows with icon, label, count badge aligned right */}
          <Card title="Sąskaitos" headerActions={<Group gap="xs" onClick={() => navigate('/saskaitos')} style={{ cursor: 'pointer' }}><Text fz="15px" c="var(--color-text-secondary)">Visos</Text><ArrowRight size={14} color="var(--color-text-muted)" /></Group>}>
            <Stack gap={0}>
              <ListRow isLast={false} onClick={() => navigate('/uzsakymai?quick=invoicewait')} rightSection={<Box style={{ minWidth: 32, textAlign: 'right' }}><Text fw={600} fz="15px" c="var(--color-warning)">{invoiceWaitOrders.length}</Text></Box>}>
                <Group gap="sm"><Receipt size={18} color="var(--color-warning)" /><Text fz="15px" c="var(--color-text-body)">Įvykdyti be sąskaitos</Text></Group>
              </ListRow>
              <ListRow isLast={false} onClick={() => navigate('/saskaitos?send=Siuntimo klaida')} rightSection={<Box style={{ minWidth: 32, textAlign: 'right' }}><Text fw={600} fz="15px" c="var(--color-error)">{invoiceSendErrors.length}</Text></Box>}>
                <Group gap="sm"><Warning size={18} color="var(--color-error)" /><Text fz="15px" c="var(--color-text-body)">Siuntimo klaidos</Text></Group>
              </ListRow>
              <ListRow isLast={false} onClick={() => navigate('/saskaitos?transfer=Perdavimo klaida')} rightSection={<Box style={{ minWidth: 32, textAlign: 'right' }}><Text fw={600} fz="15px" c="var(--color-error)">{invoiceTransferErrors.length}</Text></Box>}>
                <Group gap="sm"><Warning size={18} color="var(--color-error)" /><Text fz="15px" c="var(--color-text-body)">Perdavimo klaidos</Text></Group>
              </ListRow>
              <ListRow isLast onClick={() => navigate('/saskaitos?doc=Juodraštis')} rightSection={<Box style={{ minWidth: 32, textAlign: 'right' }}><Text fw={600} fz="15px" c="var(--color-text-secondary)">{invoiceDrafts.length}</Text></Box>}>
                <Group gap="sm"><Receipt size={18} color="var(--color-text-muted)" /><Text fz="15px" c="var(--color-text-body)">Juodraščiai</Text></Group>
              </ListRow>
            </Stack>
          </Card>
        </SimpleGrid>

        {/* Šiandienos darbai — full width */}
        <Card title="Šiandienos darbai" meta="Vykdomi reisai ir užduotys" headerActions={<Group gap="xs" onClick={() => navigate('/uzsakymai?status=Vykdomas')} style={{ cursor: 'pointer' }}><Text fz="15px" c="var(--color-text-secondary)">Visi</Text><ArrowRight size={14} color="var(--color-text-muted)" /></Group>}>
          <Stack gap={0}>
            {inProgressOrders.map((o, i) => {
              const loading = o.routePoints.find(p => p.type === 'Pakrovimas');
              const unloading = o.routePoints.find(p => p.type === 'Iškrovimas');
              const routeStr = `${loading?.city ?? '—'} → ${unloading?.city ?? '—'}`;
              const todayEvent = loading?.date === '2026-10-06' ? 'Pakrovimas' : unloading?.date === '2026-10-06' ? 'Iškrovimas' : null;
              const eventTime = todayEvent === 'Pakrovimas' ? loading?.timeWindow ?? '' : unloading?.timeWindow ?? '';
              return (
                <ListRow key={o.id} isLast={i === inProgressOrders.length - 1} onClick={() => navigate(`/uzsakymai/${o.id}`)}
                  rightSection={
                    <Group gap="sm" align="center" wrap="nowrap">
                      {todayEvent ? (
                        <>
                          <Text fz="13px" c="var(--color-text-muted)" style={{ minWidth: 60, textAlign: 'right' }}>{todayEvent}</Text>
                          <Text fz="13px" c="var(--color-text-muted)" style={{ fontVariantNumeric: 'tabular-nums', minWidth: 50, textAlign: 'right' }}>{eventTime}</Text>
                        </>
                      ) : (
                        <Text fz="13px" c="var(--color-text-muted)">—</Text>
                      )}
                    </Group>
                  }>
                  <Stack gap={2}>
                    <Text fz="15px" fw={600} c="var(--color-text-strong)">{o.internalNumber} · {o.clientName}</Text>
                    <Text fz="13px" c="var(--color-text-muted)">{routeStr}</Text>
                  </Stack>
                </ListRow>
              );
            })}
            {inProgressOrders.length === 0 && <Text fz="13px" c="var(--color-text-muted)">Šiandienos darbų nėra.</Text>}
          </Stack>
        </Card>

      </Stack>
    </Box>
  );
}
