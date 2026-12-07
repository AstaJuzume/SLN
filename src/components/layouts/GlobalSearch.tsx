import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ActionIcon, Box, Modal, Paper, Text, TextInput, UnstyledButton } from '@mantine/core';
import { MagnifyingGlass, X } from '@phosphor-icons/react';
import { useGetClients, useGetEmployees, useGetOrders, useGetTrailers, useGetTrucks } from '@/lib/hooks';

interface Result { id: string; label: string; sub: string; group: string; href: string }

function useResults(query: string): Result[] {
  const { data: orders } = useGetOrders();
  const { data: clients } = useGetClients();
  const { data: trucks } = useGetTrucks();
  const { data: trailers } = useGetTrailers();
  const { data: employees } = useGetEmployees();
  return useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const has = (...v: Array<string | null | undefined>) => v.some((x) => x && x.toLowerCase().includes(q));
    const out: Result[] = [];
    (orders ?? []).filter((o) => has(o.internalNumber, o.clientOrderNumber, o.clientName)).slice(0, 5)
      .forEach((o) => out.push({ id: o.id, label: o.internalNumber, sub: `${o.clientName} · ${o.clientOrderNumber}`, group: 'Užsakymai', href: `/uzsakymai/${o.id}` }));
    (clients ?? []).filter((c) => has(c.name, c.code)).slice(0, 4)
      .forEach((c) => out.push({ id: c.id, label: c.name, sub: `Įmonės kodas ${c.code}`, group: 'Klientai', href: `/klientai/${c.id}` }));
    (trucks ?? []).filter((t) => has(t.plate, t.vin)).slice(0, 4)
      .forEach((t) => out.push({ id: t.id, label: t.plate, sub: `Vilkikas · ${t.make} ${t.model}`, group: 'Transportas', href: `/vilkikai/${t.id}` }));
    (trailers ?? []).filter((t) => has(t.plate, t.vin)).slice(0, 4)
      .forEach((t) => out.push({ id: t.id, label: t.plate, sub: 'Puspriekabė', group: 'Transportas', href: `/puspriekabes/${t.id}` }));
    (employees ?? []).filter((e) => has(`${e.firstName} ${e.lastName}`, e.employeeCode)).slice(0, 4)
      .forEach((e) => out.push({ id: e.id, label: `${e.firstName} ${e.lastName}`, sub: `${e.position} · ${e.employeeCode}`, group: 'Personalas', href: `/personalas/${e.id}` }));
    return out;
  }, [query, orders, clients, trucks, trailers, employees]);
}

function ResultList({ results, query, onPick }: { results: Result[]; query: string; onPick: (r: Result) => void }) {
  if (query.trim().length < 2) return null;
  if (results.length === 0) return <Text p="md" fz="14px" c="var(--color-text-secondary)">Pagal „{query}“ nieko nerasta.</Text>;
  let lastGroup = '';
  return (
    <Box py={6}>
      {results.map((r) => {
        const head = r.group !== lastGroup ? r.group : null;
        lastGroup = r.group;
        return (
          <Box key={r.group + r.id}>
            {head && <Text px="md" pt={8} pb={4} fz="12px" fw={600} c="var(--color-text-muted)">{head}</Text>}
            <UnstyledButton w="100%" px="md" py={8} onMouseDown={(e) => e.preventDefault()} onClick={() => onPick(r)}
              style={{ display: 'block' }} className="global-search-item">
              <Text fz="14px" fw={600} c="var(--color-text-strong)">{r.label}</Text>
              <Text fz="13px" c="var(--color-text-secondary)">{r.sub}</Text>
            </UnstyledButton>
          </Box>
        );
      })}
    </Box>
  );
}

/** Header search: results across orders, clients, vehicles and employees; each opens its card. */
export function GlobalSearch() {
  const navigate = useNavigate();
  const [value, setValue] = useState('');
  const [focused, setFocused] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const results = useResults(value);
  const pick = (r: Result) => { setValue(''); setFocused(false); setMobileOpen(false); navigate(r.href); };
  const input = (
    <TextInput
      placeholder="Ieškoti užsakymo, kliento, transporto ar darbuotojo…"
      value={value}
      onChange={(e) => setValue(e.currentTarget.value)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onKeyDown={(e) => { if (e.key === 'Enter' && results[0]) pick(results[0]); if (e.key === 'Escape') setValue(''); }}
      leftSection={<MagnifyingGlass size={16} />}
      rightSection={value ? <ActionIcon size="sm" variant="subtle" aria-label="Išvalyti paiešką" onClick={() => setValue('')}><X size={14} /></ActionIcon> : null}
      size="sm"
      styles={{ input: { height: 36 } }}
      aria-label="Paieška"
    />
  );
  return (
    <>
      <Box visibleFrom="lg" style={{ position: 'relative', width: 420 }}>
        {input}
        {focused && value.trim().length >= 2 && (
          <Paper shadow="md" radius="md" withBorder style={{ position: 'absolute', top: 42, left: 0, right: 0, zIndex: 1000, maxHeight: 420, overflowY: 'auto' }}>
            <ResultList results={results} query={value} onPick={pick} />
          </Paper>
        )}
      </Box>
      <Box hiddenFrom="lg">
        <ActionIcon variant="subtle" size="lg" aria-label="Paieška" onClick={() => setMobileOpen(true)}>
          <MagnifyingGlass size={20} />
        </ActionIcon>
        <Modal opened={mobileOpen} onClose={() => setMobileOpen(false)} title="Paieška" size="lg">
          {input}
          <ResultList results={results} query={value} onPick={pick} />
        </Modal>
      </Box>
    </>
  );
}
