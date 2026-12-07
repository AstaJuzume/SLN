import { ActionIcon, Group, Menu, Tooltip } from '@mantine/core';
import { DotsThree } from '@phosphor-icons/react';
import React, { type ReactNode } from 'react';

export interface RowActionProps {
  leftSection?: ReactNode;
  onClick: () => void;
  color?: string;
  children: ReactNode;
}
/** Declarative row action; rendered by RowActions. */
export function RowAction(_props: RowActionProps) {
  return null;
}

/**
 * Row actions are always visible as icon buttons with tooltips.
 * "Atidaryti" is skipped (the row itself opens the card). Up to 3 actions are shown;
 * a "⋯" menu appears only when it would hold 2 or more actions.
 */
export function RowActions({ children, maxVisible = 3 }: { children: ReactNode; maxVisible?: number }) {
  const items = React.Children.toArray(children)
    .filter((c): c is React.ReactElement<RowActionProps> => React.isValidElement(c))
    .map((c) => c.props)
    .filter((p) => String(p.children) !== 'Atidaryti');
  const nonDanger = items.filter((i) => i.color !== 'red');
  const danger = items.filter((i) => i.color === 'red');
  let visible = nonDanger.slice(0, maxVisible);
  let rest = [...nonDanger.slice(maxVisible), ...danger];
  if (rest.length === 1) { visible = [...visible, rest[0]]; rest = []; }
  return (
    <Group gap={2} wrap="nowrap" justify="flex-end" style={{ display: 'inline-flex' }}>
      {visible.map((a, i) => (
        <Tooltip key={i} label={a.children} withinPortal>
          <ActionIcon variant="subtle" size={32} radius="md" color={a.color === 'red' ? 'red' : 'gray'} aria-label={String(a.children)}
            onClick={(e) => { e.stopPropagation(); a.onClick(); }}>
            {a.leftSection}
          </ActionIcon>
        </Tooltip>
      ))}
      {rest.length > 0 && (
        <Menu shadow="md" width={220} position="bottom-end" withinPortal>
          <Menu.Target>
            <ActionIcon variant="subtle" size={32} radius="md" color="gray" aria-label="Daugiau veiksmų" onClick={(e) => e.stopPropagation()}>
              <DotsThree size={18} />
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown>
            {rest.map((a, i) => (
              <Menu.Item key={i} leftSection={a.leftSection} color={a.color} onClick={a.onClick}>{a.children}</Menu.Item>
            ))}
          </Menu.Dropdown>
        </Menu>
      )}
    </Group>
  );
}
