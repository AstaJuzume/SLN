import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Card, Group, Button, Box, Text, Tabs, Stack, Divider, Alert, Modal, Table, Badge, NumberInput } from '@mantine/core';
import { ArrowLeft, Check, Printer, Download } from '@phosphor-icons/react';
import { useGetBusinessTripById, useApproveBusinessTrip, useUpdateTripPerDiem } from './api/hooks';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useGetOrders } from '@/lib/hooks';
import { routePointDateAndCountry } from './order-route-dates';
import { formatCurrency, formatDate, formatDateTime } from '@/utils/format';
import { useState, useRef, useEffect } from 'react';
import { downloadElementAsPdf, printElement } from '@/utils/documents';

export default function BusinessTripDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { data: trip, isLoading } = useGetBusinessTripById(id);
  const { data: orders } = useGetOrders();
  const updatePerDiem = useUpdateTripPerDiem();
  const [draftAmounts, setDraftAmounts] = useState<Record<string, number>>({});
  const approveMut = useApproveBusinessTrip();
  const [printOpen, setPrintOpen] = useState(searchParams.get('print') === 'true');
  const docRef = useRef<HTMLDivElement>(null);
  const [pendingDoc, setPendingDoc] = useState<'download' | 'print' | null>(null);
  useEffect(() => {
    if (!pendingDoc || !printOpen) return;
    const t = window.setTimeout(() => {
      if (pendingDoc === 'download') void downloadElementAsPdf(docRef.current, `Komandiruote_${trip?.documentNumber ?? ''}.pdf`);
      else printElement(docRef.current, `Komandiruotė ${trip?.documentNumber ?? ''}`);
      setPendingDoc(null);
    }, 350);
    return () => window.clearTimeout(t);
  }, [pendingDoc, printOpen]);

  if (isLoading) return <Text c="var(--color-text-hint)">Kraunama...</Text>;
  if (!trip) return <Text>Komandiruotė nerasta</Text>;
  const totalPerDiem = [
    ...Object.values(trip.perDiemByOrder ?? {}),
    ...Object.values(trip.perDiemByRoutePoint ?? {}).flatMap(amounts => Object.values(amounts)),
  ].reduce((sum, amount) => sum + amount, 0);

  return (
    <Box>
      <PageHeader
        title={trip.documentNumber}
        code="E24"
        showBack
        breadcrumbs={[{ label: 'Komandiruotės', href: '/komandiruotes' }, { label: trip.documentNumber }]}
        actions={[
          ...(trip.status === 'Juodraštis' ? [{ label: 'Patvirtinti', icon: <Check size={16} />, variant: 'primary' as const, onClick: () => id && approveMut.mutateAsync(id) }] : [{ label: 'Atsisiųsti PDF', icon: <Download size={16} />, variant: 'primary' as const, onClick: () => { setPrintOpen(true); setPendingDoc('download'); } }]),
          ...(trip.status === 'Juodraštis' ? [{ label: 'Atsisiųsti PDF', icon: <Download size={16} />, variant: 'secondary' as const, onClick: () => { setPrintOpen(true); setPendingDoc('download'); } }] : []),
          { label: 'Spausdinti', icon: <Printer size={16} />, variant: 'secondary' as const, onClick: () => { setPrintOpen(true); setPendingDoc('print'); } },
        ]}
      />

      <Card radius="sm" mb="md" style={{ backgroundColor: 'var(--color-surface)' }}>
        <Group gap="xl">
          <Box><Text fz="13px" c="var(--color-text-hint)">Darbuotojas</Text><Text fw={500}>{trip.employeeName}</Text></Box>
          <Box><Text fz="13px" c="var(--color-text-hint)">Būsena</Text><StatusBadge status={trip.status} /></Box>
          <Box><Text fz="13px" c="var(--color-text-hint)">Išvykimas</Text><Text>{formatDate(trip.departureDate)}</Text></Box>
          <Box><Text fz="13px" c="var(--color-text-hint)">Grįžimas</Text><Text>{formatDate(trip.returnDate)}</Text></Box>
        </Group>
      </Card>

      <Tabs defaultValue="details">
        <Tabs.List>
          <Tabs.Tab value="details">Duomenys</Tabs.Tab>
          <Tabs.Tab value="orders">Susiję užsakymai</Tabs.Tab>
          <Tabs.Tab value="approval">Tvirtinimas</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="details" pt="md">
          <Card radius="sm"><Stack gap="md">
            <Group gap="md" grow>
              <Box><Text fz="13px" c="var(--color-text-hint)">Darbuotojas</Text><Text component={Link} to={`/personalas/${trip.employeeId}`} c="var(--color-accent)">{trip.employeeName}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Pareigos</Text><Text>{trip.position}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Dok. nr.</Text><Text fw={500}>{trip.documentNumber}</Text></Box>
            </Group>
            <Group gap="md" grow>
              <Box><Text fz="13px" c="var(--color-text-hint)">Išvykimas</Text><Text>{formatDateTime(trip.departureDate)}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Grįžimas</Text><Text>{formatDateTime(trip.returnDate)}</Text></Box>
            </Group>
            <Group gap="md" grow>
              <Box><Text fz="13px" c="var(--color-text-hint)">Tikslas</Text><Text>{trip.purpose}</Text></Box>
            </Group>
            <Group gap="md" grow>
              <Box><Text fz="13px" c="var(--color-text-hint)">Šalys</Text><Text>{trip.countries.join(', ')}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Miestai</Text><Text>{trip.cities.join(', ')}</Text></Box>
            </Group>
            <Group gap="md" grow>
              <Box><Text fz="13px" c="var(--color-text-hint)">Vilkikas</Text><Text>{trip.truckPlate || '—'}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Puspriekabė</Text><Text>{trip.trailerPlate || '—'}</Text></Box>
            </Group>
            {trip.extraText && <Box><Text fz="13px" c="var(--color-text-hint)">Papildomas tekstas</Text><Text>{trip.extraText}</Text></Box>}
          </Stack></Card>
        </Tabs.Panel>

        <Tabs.Panel value="orders" pt="md">
          <Card radius="sm"><Stack gap="md">
            {trip.linkedOrderIds.length === 0 ? <Text c="var(--color-text-hint)">Užsakymų nėra.</Text> :
              <Table>
                <Table.Thead><Table.Tr><Table.Th>Užsakymas</Table.Th><Table.Th>Maršruto taškas</Table.Th><Table.Th>Data ir šalis</Table.Th><Table.Th>Dienpinigiai (€)</Table.Th></Table.Tr></Table.Thead>
                <Table.Tbody>
                  {trip.linkedOrderIds.flatMap((oid, i) => {
                    const order = orders?.find(item => item.id === oid);
                    const number = order?.internalNumber ?? trip.linkedOrderNumbers[i] ?? oid;
                    const orderLink = <Text component={Link} to={`/uzsakymai/${oid}`} fw={500}>{number}</Text>;
                    const rows = (order?.routePoints ?? []).map((point, index) => {
                      const key = JSON.stringify([trip.id, oid, point.id]);
                      const saved = trip.perDiemByRoutePoint?.[oid]?.[point.id] ?? 0;
                      const amount = draftAmounts[key] ?? saved;
                      return <Table.Tr key={key}>
                        <Table.Td>{orderLink}</Table.Td>
                        <Table.Td>{index + 1}. {point.type}</Table.Td>
                        <Table.Td>{routePointDateAndCountry(point)}</Table.Td>
                        <Table.Td><Group gap="xs">
                          <NumberInput aria-label={`Dienpinigiai ${number}, ${index + 1}. ${point.type}`} value={amount} min={0} decimalScale={2} w={125}
                            onChange={value => setDraftAmounts(current => ({ ...current, [key]: typeof value === 'number' ? value : 0 }))} />
                          <Button variant="light" size="xs" loading={updatePerDiem.isPending} disabled={amount === saved}
                            onClick={() => updatePerDiem.mutate({ tripId: trip.id, orderId: oid, pointId: point.id, amount })}>Išsaugoti</Button>
                        </Group></Table.Td>
                      </Table.Tr>;
                    });
                    const legacyAmount = trip.perDiemByOrder?.[oid] ?? 0;
                    if (legacyAmount > 0) rows.push(<Table.Tr key={oid}>
                      <Table.Td>{orderLink}</Table.Td><Table.Td colSpan={2}>Anksčiau įvesta suma užsakymui</Table.Td>
                      <Table.Td>{formatCurrency(legacyAmount, 'EUR')}</Table.Td>
                    </Table.Tr>);
                    if (rows.length === 0) rows.push(<Table.Tr key={oid}>
                      <Table.Td>{orderLink}</Table.Td><Table.Td colSpan={3}>Maršruto taškų nėra.</Table.Td>
                    </Table.Tr>);
                    return rows;
                  })}
                </Table.Tbody>
              </Table>
            }
            <Text fw={500}>Dienpinigiai iš viso {formatCurrency(totalPerDiem, 'EUR')}</Text>
          </Stack></Card>
        </Tabs.Panel>

        <Tabs.Panel value="approval" pt="md">
          <Card radius="sm"><Stack gap="md">
            <Group gap="md" grow>
              <Box><Text fz="13px" c="var(--color-text-hint)">Paruošė</Text><Text>{trip.preparerName}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Patvirtino</Text><Text>{trip.approverName ?? '—'}</Text></Box>
            </Group>
            <Divider />
            <Group gap="md" grow>
              <Box><Text fz="13px" c="var(--color-text-hint)">Sukurta</Text><Text>{formatDate(trip.createdAt)}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Paskutinis atnaujinimas</Text><Text>{formatDate(trip.updatedAt)}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Duomenų šaltinis</Text><Text>SALŪNĖ sistema</Text></Box>
            </Group>
            {trip.status === 'Patvirtinta' && (
              <Alert color="green" variant="light">Komandiruotė patvirtinta. Patvirtinta versija saugoma — vėlesni registro pakeitimai nekeičia ankstesnio PDF.</Alert>
            )}
          </Stack></Card>
        </Tabs.Panel>
      </Tabs>

      <Modal opened={printOpen} onClose={() => setPrintOpen(false)} title="Komandiruotės dokumentas" size="lg">
        <Box ref={docRef} style={{ backgroundColor: '#f9fafb', border: '1px solid var(--color-border)', borderRadius: 8, padding: 24, minHeight: 400 }}>
          <Stack gap="sm">
            <Text fw={700} fz="18px" ta="center">Komandiruotės dokumentas</Text>
            <Text fz="13px" ta="center">Nr. {trip.documentNumber}</Text>
            <Divider my="sm" />
            <Group gap="md" grow>
              <Box><Text fz="13px" c="var(--color-text-hint)">Darbuotojas</Text><Text fw={500}>{trip.employeeName}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Pareigos</Text><Text>{trip.position}</Text></Box>
            </Group>
            <Group gap="md" grow>
              <Box><Text fz="13px" c="var(--color-text-hint)">Išvykimas</Text><Text>{formatDate(trip.departureDate)}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Grįžimas</Text><Text>{formatDate(trip.returnDate)}</Text></Box>
            </Group>
            <Box><Text fz="13px" c="var(--color-text-hint)">Tikslas</Text><Text>{trip.purpose}</Text></Box>
            <Box><Text fz="13px" c="var(--color-text-hint)">Šalys</Text><Text>{trip.countries.join(', ')}</Text></Box>
            <Box><Text fz="13px" c="var(--color-text-hint)">Miestai</Text><Text>{trip.cities.join(', ')}</Text></Box>
            <Box><Text fz="13px" c="var(--color-text-hint)">Vilkikas</Text><Text>{trip.truckPlate}</Text></Box>
            <Box><Text fz="13px" c="var(--color-text-hint)">Užsakymai</Text><Text>{trip.linkedOrderNumbers.join(', ')}</Text><Text>Dienpinigiai iš viso {formatCurrency(totalPerDiem, 'EUR')}</Text></Box>
            <Divider my="sm" />
            <Group gap="md" grow>
              <Box><Text fz="13px" c="var(--color-text-hint)">Paruošė</Text><Text>{trip.preparerName}</Text></Box>
              <Box><Text fz="13px" c="var(--color-text-hint)">Patvirtino</Text><Text>{trip.approverName ?? '—'}</Text></Box>
            </Group>
          </Stack>
        </Box>
        <Group justify="flex-end" mt="md">
          <Button variant="default" leftSection={<Printer size={16} />} onClick={() => printElement(docRef.current, `Komandiruotė ${trip.documentNumber}`)}>Spausdinti</Button>
          <Button leftSection={<Download size={16} />} onClick={() => void downloadElementAsPdf(docRef.current, `Komandiruote_${trip.documentNumber}.pdf`)}>Atsisiųsti PDF</Button>
        </Group>
      </Modal>
    </Box>
  );
}
