import { Text, Group, Breadcrumbs, Anchor, Box, ActionIcon, Menu, Button, Tooltip } from '@mantine/core';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CaretDown } from '@phosphor-icons/react';
import { useState } from 'react';
import { useMediaQuery } from '@mantine/hooks';

export interface HeaderAction {
  label: string;
  icon?: ReactNode;
  variant: 'primary' | 'secondary' | 'tertiary' | 'danger';
  onClick: () => void;
}

interface PageHeaderProps {
  title: string;
  code?: string;
  status?: ReactNode;
  actions?: HeaderAction[];
  breadcrumbs?: { label: string; href?: string }[];
  showBack?: boolean;
}

function ActionButton({ action }: { action: HeaderAction }) {
  if (action.variant === 'primary') {
    return (
      <Button variant="filled" size="sm" leftSection={action.icon} onClick={action.onClick} styles={{ root: { height: 36 } }}>
        {action.label}
      </Button>
    );
  }
  if (action.variant === 'secondary') {
    return (
      <Button
        variant="outline"
        size="sm"
        leftSection={action.icon}
        onClick={action.onClick}
        styles={{
          root: {
            height: 36,
            backgroundColor: 'var(--color-surface)',
            borderColor: 'var(--color-btn-secondary-border)',
            color: 'var(--color-btn-secondary-text)',
          },
        }}
      >
        {action.label}
      </Button>
    );
  }
  if (action.variant === 'danger') {
    return (
      <Button variant="default" size="sm" leftSection={action.icon} onClick={action.onClick} styles={{ root: { height: 36, color: 'var(--color-error)', borderColor: 'var(--color-error-tint, #F1C4C4)' } }}>
        {action.label}
      </Button>
    );
  }
  // tertiary
  return (
    <Button variant="subtle" size="sm" leftSection={action.icon} onClick={action.onClick} styles={{ root: { height: 36, color: 'var(--color-btn-tertiary-text, var(--color-text-body))' } }}>
      {action.label}
    </Button>
  );
}

export function PageHeader({ title, code, status, actions = [], breadcrumbs, showBack }: PageHeaderProps) {
  const navigate = useNavigate();
  const [moreOpened, setMoreOpened] = useState(false);
  const [backTooltipOpened, setBackTooltipOpened] = useState(false);

  const handleBack = () => {
    setBackTooltipOpened(false);
    if (window.history.length > 1) {
      navigate(-1);
    } else if (breadcrumbs && breadcrumbs.length > 1) {
      const parent = breadcrumbs[breadcrumbs.length - 2];
      if (parent.href) navigate(parent.href);
    }
  };

  // Hierarchy (enforced here for every screen):
  // order tertiary → secondary → "Daugiau" → primary (rightmost); max 2 visible non-primary actions;
  // below 1280 px every non-primary action moves into "Daugiau"; danger actions always live in "Daugiau".
  const narrow = useMediaQuery('(max-width: 1279px)') ?? false;
  const primaries = actions.filter(a => a.variant === 'primary');
  const primary = primaries[0];
  const others = actions.filter(a => a !== primary && a.variant !== 'danger')
    .map(a => (a.variant === 'primary' ? { ...a, variant: 'secondary' as const } : a));
  const maxVisible = narrow ? 0 : 2;
  const visSec = others.filter(a => a.variant === 'secondary').slice(0, maxVisible);
  const visTer = others.filter(a => a.variant === 'tertiary').slice(0, Math.max(0, maxVisible - visSec.length));
  const visibleActions = [...visTer, ...visSec];
  let moreActions = [
    ...others.filter(a => !visibleActions.includes(a)),
    ...actions.filter(a => a.variant === 'danger'),
  ];
  // A "Daugiau" menu with a single item is pointless: show that action as a button instead.
  let singleExtra: HeaderAction | null = null;
  if (moreActions.length === 1) { singleExtra = moreActions[0]; moreActions = []; }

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
      <Group justify="space-between" align="center" wrap="nowrap" gap="md">
        <Group gap="sm" align="center" wrap="nowrap" style={{ minWidth: 0, flex: 1 }}>
          {showBack && (
            <Tooltip label="Grįžti" position="bottom" opened={backTooltipOpened}>
              <ActionIcon
                variant="subtle"
                size={36}
                onClick={handleBack}
                onMouseEnter={() => setBackTooltipOpened(true)}
                onMouseLeave={() => setBackTooltipOpened(false)}
                styles={{ root: { border: 'none', backgroundColor: 'transparent', color: 'var(--color-text-secondary)' } }}
              >
                <ArrowLeft size={18} />
              </ActionIcon>
            </Tooltip>
          )}
          <Text fz="26px" fw={700} c="var(--color-text-strong)" truncate="end" title={title} style={{ lineHeight: '1.25', minWidth: 0 }}>{title}</Text>
          {code && (
            <Box
              px="8px"
              py="2px"
              style={{
                backgroundColor: 'var(--color-surface-subtle)',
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
          {status}
        </Group>
        {actions.length > 0 && (
          <Group gap="sm" wrap="nowrap" style={{ flexShrink: 0 }}>
            {visibleActions.map((a, i) => <ActionButton key={i} action={a} />)}
            {moreActions.length > 0 && (
              <Menu shadow="md" width={200} position="bottom-end" opened={moreOpened} onChange={setMoreOpened}>
                <Menu.Target>
                  <Button variant="outline" size="sm" rightSection={<CaretDown size={14} />} styles={{ root: { height: 36, backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-btn-secondary-border)', color: 'var(--color-btn-secondary-text)' } }}>
                    Daugiau
                  </Button>
                </Menu.Target>
                <Menu.Dropdown>
                  {moreActions.map((a, i) => (
                    <Menu.Item
                      key={i}
                      leftSection={a.icon}
                      color={a.variant === 'danger' ? 'red' : undefined}
                      onClick={() => { setMoreOpened(false); a.onClick(); }}
                    >
                      {a.label}
                    </Menu.Item>
                  ))}
                </Menu.Dropdown>
              </Menu>
            )}
            {singleExtra && <ActionButton key="single" action={singleExtra.variant === 'danger' ? singleExtra : { ...singleExtra, variant: 'secondary' }} />}
            {primary && <ActionButton key="primary" action={primary} />}
          </Group>
        )}
      </Group>
    </div>
  );
}
