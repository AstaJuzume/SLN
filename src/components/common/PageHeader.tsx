import { Text, Group, Breadcrumbs, Anchor, Box, ActionIcon, Tooltip } from '@mantine/core';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from '@phosphor-icons/react';

interface PageHeaderProps {
  title: string;
  code?: string;
  actions?: ReactNode;
  breadcrumbs?: { label: string; href?: string }[];
  showBack?: boolean;
}

export function PageHeader({ title, code, actions, breadcrumbs, showBack }: PageHeaderProps) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else if (breadcrumbs && breadcrumbs.length > 1) {
      const parent = breadcrumbs[breadcrumbs.length - 2];
      if (parent.href) {
        navigate(parent.href);
      }
    }
  };

  return (
    <div style={{ marginBottom: 24 }}>
      {breadcrumbs && breadcrumbs.length > 0 && (
        <div style={{ marginBottom: 8 }}>
          <Breadcrumbs separator="/" styles={{ root: { fontSize: '13px' } }}>
            {breadcrumbs.map((bc, i) => {
              const isLast = i === breadcrumbs.length - 1;
              return bc.href && !isLast ? (
                <Anchor key={i} component={Link} to={bc.href} c="var(--color-text-muted)" size="xs" style={{ textDecoration: 'none' }}>
                  {bc.label}
                </Anchor>
              ) : (
                <Text key={i} size="xs" c="var(--color-text-secondary)">{bc.label}</Text>
              );
            })}
          </Breadcrumbs>
        </div>
      )}
      <Group justify="space-between" align="center" wrap="nowrap">
        <Group gap="sm" align="center">
          {showBack && (
            <Tooltip label="Grįžti" position="bottom">
              <ActionIcon
                variant="default"
                size={36}
                onClick={handleBack}
                styles={{ root: { border: '1px solid var(--color-border)', backgroundColor: 'var(--color-surface)' } }}
              >
                <ArrowLeft size={16} />
              </ActionIcon>
            </Tooltip>
          )}
          <Text fz="26px" fw={700} c="var(--color-text-strong)" style={{ lineHeight: '1.25' }}>{title}</Text>
          {code && (
            <Box
              px="8px"
              py="2px"
              style={{
                backgroundColor: 'var(--color-subtle-fill, var(--color-surface-subtle))',
                borderRadius: '8px',
                fontSize: '13px',
                color: 'var(--color-text-muted)',
                fontWeight: 400,
                lineHeight: '20px',
              }}
            >
              {code}
            </Box>
          )}
        </Group>
        {actions && <Group gap="sm">{actions}</Group>}
      </Group>
    </div>
  );
}
