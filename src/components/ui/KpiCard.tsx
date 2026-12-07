import { Text, Group, Stack, Box } from '@mantine/core';
import type { ReactNode } from 'react';

type SemanticTone = 'neutral' | 'warning' | 'error';

interface KpiCardProps {
  icon: ReactNode;
  label: string;
  value: number | string;
  meta?: string;
  onClick?: () => void;
  semantic?: SemanticTone;
}

const semanticIconColor: Record<SemanticTone, string> = {
  neutral: 'var(--color-text-muted)',
  warning: 'var(--color-warning)',
  error: 'var(--color-error)',
};

export function KpiCard({ icon, label, value, meta, onClick, semantic = 'neutral' }: KpiCardProps) {
  const numericValue = typeof value === 'number' ? value : 0;
  const activeSemantic = semantic !== 'neutral' && numericValue > 0 ? semantic : 'neutral';
  const iconColor = semanticIconColor[activeSemantic];

  return (
    <Box
      style={{
        backgroundColor: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: '12px',
        boxShadow: 'var(--shadow-card)',
        padding: 20,
        cursor: onClick ? 'pointer' : 'default',
        transition: 'border-color 0.15s, box-shadow 0.15s',
      }}
      onMouseEnter={(e) => {
        if (onClick) {
          e.currentTarget.style.borderColor = 'var(--color-accent)';
          e.currentTarget.style.boxShadow = 'var(--shadow-dropdown)';
        }
      }}
      onMouseLeave={(e) => {
        if (onClick) {
          e.currentTarget.style.borderColor = 'var(--color-border)';
          e.currentTarget.style.boxShadow = 'var(--shadow-card)';
        }
      }}
      onClick={onClick}
    >
      <Stack gap={8}>
        <Group gap="sm" align="center">
          <Box style={{ display: 'flex', alignItems: 'center', color: iconColor }}>{icon}</Box>
          <Text fz="13px" c="var(--color-text-secondary)" fw={500}>{label}</Text>
        </Group>
        <Text fz="32px" fw={700} c="var(--color-text-strong)" style={{ fontVariantNumeric: 'tabular-nums', lineHeight: 1.2 }}>{value}</Text>
        {meta && <Text fz="13px" c="var(--color-text-muted)">{meta}</Text>}
      </Stack>
    </Box>
  );
}
