import { Box, Group, Text, Stack } from '@mantine/core';
import type { ReactNode } from 'react';

interface SectionTitleProps {
  children: ReactNode;
  action?: ReactNode;
}

export function SectionTitle({ children, action }: SectionTitleProps) {
  return (
    <Group justify="space-between" align="center" mb={16}>
      <Text fw={600} fz="16px" c="var(--color-text-strong)" style={{ lineHeight: '1.25' }}>{children}</Text>
      {action}
    </Group>
  );
}

interface MetaTextProps {
  children: ReactNode;
}

export function MetaText({ children }: MetaTextProps) {
  return (
    <Stack gap={4}>
      <Group gap="md">
        {Array.isArray(children) ? children.map((c, i) => (
          <Box key={i}>
            <Text fz="13px" c="var(--color-text-muted)">{c}</Text>
          </Box>
        )) : <Text fz="13px" c="var(--color-text-muted)">{children}</Text>}
      </Group>
    </Stack>
  );
}
