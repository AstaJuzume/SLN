import { Box, Text } from '@mantine/core';
import { statusBadgeColors, defaultStatusBadge } from '@/theme/tokens';

function BadgeShell({ bg, color, label }: { bg: string; color: string; label: string }) {
  return (
    <Box
      className="sl-badge"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        backgroundColor: bg,
        borderRadius: 999,
        padding: '4px 10px',
        whiteSpace: 'nowrap',
      }}
    >
      <Box style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: color, flexShrink: 0 }} />
      <Text fz="13px" fw={500} c={color} style={{ lineHeight: '20px' }}>{label}</Text>
    </Box>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const { bg, color } = statusBadgeColors[status] ?? defaultStatusBadge;
  return <BadgeShell bg={bg} color={color} label={status} />;
}

export function StatusBadgeCustom({ status, color: hex }: { status: string; color: string }) {
  return <BadgeShell bg={hex + '1A'} color={hex} label={status} />;
}

export function ActiveBadge({ active }: { active: boolean }) {
  const { bg, color } = active ? statusBadgeColors['Aktyvus'] : statusBadgeColors['Neaktyvus'];
  return <BadgeShell bg={bg} color={color} label={active ? 'Aktyvus' : 'Neaktyvus'} />;
}
