import { Text, Box, SimpleGrid } from '@mantine/core';
import type { ReactNode } from 'react';

export interface DetailItem {
  label: string;
  value?: ReactNode;
  fullWidth?: boolean;
}

export function DetailGrid({ items, columns }: { items: DetailItem[]; columns?: { base: number; md: number; lg: number } }) {
  const cols = columns ?? { base: 1, md: 2, lg: 3 };
  const halfRowItems = items.filter(i => !i.fullWidth);
  const fullRowItems = items.filter(i => i.fullWidth);

  const renderValue = (item: DetailItem) => {
    if (item.value === null || item.value === undefined || item.value === '') {
      return <Text c="var(--color-text-muted)" fz="15px">—</Text>;
    }
    return <Text fz="15px" fw={500} c="var(--color-text-strong)">{item.value}</Text>;
  };

  const groups: ReactNode[] = [];
  let currentRow: DetailItem[] = [];

  for (const item of items) {
    if (item.fullWidth) {
      if (currentRow.length > 0) {
        groups.push(
          <SimpleGrid key={`row-${groups.length}`} cols={cols} spacing={24}>
            {currentRow.map((it, i) => (
              <Box key={i}>
                <Text fz="13px" fw={500} c="var(--color-text-secondary)" mb={4}>{it.label}</Text>
                {renderValue(it)}
              </Box>
            ))}
          </SimpleGrid>
        );
        currentRow = [];
      }
      groups.push(
        <Box key={`full-${groups.length}`}>
          <Text fz="13px" fw={500} c="var(--color-text-secondary)" mb={4}>{item.label}</Text>
          {renderValue(item)}
        </Box>
      );
    } else {
      currentRow.push(item);
      if (currentRow.length >= cols.lg) {
        groups.push(
          <SimpleGrid key={`row-${groups.length}`} cols={cols} spacing={24}>
            {currentRow.map((it, i) => (
              <Box key={i}>
                <Text fz="13px" fw={500} c="var(--color-text-secondary)" mb={4}>{it.label}</Text>
                {renderValue(it)}
              </Box>
            ))}
          </SimpleGrid>
        );
        currentRow = [];
      }
    }
  }

  if (currentRow.length > 0) {
    groups.push(
      <SimpleGrid key={`row-${groups.length}`} cols={cols} spacing={24}>
        {currentRow.map((it, i) => (
          <Box key={i}>
            <Text fz="13px" fw={500} c="var(--color-text-secondary)" mb={4}>{it.label}</Text>
            {renderValue(it)}
          </Box>
        ))}
      </SimpleGrid>
    );
  }

  return (
    <Box style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {groups}
    </Box>
  );
}
