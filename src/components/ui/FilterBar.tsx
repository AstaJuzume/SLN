import { Group, TextInput, Select, Button, Box, Text, Stack, Popover, ActionIcon, Menu } from '@mantine/core';
import { MagnifyingGlass, Funnel, X, CaretDown, Check } from '@phosphor-icons/react';

/** A filter is active only when it differs from its default ('' or 'all'). */
const isActiveValue = (v: string | null | undefined) => !!v && v !== 'all';

function FilterMenu({ f }: { f: FilterConfig }) {
  const current = f.options.find(o => o.value === f.value);
  const label = isActiveValue(f.value) ? (current?.label ?? f.value) : (f.options.find(o => o.value === 'all')?.label ?? 'visi').toLowerCase();
  return (
    <Menu shadow="md" position="bottom-start" withinPortal>
      <Menu.Target>
        <Button variant="default" rightSection={<CaretDown size={14} />} styles={{ root: { height: 40, flexShrink: 0, fontWeight: 500 }, label: { overflow: 'visible' } }}>
          <Text span fz="14px" c="var(--color-text-secondary)" fw={500}>{f.label}:</Text>&nbsp;<Text span fz="14px" fw={600} c="var(--color-text-strong)">{label}</Text>
        </Button>
      </Menu.Target>
      <Menu.Dropdown>
        {f.options.map(o => (
          <Menu.Item key={o.value} leftSection={<Box w={16}>{(o.value === f.value || (!isActiveValue(f.value) && o.value === 'all')) && <Check size={14} />}</Box>} onClick={() => f.onChange(o.value === 'all' ? null : o.value)}>
            {o.label}
          </Menu.Item>
        ))}
      </Menu.Dropdown>
    </Menu>
  );
}
import { useState, type ReactNode } from 'react';

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterConfig {
  key: string;
  label: string;
  options: FilterOption[];
  value: string;
  onChange: (val: string | null) => void;
  visible?: boolean;
}

interface FilterBarProps {
  searchValue: string;
  onSearchChange: (val: string) => void;
  searchPlaceholder?: string;
  filters: FilterConfig[];
  onClear: () => void;
  extra?: ReactNode;
}

export function FilterBar({ searchValue, onSearchChange, searchPlaceholder, filters, onClear, extra }: FilterBarProps) {
  const [popoverOpen, setPopoverOpen] = useState(false);

  const visibleFilters = filters.filter(f => f.visible !== false).slice(0, 3);
  const hiddenFilters = filters.filter(f => f.visible === false || filters.indexOf(f) >= 3);

  const activeFilterCount = hiddenFilters.filter(f => isActiveValue(f.value)).length;

  const activeChips: { key: string; label: string; onRemove: () => void }[] = [];
  filters.forEach(f => {
    if (isActiveValue(f.value)) {
      const opt = f.options.find(o => o.value === f.value);
      activeChips.push({
        key: f.key,
        label: `${f.label}: ${opt?.label ?? f.value}`,
        onRemove: () => f.onChange(null),
      });
    }
  });

  return (
    <Stack gap={12}>
      <Group gap="sm" wrap="nowrap" align="center">
        <TextInput
          placeholder={searchPlaceholder ?? 'Paieška...'}
          leftSection={<MagnifyingGlass size={16} />}
          value={searchValue}
          onChange={(e) => onSearchChange(e.currentTarget.value)}
          style={{ flex: 1, minWidth: 280, maxWidth: 420 }}
          styles={{ input: { height: '40px' } }}
        />
        {visibleFilters.map(f => <FilterMenu key={f.key} f={f} />)}
        {hiddenFilters.length > 0 && (
          <Popover opened={popoverOpen} onChange={setPopoverOpen} position="bottom-end" width={280} shadow="md">
            <Popover.Target>
              <Button
                variant="outline"
                size="sm"
                leftSection={<Funnel size={16} />}
                rightSection={activeFilterCount > 0 ? <Box style={{ backgroundColor: 'var(--color-accent)', color: '#fff', borderRadius: 999, fontSize: 11, fontWeight: 600, padding: '1px 6px', minWidth: 18, textAlign: 'center' }}>{activeFilterCount}</Box> : null}
                onClick={() => setPopoverOpen(o => !o)}
                styles={{ root: { height: 40, borderColor: 'var(--color-btn-secondary-border)', color: 'var(--color-btn-secondary-text)' } }}
              >
                Filtrai
              </Button>
            </Popover.Target>
            <Popover.Dropdown style={{ padding: 16 }}>
              <Stack gap={12}>
                <Text fz="13px" fw={500} c="var(--color-text-strong)">Papildomi filtrai</Text>
                {hiddenFilters.map(f => (
                  <Select
                    key={f.key}
                    label={f.label}
                    placeholder="Visi"
                    data={f.options}
                    value={isActiveValue(f.value) ? f.value : null}
                    onChange={f.onChange}
                    clearable
                    searchable
                    styles={{ input: { height: '36px' }, label: { fontSize: '13px', fontWeight: 500, color: 'var(--color-text-secondary)', marginBottom: 4 } }}
                  />
                ))}
              </Stack>
            </Popover.Dropdown>
          </Popover>
        )}
        {extra}
      </Group>
      {activeChips.length > 0 && (
        <Group gap="xs" wrap="wrap">
          {activeChips.map(chip => (
            <Box
              key={chip.key}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                backgroundColor: 'var(--color-accent-tint-50)',
                borderRadius: 999,
                padding: '4px 8px 4px 12px',
                fontSize: '13px',
                color: 'var(--color-text-body)',
                whiteSpace: 'nowrap',
              }}
            >
              {chip.label}
              <ActionIcon size={16} variant="subtle" onClick={chip.onRemove} aria-label="Pašalinti">
                <X size={12} />
              </ActionIcon>
            </Box>
          ))}
          <Button variant="subtle" size="compact-xs" onClick={onClear} styles={{ root: { fontSize: '13px', height: 24 } }}>
            Išvalyti filtrus
          </Button>
        </Group>
      )}
    </Stack>
  );
}
