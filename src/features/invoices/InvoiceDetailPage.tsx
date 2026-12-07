import { useState, useMemo, useEffect, useRef } from 'react';
import { demoBankAccounts } from '@/lib/demo-payment';
import { useUpdateClient } from '@/features/clients/api/hooks';
import { downloadInvoicePackage, attachmentUrl } from './invoice-package';
import { downloadElementAsPdf, printElement } from '@/utils/documents';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  Card, Group, TextInput, Select, NumberInput, Textarea, Button, Box, Text,
  Stack, Divider, Table, Alert, Modal, Checkbox, Tooltip,
  Anchor,
} from '@mantine/core';
import { ArrowLeft, FloppyDisk, Check, Download, DownloadSimple, PaperPlaneTilt, Export, Printer, X } from '@phosphor-icons/react';
import { useGetInvoiceById, useCreateInvoice, useUpdateInvoice, useIssueInvoice, useSendInvoice, useExportInvoice } from './api/hooks';
import { useGetOrders, useGetClients } from '@/lib/hooks';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card as UICard, DetailGrid } from '@/components/ui';
import { notifications } from '@mantine/notifications';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatCurrency } from '@/utils/format';

interface Props {
  mode?: 'create' | 'edit';
}

export default function InvoiceDetailPage({ mode }: Props) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isCreate = mode === 'create' || !id;
  const presetOrderId = searchParams.get('orderId');

  const { data: invoice, isLoading } = useGetInvoiceById(isCreate ? undefined : id);
  const { data: orders } = useGetOrders();
  const { data: clients } = useGetClients();
  const createMut = useCreateInvoice();
  const updateInvoiceMut = useUpdateInvoice();
  const updateClientMut = useUpdateClient();
  const issueMut = useIssueInvoice();
  const sendMut = useSendInvoice();
  const exportMut = useExportInvoice();

  const [attachmentMode, setAttachmentMode] = useState<'merged' | 'separate'>('separate');
  const [buildingPackage, setBuildingPackage] = useState(false);
  const [chosenBank, setChosenBank] = useState<{ clientId: string; value: string } | null>(null);
  const [excludedAttachments, setExcludedAttachments] = useState<string[]>([]);
  const [sendModalOpen, setSendModalOpen] = useState(false);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const docRef = useRef<HTMLDivElement>(null);
  const [pendingDoc, setPendingDoc] = useState<'download' | 'print' | 'package' | null>(null);
  useEffect(() => {
    if (!pendingDoc || !pdfModalOpen) return;
    const t = window.setTimeout(() => {
      if (pendingDoc === 'download') void downloadElementAsPdf(docRef.current, `Saskaita_${invoice?.number ?? 'juodrastis'}.pdf`);
      else if (pendingDoc === 'package' && invoice && docRef.current) {
        setBuildingPackage(true);
        void downloadInvoicePackage(docRef.current, invoice, orders ?? [], attachmentMode)
          .catch(() => notifications.show({ message: 'Nepavyko paruošti sąskaitos priedų', color: 'red' }))
          .finally(() => setBuildingPackage(false));
      }
      else if (pendingDoc === 'print') printElement(docRef.current, `Sąskaita ${invoice?.number ?? ''}`);
      setPendingDoc(null);
    }, 350);
    return () => window.clearTimeout(t);
  }, [pendingDoc, pdfModalOpen]);

  // Create mode: pre-select order
  const completedOrders = useMemo(() => {
    if (!orders) return [];
    return orders.filter(o => o.status === 'Įvykdytas' && !o.invoiceId);
  }, [orders]);

  const presetOrder = completedOrders.find(o => o.id === presetOrderId);
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>(presetOrder ? [presetOrder.id] : []);
  const [paymentTermDays, setPaymentTermDays] = useState(30);
  const [invoiceNotes, setInvoiceNotes] = useState('');

  useEffect(() => {
    if (presetOrder) {
      setPaymentTermDays(presetOrder.paymentTermDays);
      setSelectedOrderIds(ids => ids.length ? ids : [presetOrder.id]);
    }
  }, [presetOrder]);

  const selectedOrders = completedOrders.filter(o => selectedOrderIds.includes(o.id));
  const recipientOf = (order: typeof selectedOrders[number]) => order.invoiceRecipientId || order.clientId;
  const recipientId = selectedOrders[0] ? recipientOf(selectedOrders[0]) : '';
  const selectedClient = clients?.find(c => c.id === recipientId);
  const chosenBankId = chosenBank?.clientId === recipientId ? chosenBank.value : selectedClient?.defaultBankAccountId ?? '';
  const allSameClient = selectedOrders.every(o => recipientOf(o) === recipientId);
  const availableAttachments = selectedOrders.flatMap(order => (order.orderDocuments ?? []).map(document => ({
    name: document.name, orderId: order.id, documentId: document.id,
  })));
  const allSameCurrency = selectedOrders.every(o => o.currency === selectedOrders[0]?.currency);

  const lines = selectedOrders.map(o => {
    const orderClient = clients?.find(client => client.id === o.clientId);
    const vatRate = orderClient?.country === 'Lietuva' ? 21 : 0;
    const net = Math.round(o.price / (o.priceIncludesVat ? 1 + vatRate / 100 : 1) * 100) / 100;
    return {
    orderId: o.id,
    orderNumber: o.internalNumber,
    description: `Pervežimas ${o.routePoints.find(p => p.type === 'Pakrovimas')?.city ?? ''} → ${o.routePoints.find(p => p.type === 'Iškrovimas')?.city ?? ''}`,
    quantity: 1,
    unitPrice: net,
    vatRate,
    amount: net,
    };
  });

  const amountExclVat = lines.reduce((s, l) => s + l.amount, 0);
  const vatAmount = lines.reduce((s, l) => s + Math.round(l.amount * l.vatRate) / 100, 0);
  const total = amountExclVat + vatAmount;

  const handleCreate = () => {
    if (selectedOrders.length === 0 || !selectedClient || !allSameClient || !allSameCurrency || createMut.isPending) return;
    if (!chosenBankId) {
      notifications.show({ message: 'Pasirinkite banko sąskaitą', color: 'orange' });
      return;
    }
    createMut.mutateAsync({
      clientId: selectedClient.id,
      clientName: selectedClient.name,
      currency: selectedOrders[0].currency,
      paymentTermDays,
      invoiceEmail: selectedClient.invoiceEmail || selectedClient.email,
      bankAccountId: chosenBankId,
      lines,
      orderIds: selectedOrderIds,
      attachments: availableAttachments.filter(item => !excludedAttachments.includes(item.documentId)),
    }).then((inv) => navigate(`/saskaitos/${inv.id}`));
  };

  if (isCreate) {
    return (
      <Box>
        <PageHeader
          title="Nauja sąskaita"
          code="E10"
          showBack
          breadcrumbs={[{ label: 'Sąskaitos', href: '/saskaitos' }, { label: 'Nauja' }]}
          actions={[
            { label: 'Atšaukti', icon: <X size={16} />, variant: 'tertiary' as const, onClick: () => navigate('/saskaitos') },
            { label: 'Išsaugoti juodraštį', icon: <FloppyDisk size={16} />, variant: 'primary' as const, onClick: () => { if (selectedOrders.length === 0) { notifications.show({ message: 'Pasirinkite bent vieną užsakymą', color: 'red' }); return; } handleCreate(); } },
          ]}
        />
        <Stack gap="md">
          {selectedOrders.length > 0 && (!allSameClient || !allSameCurrency) && (
            <Alert color="red" variant="light">Pasirinkti užsakymai turi skirtingus klientus ar valiutas. Galima jungti tik to paties kliento ir valiutos užsakymus.</Alert>
          )}
          <Card radius="sm">
            <Stack gap="md">
              <Text fw={500}>Pasirinkite užsakymus sąskaitai (tik įvykdyti, be sąskaitos)</Text>
              {completedOrders.length === 0 ? (
                <Text c="var(--color-text-hint)">Nėra įvykdytų užsakymų be sąskaitos.</Text>
              ) : (
                <Table>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th></Table.Th>
                      <Table.Th>Nr.</Table.Th>
                      <Table.Th>Klientas</Table.Th>
                      <Table.Th>Maršrutas</Table.Th>
                      <Table.Th>Data</Table.Th>
                      <Table.Th>Suma</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {completedOrders.map(o => {
                      const firstSelected = selectedOrders[0];
                      const incompatible = !!firstSelected && (recipientOf(o) !== recipientOf(firstSelected) || o.currency !== firstSelected.currency);
                      return (
                        <Table.Tr key={o.id}>
                          <Table.Td>
                            <Tooltip label="Skirtingas gavėjas arba valiuta" disabled={!incompatible} position="top">
                              <span style={{ display: 'inline-block' }}>
                                <Checkbox
                                  checked={selectedOrderIds.includes(o.id)}
                                  disabled={incompatible}
                                  onChange={(e) => {
                                    if (e.currentTarget.checked) setSelectedOrderIds([...selectedOrderIds, o.id]);
                                    else setSelectedOrderIds(selectedOrderIds.filter(oid => oid !== o.id));
                                  }}
                                />
                              </span>
                            </Tooltip>
                          </Table.Td>
                          <Table.Td>{o.internalNumber}</Table.Td>
                          <Table.Td>{o.clientName}</Table.Td>
                          <Table.Td>{o.routePoints.find(p => p.type === 'Pakrovimas')?.city ?? ''} → {o.routePoints.find(p => p.type === 'Iškrovimas')?.city ?? ''}</Table.Td>
                          <Table.Td>{formatDate(o.routePoints[0]?.date ?? o.receivedDate)}</Table.Td>
                          <Table.Td>{formatCurrency(o.price, o.currency)}</Table.Td>
                        </Table.Tr>
                      );
                    })}
                  </Table.Tbody>
                </Table>
              )}
            </Stack>
          </Card>

          {selectedOrders.length > 0 && allSameClient && allSameCurrency && (
            <>
              <Card radius="sm">
                <Stack gap="md">
                  <Text fw={500}>Gavėjas</Text>
                  <Group gap="md" grow>
                    <Box><Text fz="13px" c="var(--color-text-hint)">Klientas</Text><Text fw={500}>{selectedClient?.name}</Text></Box>
                    <Box><Text fz="13px" c="var(--color-text-hint)">El. paštas</Text><Text>{selectedClient?.invoiceEmail || selectedClient?.email}</Text></Box>
                  </Group>
                  <Select label="Banko sąskaita apmokėjimui" data={demoBankAccounts} value={chosenBankId || null} onChange={value => setChosenBank({ clientId: recipientId, value: value ?? '' })} required />
                  <Group gap="md" grow>
                    <Box><Text fz="13px" c="var(--color-text-hint)">Mokėjimo terminas</Text><NumberInput value={paymentTermDays} onChange={(v) => setPaymentTermDays(Number(v) ?? 30)} w={120} rightSection={<Text size="sm">d.</Text>} /></Box>
                  </Group>
                </Stack>
              </Card>

              <Card radius="sm">
                <Stack gap="md">
                  <Text fw={500}>Paslaugų eilutės</Text>
                  <Table>
                    <Table.Thead>
                      <Table.Tr>
                        <Table.Th>Užsakymas</Table.Th>
                        <Table.Th>Aprašymas</Table.Th>
                        <Table.Th>Kiekis</Table.Th>
                        <Table.Th>Vnt. kaina</Table.Th>
                        <Table.Th>PVM</Table.Th>
                        <Table.Th>Suma</Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {lines.map((l, i) => (
                        <Table.Tr key={i}>
                          <Table.Td>{l.orderNumber}</Table.Td>
                          <Table.Td>{l.description}</Table.Td>
                          <Table.Td>{l.quantity}</Table.Td>
                          <Table.Td>{formatCurrency(l.unitPrice, selectedOrders[0].currency)}</Table.Td>
                          <Table.Td>{l.vatRate}%</Table.Td>
                          <Table.Td>{formatCurrency(l.amount, selectedOrders[0].currency)}</Table.Td>
                        </Table.Tr>
                      ))}
                    </Table.Tbody>
                  </Table>
                  <Divider />
                  <Group justify="flex-end">
                    <Box style={{ backgroundColor: 'var(--color-row-hover)', padding: '12px 16px', borderRadius: 8, minWidth: 240 }}>
                      <Stack gap="xs" align="flex-end">
                        <Text>Be PVM: {formatCurrency(amountExclVat, selectedOrders[0].currency)}</Text>
                        <Text>PVM: {formatCurrency(vatAmount, selectedOrders[0].currency)}</Text>
                        <Text fw={600} fz="16px">Iš viso: {formatCurrency(total, selectedOrders[0].currency)}</Text>
                      </Stack>
                    </Box>
                  </Group>
                </Stack>
              </Card>

              <Card radius="sm">
                <Stack gap="md">
                  <Text fw={500}>Priedai</Text>
                  {availableAttachments.map(att => (
                    <Group key={att.documentId} gap="sm">
                      <Checkbox
                        aria-label={att.name}
                        checked={!excludedAttachments.includes(att.documentId)}
                        onChange={event => {
                          const checked = event.currentTarget.checked;
                          setExcludedAttachments(items => checked ? items.filter(id => id !== att.documentId) : [...items, att.documentId]);
                        }}
                      />
                      <Text fz="13px">{att.name}</Text>
                    </Group>
                  ))}
                </Stack>
              </Card>
            </>
          )}
        </Stack>
      </Box>
    );
  }

  if (isLoading) return <Text c="var(--color-text-hint)">Kraunama...</Text>;
  if (!invoice) return <Text>Sąskaita nerasta</Text>;

  const isIssued = invoice.docStatus === 'Išrašyta';
  const bankLabel = demoBankAccounts.find(account => account.value === invoice.bankAccountId)?.label ?? '—';

  return (
    <Box>
      <PageHeader
        title={invoice.number}
        code="E11"
        showBack
        breadcrumbs={[{ label: 'Sąskaitos', href: '/saskaitos' }, { label: invoice.number }]}
        actions={[
          ...(invoice.docStatus === 'Juodraštis' ? [{ label: 'Išrašyti', icon: <Check size={16} />, variant: 'primary' as const, onClick: () => { issueMut.mutateAsync(invoice.id); notifications.show({ message: 'Sąskaita išrašyta', color: 'green' }); } }] : []),
          ...(isIssued && invoice.sendStatus === 'Neišsiųsta' ? [{ label: 'Siųsti klientui', icon: <PaperPlaneTilt size={16} />, variant: 'primary' as const, onClick: () => setSendModalOpen(true) }] : []),
          ...(invoice.sendStatus === 'Išsiųsta' && invoice.transferStatus !== 'Perduota apskaitai' && invoice.transferStatus !== 'Eksportuota' ? [{ label: 'Eksportuoti buhalterijai', icon: <Export size={16} />, variant: 'primary' as const, onClick: () => exportMut.mutateAsync(invoice.id) }] : []),
          ...(invoice.transferStatus === 'Eksportuota' ? [{ label: 'Pažymėti perduota apskaitai', icon: <Check size={16} />, variant: 'primary' as const, onClick: () => { exportMut.mutateAsync(invoice.id); notifications.show({ message: 'Pažymėta perduota apskaitai', color: 'green' }); } }] : []),
          { label: 'Peržiūrėti PDF', icon: <Printer size={16} />, variant: 'secondary' as const, onClick: () => setPdfModalOpen(true) },
          { label: 'Atsisiųsti', icon: <DownloadSimple size={16} />, variant: 'secondary' as const, onClick: () => { setPdfModalOpen(true); setPendingDoc('download'); } },
          { label: 'Spausdinti', icon: <Printer size={16} />, variant: 'tertiary' as const, onClick: () => { setPdfModalOpen(true); setPendingDoc('print'); } },
          { label: 'Anuliuoti', icon: <X size={16} />, variant: 'danger' as const, onClick: () => notifications.show({ message: 'Anuliavimas – demo', color: 'blue' }) },
        ]}
      />

      {isIssued && (
        <Alert color="blue" variant="light" mb="md">
          Išrašyta sąskaita yra tik skaitomo režimo. Taisymo procedūra bus suderinta su buhalterija.
        </Alert>
      )}

      <Group gap={24} align="flex-start" wrap="wrap">
        <Box style={{ flex: 2, minWidth: 0, flexBasis: 600 }}>
          <Stack gap={24}>
            <UICard title="Rekvizitai">
              <DetailGrid items={[
                { label: 'Klientas', value: invoice.clientName },
                { label: 'Išrašymo data', value: formatDate(invoice.issueDate) },
                { label: 'Mokėjimo terminas', value: `${invoice.paymentTermDays} d.` },
                { label: 'Apmokėti iki', value: formatDate(new Date(new Date(invoice.issueDate).getTime() + invoice.paymentTermDays * 86400000).toISOString()) },
                { label: 'Valiuta', value: invoice.currency },
                { label: 'Sąskaitos el. paštas', value: invoice.invoiceEmail },
                { label: 'Banko sąskaita apmokėjimui', value: bankLabel },
              ]} />
              {invoice.docStatus === 'Juodraštis' && <Select mt="sm" label="Pakeisti banko sąskaitą" data={demoBankAccounts} value={invoice.bankAccountId ?? null} onChange={value => {
                if (!value) return;
                updateInvoiceMut.mutate({ id: invoice.id, data: { bankAccountId: value } });
                const client = clients?.find(item => item.id === invoice.clientId);
                if (client && !client.defaultBankAccountId) updateClientMut.mutate({ id: client.id, data: { defaultBankAccountId: value } });
              }} />}
            </UICard>
            <UICard title="Paslaugos" meta={`${invoice.lines.length} ${invoice.lines.length === 1 ? 'eilutė' : 'eilutės'}`}>
              <Box style={{ border: '1px solid var(--color-border)', borderRadius: 10, overflow: 'hidden' }}>
                <Table>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Užsakymas</Table.Th>
                      <Table.Th>Aprašymas</Table.Th>
                      <Table.Th style={{ textAlign: 'right' }}>Kiekis</Table.Th>
                      <Table.Th style={{ textAlign: 'right' }}>Vnt. kaina</Table.Th>
                      <Table.Th style={{ textAlign: 'right' }}>PVM</Table.Th>
                      <Table.Th style={{ textAlign: 'right' }}>Suma</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {invoice.lines.map((l) => (
                      <Table.Tr key={l.id}>
                        <Table.Td><Anchor component={Link} to={`/uzsakymai/${l.orderId}`} fw={600}>{l.orderNumber}</Anchor></Table.Td>
                        <Table.Td>{l.description}</Table.Td>
                        <Table.Td style={{ textAlign: 'right' }}>{l.quantity}</Table.Td>
                        <Table.Td style={{ textAlign: 'right' }}>{formatCurrency(l.unitPrice, invoice.currency)}</Table.Td>
                        <Table.Td style={{ textAlign: 'right' }}>{l.vatRate}%</Table.Td>
                        <Table.Td style={{ textAlign: 'right' }}>{formatCurrency(l.amount, invoice.currency)}</Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Box>
              <Group justify="flex-end" mt={16}>
                <Box style={{ width: 320, background: 'var(--color-surface-subtle, #F8FAFC)', borderRadius: 10, padding: '12px 16px' }}>
                  <Group justify="space-between" py={4}><Text fz="14px" c="var(--color-text-secondary)">Suma be PVM</Text><Text fz="15px" fw={500}>{formatCurrency(invoice.amountExclVat, invoice.currency)}</Text></Group>
                  <Group justify="space-between" py={4}><Text fz="14px" c="var(--color-text-secondary)">PVM</Text><Text fz="15px" fw={500}>{formatCurrency(invoice.vatAmount, invoice.currency)}</Text></Group>
                  <Divider my={8} />
                  <Group justify="space-between" py={4}><Text fz="15px" fw={600} c="var(--color-text-strong)">Iš viso</Text><Text fz="18px" fw={700} c="var(--color-text-strong)">{formatCurrency(invoice.total, invoice.currency)}</Text></Group>
                </Box>
              </Group>
            </UICard>
            <UICard title="Priedai">
              {invoice.attachments.length === 0 ? (
                <Text fz="14px" c="var(--color-text-secondary)">Priedų nėra</Text>
              ) : (
                <Stack gap={8}>
                  {invoice.attachments.map(a => (
                    <Group key={a.name} justify="space-between" style={{ border: '1px solid var(--color-border)', borderRadius: 8, padding: '8px 12px' }}>
                      <Text fz="15px" fw={500}>{a.name}</Text>
                      <Button component="a" href={attachmentUrl(a, orders ?? [])} download={a.name} variant="subtle" size="xs" leftSection={<DownloadSimple size={14} />}>Atsisiųsti</Button>
                    </Group>
                  ))}
                </Stack>
              )}
            </UICard>
          </Stack>
        </Box>
        <Box style={{ flex: 1, minWidth: 300, maxWidth: 420, flexBasis: 320 }}>
          <Stack gap={24}>
            <UICard title="Suvestinė">
              <Text fz="13px" fw={500} c="var(--color-text-secondary)">Mokėtina suma</Text>
              <Text fz="28px" fw={700} c="var(--color-text-strong)" mb={16}>{formatCurrency(invoice.total, invoice.currency)}</Text>
              <Stack gap={12}>
                <Group justify="space-between"><Text fz="14px" c="var(--color-text-secondary)">Dokumentas</Text><StatusBadge status={invoice.docStatus} /></Group>
                <Group justify="space-between"><Text fz="14px" c="var(--color-text-secondary)">Siuntimas</Text><StatusBadge status={invoice.sendStatus} /></Group>
                <Group justify="space-between"><Text fz="14px" c="var(--color-text-secondary)">Perdavimas apskaitai</Text><StatusBadge status={invoice.transferStatus} /></Group>
              </Stack>
            </UICard>
            <UICard title="Įrašo informacija">
              <DetailGrid columns={{ base: 1, md: 1, lg: 1 }} items={[
                { label: 'Sukurta', value: formatDate(invoice.createdAt) },
                { label: 'Paskutinis atnaujinimas', value: formatDate(invoice.updatedAt) },
                { label: 'Duomenų šaltinis', value: 'SALŪNĖ sistema' },
              ]} />
            </UICard>
          </Stack>
        </Box>
      </Group>

      <Modal opened={sendModalOpen} onClose={() => setSendModalOpen(false)} title="Siųsti sąskaitą klientui" size="md">
        <Stack gap="md">
          <Box><Text fz="13px" c="var(--color-text-hint)">Gavėjas</Text><Text>{invoice.invoiceEmail}</Text></Box>
          <TextInput label="Tema" defaultValue={`Sąskaita ${invoice.number}`} />
          <Textarea label="Tekstas" defaultValue={`Laba diena,\n\nPrisegu sąskaitą ${invoice.number} už transporto paslaugas.\n\nSu pagarba,\nSALŪNĖ`} autosize minRows={4} />
          <Select label="Failų pateikimas" value={attachmentMode} onChange={value => setAttachmentMode(value === 'merged' ? 'merged' : 'separate')} data={[{ value: 'merged', label: 'Vienas PDF su priedais' }, { value: 'separate', label: 'Atskiri failai (ZIP)' }]} />
          <Text fz="13px" c="var(--color-text-hint)">Priedai: {invoice.attachments.map(a => a.name).join(', ') || 'nėra'}</Text>
          <Group justify="flex-end">
            <Button variant="subtle" onClick={() => setSendModalOpen(false)}>Atšaukti</Button>
            <Button variant="light" loading={buildingPackage} onClick={() => { setSendModalOpen(false); setPdfModalOpen(true); setPendingDoc('package'); }}>Paruošti failus</Button>
            <Button leftSection={<PaperPlaneTilt size={16} />} loading={sendMut.isPending} onClick={async () => {
              await updateInvoiceMut.mutateAsync({ id: invoice.id, data: { attachmentMode } });
              await sendMut.mutateAsync(invoice.id);
              setSendModalOpen(false);
            }}>Imituoti siuntimą</Button>
          </Group>
        </Stack>
      </Modal>

      <Modal opened={pdfModalOpen} onClose={() => setPdfModalOpen(false)} title="Sąskaitos PDF peržiūra" size="lg">
        <Box ref={docRef} style={{ backgroundColor: '#f9fafb', border: '1px solid var(--color-border)', borderRadius: 8, padding: 24, minHeight: 400 }}>
          <Stack gap="sm">
            <Text fw={700} fz="20px" ta="center">Sąskaita faktūra</Text>
            <Group justify="space-between">
              <Box>
                <Text fw={500}>SALŪNĖ UAB</Text>
                <Text fz="13px">Įmonės kodas: 000000000</Text>
                <Text fz="13px">Vilnius, Lietuva</Text>
                <Text fz="13px">Banko sąskaita: {bankLabel}</Text>
              </Box>
              <Box style={{ textAlign: 'right' }}>
                <Text fw={500}>Nr. {invoice.number}</Text>
                <Text fz="13px">Data: {formatDate(invoice.issueDate)}</Text>
              </Box>
            </Group>
            <Divider my="sm" />
            <Box>
              <Text fz="13px" c="var(--color-text-hint)">Gavėjas:</Text>
              <Text fw={500}>{invoice.clientName}</Text>
            </Box>
            <Divider my="sm" />
            <Table>
              <Table.Thead><Table.Tr><Table.Th>Aprašymas</Table.Th><Table.Th>Suma</Table.Th></Table.Tr></Table.Thead>
              <Table.Tbody>
                {invoice.lines.map(l => (
                  <Table.Tr key={l.id}><Table.Td>{l.description}</Table.Td><Table.Td>{formatCurrency(l.amount, invoice.currency)}</Table.Td></Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
            <Divider my="sm" />
            <Group justify="flex-end">
              <Stack gap="xs" align="flex-end">
                <Text>Be PVM: {formatCurrency(invoice.amountExclVat, invoice.currency)}</Text>
                <Text>PVM: {formatCurrency(invoice.vatAmount, invoice.currency)}</Text>
                <Text fw={700} fz="16px">Iš viso: {formatCurrency(invoice.total, invoice.currency)}</Text>
              </Stack>
            </Group>
          </Stack>
        </Box>
        <Group justify="flex-end" mt="md">
          <Button variant="default" leftSection={<Printer size={16} />} onClick={() => printElement(docRef.current, `Sąskaita ${invoice?.number ?? ''}`)}>Spausdinti</Button>
          <Button leftSection={<Download size={16} />} onClick={() => void downloadElementAsPdf(docRef.current, `Saskaita_${invoice?.number ?? 'juodrastis'}.pdf`)}>Atsisiųsti PDF</Button>
        </Group>
      </Modal>
    </Box>
  );
}
