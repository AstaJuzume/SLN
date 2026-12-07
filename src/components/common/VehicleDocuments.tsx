import { useState } from 'react';
import { Badge, Button, FileInput, Group, Modal, Stack, Text, TextInput } from '@mantine/core';
import type { VehicleDocument } from '@/lib/types';
import { formatDate, isExpired, isExpiringSoon } from '@/utils/format';

export function VehicleDocumentExpiry({ docs, type }: { docs: VehicleDocument[]; type: 'insurance' | 'tachograph' }) {
  const pattern = type === 'insurance' ? /draudim/i : /tachograf/i;
  const document = docs.filter(item => pattern.test(item.type) && item.validTo).sort((a, b) => b.validTo.localeCompare(a.validTo))[0];
  if (!document) return <Text c="dimmed">—</Text>;
  return <Badge variant="light" color={isExpired(document.validTo) ? 'red' : isExpiringSoon(document.validTo, 30) ? 'orange' : 'green'}>{formatDate(document.validTo)}</Badge>;
}

const emptyDocument = { type: '', number: '', validFrom: '', validTo: '', responsiblePerson: '' };

export function AddVehicleDocument({ onAdd }: { onAdd: (document: VehicleDocument) => Promise<unknown> }) {
  const [opened, setOpened] = useState(false);
  const [form, setForm] = useState(emptyDocument);
  const [file, setFile] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const invalidDates = Boolean(form.validFrom && form.validTo && form.validFrom > form.validTo);
  const close = () => { setOpened(false); setFile(null); setForm(emptyDocument); };

  return <>
    <Group justify="flex-end"><Button size="sm" variant="light" onClick={() => setOpened(true)}>Pridėti dokumentą</Button></Group>
    <Modal opened={opened} onClose={close} title="Pridėti transporto dokumentą">
      <Stack>
        <TextInput label="Dokumento tipas" placeholder="Pvz. Draudimas arba Tachografo patikra" value={form.type} onChange={event => setForm({ ...form, type: event.currentTarget.value })} required />
        <TextInput label="Dokumento numeris" value={form.number} onChange={event => setForm({ ...form, number: event.currentTarget.value })} />
        <TextInput type="date" label="Galioja nuo" value={form.validFrom} onInput={event => setForm({ ...form, validFrom: event.currentTarget.value })} />
        <TextInput type="date" label="Galioja iki" value={form.validTo} error={invalidDates ? 'Data ankstesnė nei galiojimo pradžia' : undefined} onInput={event => setForm({ ...form, validTo: event.currentTarget.value })} required />
        <TextInput label="Atsakingas asmuo" value={form.responsiblePerson} onChange={event => setForm({ ...form, responsiblePerson: event.currentTarget.value })} />
        <FileInput label="Demonstracinis priedas" accept=".pdf,image/*" value={file} onChange={setFile} clearable />
        <Button loading={pending} disabled={!form.type.trim() || !form.validTo || invalidDates} onClick={async () => {
          const assetUrl = file ? URL.createObjectURL(file) : undefined;
          setPending(true);
          try {
            await onAdd({ ...form, type: form.type.trim(), id: crypto.randomUUID(), fileName: file?.name ?? null, assetUrl });
            close();
          } catch {
            if (assetUrl) URL.revokeObjectURL(assetUrl);
          } finally {
            setPending(false);
          }
        }}>Išsaugoti dokumentą</Button>
      </Stack>
    </Modal>
  </>;
}
