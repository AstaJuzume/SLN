import {
  Table,
  Text,
  Box,
  Group,
  Pagination,
  Skeleton,
  Center,
  Stack,
  Menu,
  Checkbox,
  Button,
} from '@mantine/core';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
  type VisibilityState,
} from '@tanstack/react-table';
import { useState, type ReactNode, type CSSProperties } from 'react';
import React from 'react';
import { CaretUp, CaretDown, CaretUpDown, DotsThreeVertical, Columns } from '@phosphor-icons/react';
import { TruncatedText } from '@/components/ui';
import { FilterBar, type FilterConfig } from '@/components/ui/FilterBar';
import { useDemoState } from '@/lib/demo';

const EMPTY_ROWS: unknown[] = [];

export interface DataTableProps<T> {
  columns: ColumnDef<T, unknown>[];
  data: T[];
  isLoading?: boolean;
  emptyState?: ReactNode;
  pageSize?: number;
  onRowClick?: (row: T) => void;
  rowActions?: (row: T) => ReactNode;
  rowStyle?: (row: T) => CSSProperties;
  stickyFirstColumn?: boolean;
  hiddenColumns?: string[];
  search?: {
    value: string;
    onChange: (val: string) => void;
    placeholder?: string;
  };
  filters?: FilterConfig[];
  onClearFilters?: () => void;
  toolbarExtra?: ReactNode;
  title?: ReactNode;
}

function renderCell(value: ReactNode): ReactNode {
  if (value === null || value === undefined || value === '' || value === 0) {
    if (value === 0) return value;
    return <Text c="var(--color-text-muted)" fz="15px">—</Text>;
  }
  if (typeof value === 'string') return <TruncatedText value={value} maxWidth={160} />;
  return value;
}

