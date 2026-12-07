import { RowActions, RowAction } from '@/components/data-table/RowActions';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Card, Group, Button, Box, Text, Stack, Modal, TextInput, Badge } from '@mantine/core';
import { DotsThree, Eye, Check, ArrowsClockwise } from '@phosphor-icons/react';
import { notifications } from '@mantine/notifications';
import { useGetReminders, useMarkReminderRead, useUpdateReminderDeadline } from './api/hooks';
import { DataTable } from '@/components/data-table';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate } from '@/utils/format';
import { isExpired, isExpiringSoon } from '@/utils/format';
import dayjs from 'dayjs';
import type { ColumnDef } from '@tanstack/react-table';
import type { Reminder } from '@/lib/types';

export default function RemindersPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: reminders, isLoading } = useGetReminders();
  const markReadMut = useMarkReminderRead();
  const updateDeadlineMut = useUpdateReminderDeadline();
  const filter = searchParams.get('filter') ?? 'all';

  const [renewTarget, setRenewTarget] = useState<Reminder | null>(null);
  const [newDeadline, setNewDeadline] = useState('');

  const search = searchParams.get('q') ?? '';

  const setSearch = (val: string) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set('q', val); else next.delete('q');
    if (filter !== 'all') next.set('filter', filter);
    setSearchParams(next, { replace: true });
  };
  const setFilter = (val: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (val && val !== 'all') next.set('filter', val); else next.delete('filter');
    if (search) next.set('q', search);
    setSearchParams(next, { replace: true });
  };
  const clearFilters = () => setSearchParams({}, { replace: true });

  const getNavigatePath = (r: Reminder) => {
    if (r.category === 'document') {
      if (r.relatedObjectId.startsWith('tr-') && r.relatedObjectName.startsWith('T-')) return `/puspriekabes/${r.relatedObjectId}`;
      if (r.relatedObjectId.startsWith('tr-')) return `/vilkikai/${r.relatedObjectId}`;
      if (r.relatedObjectId.startsWith('emp-')) return `/personalas/${r.relatedObjectId}`;
      if (r.relatedObjectId.startsWith('fc-')) return `/kuro-kortes`;
    }
    if (r.category === 'fuel') return `/kuras/${r.relatedObjectId}`;
    if (r.category === 'invoice') return `/saskaitos/${r.relatedObjectId}`;
    return '/';
  };

  const expiredCount = reminders?.filter(r => isExpired(r.deadline)).length ?? 0;
  const upcomingCount = reminders?.filter(r => isExpiringSoon(r.deadline, 30) && !isExpired(r.deadline)).length ?? 0;
  const otherCount = reminders?.filter(r => r.category === 'fuel' || r.category === 'invoice').length ?? 0;

  const filtered = useMemo(() => {
    if (!reminders) return [];
    return reminders
      .filter((r) => {
        const matchesSearch = !search || r.type.toLowerCase().includes(search.toLowerCase()) || r.relatedObjectName.toLowerCase().includes(search.toLowerCase());
        if (!matchesSearch) return false;
        if (filter === 'all') return true;
        if (filter === 'expired') return isExpired(r.deadline);
        if (filter === 'upcoming') return isExpiringSoon(r.deadline, 30) && !isExpired(r.deadline);
        if (filter === 'other') return r.category === 'fuel' || r.category === 'invoice';
        return true;
      })
      .sort((a, b) => dayjs(a.deadline).valueOf() - dayjs(b.deadline).valueOf());
  }, [reminders, filter, search]);

  const openRenew = (r: Reminder) => {
    setRenewTarget(r);
    setNewDeadline(r.deadline);
  };

  const submitRenew = async () => {
    if (!renewTarget || !newDeadline) return;
    await updateDeadlineMut.mutateAsync({ id: renewTarget.id, deadline: newDeadline });
    setRenewTarget(null);
    setNewDeadline('');
  };

  const columns: ColumnDef<Reminder, unknown>[] = [
    { accessorKey: 'type', header: 'Tipas', cell: ({ row }) => <Text fw={500}>{row.original.type}</Text> },
    {
      accessorKey: 'relatedObjectName',
      header: 'Objektas',
      cell: ({ row }) => (
        <Text component={Link} to={getNavigatePath(row.original)} c="var(--color-accent)" style={{ textDecoration: 'none' }}>
          {row.original.relatedObjectName}
        </Text>
      ),
    },
    {
      accessorKey: 'deadline',
      header: 'Terminas',
      cell: ({ row }) => <Text>{formatDate(row.original.deadline)}</Text>,
    },
    {
      id: 'status',
      header: 'Būsena',
      cell: ({ row }) => {
        const r = row.original;
        if (r.category === 'fuel') {
          return <StatusBadge status="Reikia susieti" />;
        }
        if (r.category === 'invoice') {
          const label = r.type.includes('siuntimo') ? 'Siuntimo klaida' : r.type.includes('perdavimo') ? 'Perdavimo klaida' : r.type;
          return <StatusBadge status={label} />;
        }
        const expired = isExpired(r.deadline);
        const soon = isExpiringSoon(r.deadline, 30);
        if (expired) {
          const days = dayjs().startOf('day').diff(dayjs(r.deadline), 'day');
          return <Badge color="red" variant="light">Pasibaigė prieš {days} d.</Badge>;
        }
        if (soon) {
          const days = dayjs(r.deadline).diff(dayjs().startOf('day'), 'day');
          return <Badge color="orange" variant="light">Liko {days} d.</Badge>;
        }
        return <Badge color="green" variant="light">Galioja</Badge>;
      },
    },
    { accessorKey: 'responsiblePerson', header: 'Atsakingas asmuo' },
    {
      accessorKey: 'read',
      header: 'Perskaityta',
      cell: ({ row }) => row.original.read
        ? <Text fz="13px" c="var(--color-text-hint)">Taip</Text>
        : <Text fz="13px" c="var(--color-accent)">Ne</Text>,
    },
  ];

  return (
    <Box>
      <PageHeader title="Priminimai" code="E28" />
      <Stack gap="md">
        <Card radius="sm" style={{ backgroundColor: 'var(--color-surface)' }}>
          <Group gap="xl">
            <Box><Text fz="13px" c="var(--color-text-hint)">Pasibaigę terminai</Text><Text fw={700} fz="20px" c="var(--color-error)">{expiredCount}</Text></Box>
            <Box><Text fz="13px" c="var(--color-text-hint)">Artėjantys terminai</Text><Text fw={700} fz="20px" c="var(--color-warning)">{upcomingCount}</Text></Box>
            <Box><Text fz="13px" c="var(--color-text-hint)">Kiti įspėjimai</Text><Text fw={700} fz="20px">{otherCount}</Text></Box>
            <Box ml="auto"><Text fz="13px" c="var(--color-text-hint)">Iš viso</Text><Text fw={700} fz="20px">{reminders?.length ?? 0}</Text></Box>
          </Group>
        </Card>

        <Card padding="md" radius="sm" style={{ backgroundColor: 'var(--color-surface)' }}>
          <Stack gap="md">
            <DataTable
              columns={columns}
              data={filtered}
              isLoading={isLoading}
              emptyState="Priminimų nėra."
              onRowClick={(row) => navigate(getNavigatePath(row))}
              rowStyle={(row) => ({ opacity: row.read ? 0.7 : 1 })}
              search={{ value: search, onChange: setSearch, placeholder: 'Paieška pagal tipą ar objektą...' }}
              filters={[
                { key: 'filter', label: 'Rūšis', value: filter, onChange: setFilter, options: [
                  { value: 'all', label: 'Visi' },
                  { value: 'expired', label: 'Pasibaigę' },
                  { value: 'upcoming', label: 'Artėjantys' },
                  { value: 'other', label: 'Kiti' },
                ] },
              ]}
              onClearFilters={clearFilters}
              rowActions={(row) => (
                <RowActions>
                    <RowAction leftSection={<Eye size={14} />} onClick={() => navigate(getNavigatePath(row))}>Atidaryti objektą</RowAction>
                    {!row.read && <RowAction leftSection={<Check size={14} />} onClick={() => markReadMut.mutateAsync(row.id)}>Pažymėti kaip perskaitytą</RowAction>}
                    <RowAction leftSection={<ArrowsClockwise size={14} />} onClick={() => openRenew(row)}>Atnaujinti galiojimą</RowAction>
                  </RowActions>
              )}
            />
            <Text fz="13px" c="var(--color-text-hint)">Priminimo pažymėjimas kaip perskaitytą nekeičia dokumento galiojimo. Atnaujinus dokumento galiojimo datą, atnaujinamas su tuo susijęs įspėjimas ir apžvalgos ataskaita.</Text>
          </Stack>
        </Card>
      </Stack>

      <Modal
        opened={!!renewTarget}
        onClose={() => setRenewTarget(null)}
        title="Atnaujinti galiojimą"
        size="sm"
      >
        <Stack gap="md">
          <Text fz="13px" c="var(--color-text-hint)">
            Nustatykite naują galiojimo datą įspėjimui{renewTarget ? `: ${renewTarget.type} — ${renewTarget.relatedObjectName}` : ''}.
          </Text>
          <TextInput

            label="Galioja iki"
            value={newDeadline}
            onChange={(e) => setNewDeadline(e.currentTarget.value)}
          />
          <Group justify="flex-end">
            <Button variant="subtle" color="gray" onClick={() => setRenewTarget(null)}>Atšaukti</Button>
            <Button onClick={() => { if (!newDeadline) { notifications.show({ message: 'Pasirinkite naują terminą', color: 'red' }); return; } submitRenew(); }} loading={updateDeadlineMut.isPending}>Išsaugoti</Button>
          </Group>
        </Stack>
      </Modal>
    </Box>
  );
}
