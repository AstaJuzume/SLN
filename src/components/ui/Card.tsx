import { Box, Text, Group, Stack } from '@mantine/core';
import type { CSSProperties, ReactNode } from 'react';

interface CardProps {
  id?: string;
  title?: string;
  headerActions?: ReactNode;
  meta?: string;
  children: ReactNode;
  padding?: number;
  noBorder?: boolean;
  style?: CSSProperties;
}

export function Card({ id, title, headerActions, meta, children, padding = 20, noBorder, style }: CardProps) {
  const hasHeader = title || headerActions;
  return (
    <Box
      id={id}
      style={{
        backgroundColor: 'var(--color-surface)',
        border: noBorder ? 'none' : '1px solid var(--color-border)',
        borderRadius: '12px',
        boxShadow: 'var(--shadow-card)',
        overflow: 'hidden',
        padding,
        ...style,
      }}
    >
      {hasHeader && (
        <Box mb={16}>
          <Group justify="space-between" align="center" wrap="nowrap">
            <Stack gap={2}>
              {title && <Text fw={600} fz="16px" c="var(--color-text-strong)" style={{ lineHeight: '1.25' }}>{title}</Text>}
              {meta && <Text fz="13px" c="var(--color-text-muted)">{meta}</Text>}
            </Stack>
            {headerActions}
          </Group>
        </Box>
      )}
      {children}
    </Box>
  );
}
