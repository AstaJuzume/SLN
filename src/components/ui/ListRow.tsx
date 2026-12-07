import { Box, Text, Group } from '@mantine/core';
import type { ReactNode } from 'react';

interface ListRowProps {
  children: ReactNode;
  onClick?: () => void;
  isLast?: boolean;
  rightSection?: ReactNode;
}

export function ListRow({ children, onClick, isLast, rightSection }: ListRowProps) {
  return (
    <Group
      justify="space-between"
      align="center"
      wrap="nowrap"
      style={{
        cursor: onClick ? 'pointer' : 'default',
        padding: '8px 0',
        borderBottom: isLast ? 'none' : '1px solid var(--color-border)',
        transition: 'background-color 0.15s',
      }}
      onClick={onClick}
      onMouseEnter={(e) => { if (onClick) e.currentTarget.style.backgroundColor = 'var(--color-row-hover)'; }}
      onMouseLeave={(e) => { if (onClick) e.currentTarget.style.backgroundColor = 'transparent'; }}
    >
      <Box style={{ flex: 1, minWidth: 0 }}>{children}</Box>
      {rightSection}
    </Group>
  );
}

export function ListSeparator() {
  return <Box style={{ height: 1, backgroundColor: 'var(--color-border)' }} />;
}