export function DataTable<T>({
  columns,
  data,
  isLoading,
  emptyState,
  pageSize = 10,
  onRowClick,
  rowActions,
  rowStyle,
  stickyFirstColumn = true,
  hiddenColumns,
  search,
  filters,
  onClearFilters,
  toolbarExtra,
  title,
}: DataTableProps<T>) {
  const { state: demoState } = useDemoState();
  if (demoState === 'Tuščia') data = EMPTY_ROWS as T[];
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(
    () => Object.fromEntries((hiddenColumns ?? []).map(id => [id, false]))
  );

  const actionColumn: ColumnDef<T, unknown> = {
    id: '__actions',
    header: 'Veiksmai',
    cell: ({ row }) => (
      <Group gap={2} wrap="nowrap" onClick={(e) => e.stopPropagation()} style={{ justifyContent: 'flex-end' }}>
        {rowActions?.(row.original)}
      </Group>
    ),
    size: 64,
    enableSorting: false,
  };

  const allColumns = [...columns, actionColumn];

  const table = useReactTable({
    data,
    columns: allColumns,
    state: { sorting, columnVisibility },
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize } },
  });

  const columnsMenu = (
    <Menu shadow="md" width={220} position="bottom-end">
      <Menu.Target>
        <Button
          variant="outline"
          size="sm"
          leftSection={<Columns size={16} />}
          styles={{ root: { height: 36, backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-btn-secondary-border)', color: 'var(--color-btn-secondary-text)', fontWeight: 400, flexShrink: 0 } }}
        >
          Stulpeliai
        </Button>
      </Menu.Target>
      <Menu.Dropdown>
        {table.getAllLeafColumns()
          .filter(col => col.id !== '__actions')
          .map(col => (
            <Menu.Item
              key={col.id}
              closeMenuOnClick={false}
              onClick={() => col.toggleVisibility()}
              leftSection={<Checkbox checked={col.getIsVisible()} readOnly size="xs" styles={{ input: { cursor: 'pointer' } }} />}
            >
              {typeof col.columnDef.header === 'string' ? col.columnDef.header : col.id}
            </Menu.Item>
          ))}
      </Menu.Dropdown>
    </Menu>
  );

  if (isLoading) {
    return (
      <Stack gap="xs">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} height={52} radius="sm" />
        ))}
      </Stack>
    );
  }

  const titleNode = title ? (
    <Text fw={600} fz="16px" c="var(--color-text-strong)" style={{ lineHeight: '1.25', flexShrink: 0 }}>{title}</Text>
  ) : null;

  const filterRow = (
    <Group gap="sm" wrap="nowrap" align="center">
      <FilterBar
        searchValue={search?.value ?? ''}
        onSearchChange={search?.onChange ?? (() => {})}
        searchPlaceholder={search?.placeholder}
        filters={filters ?? []}
        onClear={onClearFilters ?? (() => {})}
        extra={toolbarExtra}
      />
      <Box style={{ marginLeft: 'auto', flexShrink: 0 }}>
        {columnsMenu}
      </Box>
    </Group>
  );

  const titleAndColumnsRow = (
    <Group gap="sm" wrap="nowrap" align="center">
      {titleNode}
      {toolbarExtra ? <Box>{toolbarExtra}</Box> : null}
      <Box style={{ marginLeft: 'auto', flexShrink: 0 }}>
        {columnsMenu}
      </Box>
    </Group>
  );

  const hasSearchOrFilters = search || (filters && filters.length > 0);

  const toolbar = title && hasSearchOrFilters ? (
    <Stack gap={16}>
      <Box>{titleNode}</Box>
      {filterRow}
    </Stack>
  ) : title ? (
    titleAndColumnsRow
  ) : hasSearchOrFilters ? (
    filterRow
  ) : null;

  return (
    <Stack gap="sm">
      {toolbar}
      <Box style={{ overflowX: 'auto', position: 'relative' }}>
        <Table className="sl-dt" horizontalSpacing="md" verticalSpacing="sm" style={{ width: 'max-content', minWidth: '100%', borderCollapse: 'collapse' }}>
          <Table.Thead>
            <Table.Tr>
              {table.getHeaderGroups().map((headerGroup) =>
                headerGroup.headers.map((header, idx) => {
                  const canSort = header.column.getCanSort();
                  const sortDir = header.column.getIsSorted();
                  const isLast = idx === headerGroup.headers.length - 1;
                  return (
                    <Table.Th
                      key={header.id}
                      onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                      style={{
                        cursor: canSort ? 'pointer' : 'default',
                        userSelect: 'none',
                        fontSize: '13px',
                        fontWeight: 600,
                        color: 'var(--color-text-secondary)',
                        height: 44,
                        whiteSpace: 'nowrap',
                        padding: '12px 16px',
                        textAlign: isLast ? 'right' : 'left',
                        borderBottom: '1px solid var(--color-border)',
                        position: 'sticky',
                        top: 0,
                        backgroundColor: '#F8FAFC',
                        zIndex: 2,
                        ...(stickyFirstColumn && idx === 0 ? { left: 0, zIndex: 3 } : {}),
                        ...(header.id === '__actions' ? { right: 0, zIndex: 3 } : {}),
                      }}
                    >
                      <Group gap={4} wrap="nowrap" style={{ display: 'inline-flex', justifyContent: isLast ? 'flex-end' : 'flex-start', width: '100%' }}>
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {canSort && (
                          <Box style={{ display: 'inline-flex' }}>
                            {sortDir === 'asc' ? <CaretUp size={13} color="var(--color-text-muted)" /> : sortDir === 'desc' ? <CaretDown size={13} color="var(--color-text-muted)" /> : <CaretUpDown size={13} color="var(--color-border)" />}
                          </Box>
                        )}
                      </Group>
                    </Table.Th>
                  );
                }),
              )}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {data.length === 0 ? (
              <Table.Tr>
                <Table.Td colSpan={allColumns.length} style={{ textAlign: 'center', padding: '48px 0' }}>
                  <Center>
                    <Stack align="center" gap="xs">
                      <DotsThreeVertical size={32} color="var(--color-text-muted)" />
                      <Text c="var(--color-text-muted)" fz="15px">
                        {emptyState ?? 'Įrašų nėra'}
                      </Text>
                    </Stack>
                  </Center>
                </Table.Td>
              </Table.Tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <Table.Tr
                  key={row.id}
                  onClick={() => onRowClick?.(row.original)}
                  style={{
                    cursor: onRowClick ? 'pointer' : 'default',
                    height: 52,
                    transition: 'background-color 0.15s',
                    borderBottom: '1px solid var(--color-border)',
                    ...rowStyle?.(row.original),
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'var(--color-row-hover)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                  }}
                >
                  {row.getVisibleCells().map((cell, idx) => {
                    const isLast = idx === row.getVisibleCells().length - 1;
                    const isActionsCol = cell.column.id === '__actions';
                    const cellContent = cell.column.id === '__actions'
                      ? flexRender(cell.column.columnDef.cell, cell.getContext())
                      : renderCell(flexRender(cell.column.columnDef.cell, cell.getContext()));
                    const isBadgeContent = React.isValidElement(cellContent) && (
                      ((cellContent as React.ReactElement).type as any)?.displayName === 'StatusBadge' ||
                      (React.isValidElement((cellContent as React.ReactElement).props?.children) && (((cellContent as React.ReactElement).props?.children as React.ReactElement).type as any)?.displayName === 'StatusBadge')
                    );
                    return (
                      <Table.Td
                        key={cell.id}
                        style={{
                          fontSize: '15px',
                          whiteSpace: isBadgeContent ? 'nowrap' : 'nowrap',
                          maxWidth: isActionsCol || isBadgeContent ? undefined : 280,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          padding: '12px 16px',
                          textAlign: isLast ? 'right' : 'left',
                          fontVariantNumeric: 'tabular-nums',
                          ...(stickyFirstColumn && idx === 0 ? { position: 'sticky', left: 0, backgroundColor: 'var(--color-surface)', zIndex: 1 } : {}),
                          ...(isActionsCol ? { position: 'sticky', right: 0, backgroundColor: 'var(--color-surface)', zIndex: 1, width: '1%', paddingLeft: 8, paddingRight: 12 } : {}),
                        }}
                      >
                        {cellContent}
                      </Table.Td>
                    );
                  })}
                </Table.Tr>
              ))
            )}
          </Table.Tbody>
        </Table>
      </Box>
      {data.length > 0 && <Group justify="space-between" px={4} style={{ minHeight: 32 }}>
        <Text fz="14px" c="var(--color-text-secondary)">
          {`Rodoma ${table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}–${Math.min((table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize, data.length)} iš ${data.length}`}
        </Text>
        {table.getPageCount() > 1 && (
          <Pagination
            total={table.getPageCount()}
            value={table.getState().pagination.pageIndex + 1}
            onChange={(p) => table.setPageIndex(p - 1)}
            size="sm"
          />
        )}
      </Group>}
    </Stack>
  );
}
