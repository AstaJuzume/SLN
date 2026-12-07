import { RowActions, RowAction } from '@/components/data-table/RowActions';
import { useState, useMemo } from 'react';
import { Card, Group, Select, Button, Box, Text, Stack, TextInput, Modal, PasswordInput } from '@mantine/core';
import { Plus, CreditCard, Paperclip } from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import { useGetFuelCards, useAssignFuelCard, useCreateFuelCard, useSetFuelCardDemoPin } from './api/hooks';
import { useGetTrucks, useGetTrailers, useGetEmployees } from '@/lib/hooks';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/data-table';
import { fuelCardAssignment } from './fuel-card-assignment';
import { formatDate } from '@/utils/format';
import type { FuelCard } from '@/lib/types';

export default function FuelCardListPage() {
  const { data: cards, isLoading } = useGetFuelCards();
  const { data: trucks } = useGetTrucks();
  const { data: trailers } = useGetTrailers();
  const { data: employees } = useGetEmployees();
  const assignMut = useAssignFuelCard();
  const createCardMut = useCreateFuelCard();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [assignModalCard, setAssignModalCard] = useState<string | null>(null);
  const [assignVehicle, setAssignVehicle] = useState<string | null>(null);
  const [assignEmployee, setAssignEmployee] = useState<string | null>(null);
  const [assignStart, setAssignStart] = useState('');
  const [assignEnd, setAssignEnd] = useState('');
  const setPin = useSetFuelCardDemoPin();
  const [pinCardId, setPinCardId] = useState<string | null>(null);
  const [demoPin, setDemoPin] = useState('');
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newCard, setNewCard] = useState({ supplier: '', cardIdentifier: '', maskedNumber: '', expiryDate: '', allowedProducts: 'Dyzelinas' });

  const filtered = useMemo(() => {
    if (!cards) return [];
    return cards.filter((c) => {
      const matchesSearch = !search || c.cardIdentifier.toLowerCase().includes(search.toLowerCase()) || c.supplier.toLowerCase().includes(search.toLowerCase()) || c.maskedNumber.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = !statusFilter || statusFilter === 'all' || (statusFilter === 'unassigned' && !fuelCardAssignment(c)) || c.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [cards, search, statusFilter]);

  const clearFilters = () => { setSearch(''); setStatusFilter(null); };

  const columns: ColumnDef<FuelCard, unknown>[] = [
    { accessorKey: 'supplier', header: 'Tiekėjas', cell: ({ row }) => <Text fw={500}>{row.original.supplier}</Text> },
    { accessorKey: 'cardIdentifier', header: 'Kortelės ID', cell: ({ row }) => <Text fw={500}>{row.original.cardIdentifier}</Text> },
    { accessorKey: 'maskedNumber', header: 'Numeris', cell: ({ row }) => row.original.maskedNumber },
    { accessorKey: 'expiryDate', header: 'Galioja iki', cell: ({ row }) => formatDate(row.original.expiryDate) },
    { accessorKey: 'status', header: 'Būsena', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'assigned',
      header: 'Priskirta',
      cell: ({ row }) => {
        const current = fuelCardAssignment(row.original);
        return current ? current.vehicleType ? `${current.vehiclePlate} (${current.vehicleType})` : 'Tik vairuotojui' : <Text c="var(--color-warning)">Nepriskirta</Text>;
      },
    },
    {
      id: 'responsible',
      header: 'Atsakingas',
      cell: ({ row }) => {
        const current = fuelCardAssignment(row.original);
        return current?.responsibleEmployeeName ?? <Text c="var(--color-text-hint)">—</Text>;
      },
    },
  ];

  const handleAssign = () => {
    if (!assignModalCard || !assignEmployee || !assignStart || (assignEnd && assignEnd <= assignStart)) return;
    const [vType, vId = ''] = (assignVehicle ?? '').split('|');
    const vehicle = vType === 'truck' ? trucks?.find(t => t.id === vId) : trailers?.find(t => t.id === vId);
    const emp = employees?.find(e => e.id === assignEmployee);
    if (!emp || (assignVehicle && !vehicle)) return;
    assignMut.mutateAsync({
      cardId: assignModalCard,
      vehicleId: vId,
      vehicleType: vehicle ? (vType === 'truck' ? 'Vilkikas' : 'Puspriekabė') : null,
      vehiclePlate: vehicle?.plate ?? '',
      employeeId: emp.id,
      employeeName: `${emp.firstName} ${emp.lastName}`,
      start: assignStart,
      end: assignEnd || null,
    }).then(() => { setAssignModalCard(null); setAssignVehicle(null); setAssignEmployee(null); setAssignStart(''); setAssignEnd(''); });
  };

  return (
    <Box>
      <PageHeader title="Kuro kortelės" code="E16" actions={<Button leftSection={<Plus size={16} />} onClick={() => setCreateModalOpen(true)}>Nauja kortelė</Button>} />
      <Card radius="lg" style={{ border: '1px solid var(--color-border)', padding: 24 }}>
        <DataTable
          columns={columns}
          data={filtered}
          isLoading={isLoading}
          search={{ value: search, onChange: setSearch, placeholder: 'Paieška pagal tiekėją, kortelės nr. ar numerį' }}
          filters={[
            { key: 'status', label: 'Būsena', value: statusFilter ?? 'all', onChange: setStatusFilter, options: [
              { value: 'all', label: 'Visos' },
              { value: 'unassigned', label: 'Nepriskirtos' },
              { value: 'Aktyvi', label: 'Aktyvios' },
              { value: 'Užblokuota', label: 'Užblokuotos' },
              { value: 'Nebegalioja', label: 'Nebegaliojančios' },
            ] },
          ]}
          onClearFilters={clearFilters}
          rowActions={(card) => (
            <RowActions>
                <RowAction leftSection={<CreditCard size={16} />} onClick={() => setAssignModalCard(card.id)}>
                  Priskirti vairuotojui ar transportui
                </RowAction>
                <RowAction onClick={() => { setDemoPin(''); setPinCardId(card.id); }}>{card.demoPinSet ? 'Keisti demo PIN' : 'Nustatyti demo PIN'}</RowAction>
              </RowActions>
          )}
        />
      </Card>

      <Modal opened={!!assignModalCard} onClose={() => setAssignModalCard(null)} title="Priskirti kuro kortelę" size="md">
        <Stack gap="md">
          <Select
            label="Transportas"
            placeholder="Pasirinkite vilkiką ar puspriekabę"
            data={[
              ...(trucks?.filter(t => t.active).map(t => ({ value: `truck|${t.id}`, label: `Vilkikas: ${t.plate}` })) ?? []),
              ...(trailers?.filter(t => t.active).map(t => ({ value: `trailer|${t.id}`, label: `Puspriekabė: ${t.plate}` })) ?? []),
            ]}
            value={assignVehicle}
            onChange={setAssignVehicle}
            clearable
            searchable
            size="sm"
            styles={{ input: { height: '36px' } }}
          />
          <Select
            label="Atsakingas darbuotojas"
            placeholder="Pasirinkite darbuotoją"
            data={employees?.filter(e => e.active).map(e => ({ value: e.id, label: `${e.firstName} ${e.lastName}` })) ?? []}
            value={assignEmployee}
            onChange={setAssignEmployee}
            searchable
            size="sm"
            styles={{ input: { height: '36px' } }}
          />
          <TextInput label="Priskyrimo pradžia" type="date" value={assignStart} onInput={(e) => setAssignStart(e.currentTarget.value)} size="sm" styles={{ input: { height: '36px' } }} />
          <TextInput label="Priskyrimo pabaiga" type="date" value={assignEnd} onInput={(e) => setAssignEnd(e.currentTarget.value)} size="sm" styles={{ input: { height: '36px' } }} />
          <Group justify="flex-end">
            <Button variant="subtle" onClick={() => setAssignModalCard(null)}>Atšaukti</Button>
            <Button onClick={handleAssign} loading={assignMut.isPending} disabled={!assignEmployee || !assignStart || Boolean(assignEnd && assignEnd <= assignStart)}>Išsaugoti</Button>
          </Group>
        </Stack>
      </Modal>

      <Modal opened={pinCardId !== null} onClose={() => { setPinCardId(null); setDemoPin(''); }} title="Demonstracinis PIN">
        <Stack>
          <PasswordInput autoComplete="off" inputMode="numeric" label="Demo PIN (4 skaitmenys)" description="Įveskite tik fiktyvų kodą. Demo išsaugo tik požymį, kad PIN nustatytas." value={demoPin} maxLength={4} onChange={event => setDemoPin(event.currentTarget.value.replace(/\D/g, ''))} />
          <Button disabled={demoPin.length !== 4} loading={setPin.isPending} onClick={() => {
            if (pinCardId) setPin.mutate(pinCardId, { onSuccess: () => { setDemoPin(''); setPinCardId(null); } });
          }}>Pažymėti kaip nustatytą</Button>
        </Stack>
      </Modal>

      <Modal opened={createModalOpen} onClose={() => setCreateModalOpen(false)} title="Nauja kuro kortelė" size="md">
        <Stack gap="md">
          <Select label="Tiekėjas *" placeholder="Pasirinkite tiekėją" data={['Circle K', 'CRT', 'DKV', 'EUROWAG', 'AS24']} value={newCard.supplier} onChange={(v) => setNewCard({ ...newCard, supplier: v ?? '' })} size="sm" styles={{ input: { height: '36px' } }} />
          <TextInput label="Kortelės identifikatorius *" placeholder="pvz. NST-015" value={newCard.cardIdentifier} onChange={(e) => setNewCard({ ...newCard, cardIdentifier: e.currentTarget.value })} size="sm" styles={{ input: { height: '36px' } }} />
          <TextInput label="Paslėptas numeris *" placeholder="****1234" value={newCard.maskedNumber} onChange={(e) => setNewCard({ ...newCard, maskedNumber: e.currentTarget.value })} size="sm" styles={{ input: { height: '36px' } }} />
          <TextInput label="Galiojimo data *" value={newCard.expiryDate} onChange={(e) => setNewCard({ ...newCard, expiryDate: e.currentTarget.value })} size="sm" styles={{ input: { height: '36px' } }} />
          <TextInput label="Leidžiami produktai (kableliu)" value={newCard.allowedProducts} onChange={(e) => setNewCard({ ...newCard, allowedProducts: e.currentTarget.value })} size="sm" styles={{ input: { height: '36px' } }} />
          <Group justify="flex-end">
            <Button variant="subtle" onClick={() => setCreateModalOpen(false)}>Atšaukti</Button>
            <Button
              onClick={() => {
                if (!newCard.supplier || !newCard.cardIdentifier || !newCard.maskedNumber || !newCard.expiryDate) return;
                createCardMut.mutateAsync({
                  supplier: newCard.supplier,
                  cardIdentifier: newCard.cardIdentifier,
                  maskedNumber: newCard.maskedNumber,
                  expiryDate: newCard.expiryDate,
                  allowedProducts: newCard.allowedProducts.split(',').map(s => s.trim()).filter(Boolean),
                }).then(() => {
                  setCreateModalOpen(false);
                  setNewCard({ supplier: '', cardIdentifier: '', maskedNumber: '', expiryDate: '', allowedProducts: 'Dyzelinas' });
                });
              }}
              loading={createCardMut.isPending}
            >
              Sukurti
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Box>
  );
}
