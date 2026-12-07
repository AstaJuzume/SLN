import { needsFuelAllocationReview } from '@/features/fuel/fuel-allocation';
import { useCurrentUser } from '@/features/auth/api/hooks';
import {
  Avatar,
  Group,
  Text,
  ActionIcon,
  TextInput,
  Stack,
  Box,
  ScrollArea,
  Tooltip,
  Drawer,
  Burger,
  Popover,
  Divider,
  UnstyledButton,
} from '@mantine/core';
import { useDisclosure, useDebouncedValue, useLocalStorage } from '@mantine/hooks';
import {
  Bell,
  MagnifyingGlass,
  X,
  CaretLeft,
  CaretRight,
  Clock,
  GasPump,
  Receipt,
  Warning,
  SidebarSimple,
} from '@phosphor-icons/react';
import { useState, useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { navGroups } from '@/config/navigation';
import { GlobalSearch } from './GlobalSearch';
import { ROLES } from '@/features/auth/types';
import { useGetReminders, useGetFuelTransactions, useGetInvoices } from '@/lib/hooks';
import { isExpired, isExpiringSoon, formatDate } from '@/utils/format';
import { Flask, CaretDoubleLeft, CaretDoubleRight } from '@phosphor-icons/react';
import { useDemoState, statesFor } from '@/lib/demo';
import { Button as MantineButton, SegmentedControl, Skeleton, Alert, Card } from '@mantine/core';

const HEADER_HEIGHT = 64;
const SIDEBAR_EXPANDED = 248;
const SIDEBAR_COLLAPSED = 72;

interface NotificationItem {
  id: string;
  icon: React.ReactNode;
  iconColor: string;
  title: string;
  object: string;
  time: string;
  href: string;
}

function SidebarContent({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const location = useLocation();

  return (
    <ScrollArea h={`calc(100vh - ${HEADER_HEIGHT}px)`} type="never" offsetScrollbars={false}>
      <Box p="sm">
        {navGroups.map((group, gIdx) => (
          <Box key={group.label} mb="xs">
            {!collapsed ? (
              <Text
                px="md"
                pt={gIdx === 0 ? 'xs' : 'sm'}
                pb="6px"
                style={{
                  fontSize: '13px',
                  color: 'var(--color-text-muted)',
                  fontWeight: 500,
                }}
              >
                {group.label}
              </Text>
            ) : (
              <Box mx="sm" my="sm" style={{ height: 1, backgroundColor: 'var(--color-border)' }} />
            )}
            {group.items.map((item) => {
              const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
              const Icon = item.icon;
              return (
                <Link key={item.path} to={item.path} onClick={onNavigate} style={{ textDecoration: 'none' }}>
                  <Box
                    px="md"
                    style={{
                      position: 'relative',
                      display: 'flex',
                      alignItems: 'center',
                      gap: collapsed ? 0 : 12,
                      justifyContent: collapsed ? 'center' : 'flex-start',
                      height: 36,
                      borderRadius: '8px',
                      backgroundColor: isActive ? 'var(--color-accent-tint)' : 'transparent',
                      color: isActive ? 'var(--color-accent)' : 'var(--color-text-secondary)',
                      fontWeight: isActive ? 500 : 400,
                      fontSize: '15px',
                      cursor: 'pointer',
                      transition: 'background-color 0.15s, color 0.15s',
                      marginBottom: 2,
                    }}
                    onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.backgroundColor = 'var(--color-row-hover)'; }}
                    onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.backgroundColor = 'transparent'; }}
                  >
                    {isActive && (
                      <Box style={{ position: 'absolute', left: collapsed ? 4 : 0, top: 6, bottom: 6, width: 3, backgroundColor: 'var(--color-accent)', borderRadius: '0 3px 3px 0' }} />
                    )}
                    <Tooltip label={item.label} position="right" disabled={!collapsed} withinPortal>
                      <Box style={{ display: 'flex', alignItems: 'center', gap: collapsed ? 0 : 12 }}>
                        <Icon size={18} weight={isActive ? 'fill' : 'regular'} />
                        {!collapsed && <Text fz="15px">{item.label}</Text>}
                      </Box>
                    </Tooltip>
                  </Box>
                </Link>
              );
            })}
          </Box>
        ))}
      </Box>
    </ScrollArea>
  );
}

function NotificationPopover({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const [opened, setOpened] = useState(false);
  const { data: reminders } = useGetReminders();
  const { data: fuelTxns } = useGetFuelTransactions();
  const { data: invoices } = useGetInvoices();
  const [readIds, setReadIds] = useState<Set<string>>(new Set());

  const expiringReminders = (reminders ?? []).filter(r => !r.read && r.category === 'document' && (isExpired(r.deadline) || isExpiringSoon(r.deadline, 30)));
  const fuelIssues = (fuelTxns ?? [])
    .filter(t => t.comparisonResult !== 'Sutampa' || needsFuelAllocationReview(t))
    .sort((a, b) => Number(needsFuelAllocationReview(b)) - Number(needsFuelAllocationReview(a)));
  const invoiceErrors = (invoices ?? []).filter(i => i.sendStatus === 'Siuntimo klaida' || i.transferStatus === 'Perdavimo klaida');

  const items: NotificationItem[] = [
    ...expiringReminders.map(r => ({
      id: `r-${r.id}`,
      icon: <Clock size={16} />,
      iconColor: isExpired(r.deadline) ? 'var(--color-error)' : 'var(--color-warning)',
      title: r.type,
      object: r.relatedObjectName,
      time: formatDate(r.deadline),
      href: '/priminimai',
    })),
    ...fuelIssues.slice(0, 5).map(t => ({
      id: `f-${t.id}`,
      icon: <GasPump size={16} />,
      iconColor: 'var(--color-error)',
      title: needsFuelAllocationReview(t) ? 'Patikrinkite pylimą į vilkiką (mažiau nei 240 l)' : t.comparisonResult,
      object: `${t.cardIdentifier ?? '—'}`,
      time: formatDate(t.date),
      href: `/kuras/${t.id}`,
    })),
    ...invoiceErrors.slice(0, 5).map(i => ({
      id: `i-${i.id}`,
      icon: <Receipt size={16} />,
      iconColor: 'var(--color-error)',
      title: i.sendStatus === 'Siuntimo klaida' ? 'Sąskaitos siuntimo klaida' : 'Perdavimo klaida',
      object: i.number,
      time: formatDate(i.issueDate),
      href: `/saskaitos/${i.id}`,
    })),
  ];

  const unreadCount = items.filter(i => !readIds.has(i.id)).length;

  const handleClick = (item: NotificationItem) => {
    setReadIds(prev => new Set([...prev, item.id]));
    setOpened(false);
    navigate(item.href);
  };

  const markAllRead = () => {
    setReadIds(new Set(items.map(i => i.id)));
  };

  return (
    <Popover
      opened={opened}
      onChange={setOpened}
      position="bottom-end"
      width={380}
      shadow="md"
      offset={8}
    >
      <Popover.Target>
        <Box onClick={() => setOpened((o) => !o)} style={{ display: 'inline-flex' }}>{children}</Box>
      </Popover.Target>
      <Popover.Dropdown style={{ padding: 0, zIndex: 'var(--z-dropdown)' }}>
        <Box p={16} style={{ borderBottom: '1px solid var(--color-border)' }}>
          <Text fw={600} fz="16px" c="var(--color-text-strong)">Pranešimai</Text>
          <Text fz="13px" c="var(--color-text-muted)">{unreadCount > 0 ? `${unreadCount} neperskaityti` : 'Visi perskaityti'}</Text>
        </Box>
        <ScrollArea.Autosize mah={400} type="never">
          {items.length === 0 ? (
            <Box p={24} style={{ textAlign: 'center' }}>
              <Text fz="13px" c="var(--color-text-muted)">Naujų pranešimų nėra</Text>
            </Box>
          ) : (
            <Stack gap={0}>
              {items.map(item => {
                const isUnread = !readIds.has(item.id);
                return (
                  <UnstyledButton
                    key={item.id}
                    onClick={() => handleClick(item)}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 12,
                      padding: '12px 16px',
                      borderBottom: '1px solid var(--color-border)',
                      width: '100%',
                      textAlign: 'left',
                    }}
                  >
                    <Box style={{ color: item.iconColor, flexShrink: 0, marginTop: 2 }}>{item.icon}</Box>
                    <Box style={{ flex: 1, minWidth: 0 }}>
                      <Group gap="sm" align="center" wrap="nowrap">
                        <Text fz="14px" fw={500} c="var(--color-text-strong)" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.title}</Text>
                        {isUnread && <Box style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: 'var(--color-accent)', flexShrink: 0 }} />}
                      </Group>
                      <Text fz="13px" c="var(--color-text-secondary)">{item.object}</Text>
                      <Text fz="12px" c="var(--color-text-muted)">{item.time}</Text>
                    </Box>
                  </UnstyledButton>
                );
              })}
            </Stack>
          )}
        </ScrollArea.Autosize>
        <Box p={12} style={{ borderTop: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <UnstyledButton onClick={markAllRead} style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>
            Pažymėti visus perskaitytais
          </UnstyledButton>
          <UnstyledButton onClick={() => { setOpened(false); navigate('/priminimai'); }} style={{ fontSize: '13px', color: 'var(--color-accent)' }}>
            Visi priminimai
          </UnstyledButton>
        </Box>
      </Popover.Dropdown>
    </Popover>
  );
}

function DemoButton() {
  const location = useLocation();
  const [opened, setOpened] = useState(false);
  const { state: demoState, setState: setDemoState } = useDemoState();
  const states = statesFor(location.pathname);

  return (
    <Popover opened={opened} onChange={setOpened} position="bottom-end" width={280} shadow="md" offset={8}>
      <Popover.Target>
        <MantineButton
          size="sm"
          variant="default"
          leftSection={<Flask size={16} />}
          onClick={() => setOpened(o => !o)}
          styles={{ root: { height: 36, fontSize: '14px', fontWeight: 500, color: 'var(--color-text-secondary)' } }}
        >
          {demoState === 'Užpildyta' ? 'Demo' : `Demo: ${demoState}`}
        </MantineButton>
      </Popover.Target>
      <Popover.Dropdown style={{ padding: 16, zIndex: 'var(--z-dropdown)' }}>
        <Stack gap={12}>
          <Text fw={600} fz="15px" c="var(--color-text-strong)">Demonstracinės būsenos</Text>
          <Text fz="13px" c="var(--color-text-muted)">Perjunkite, kaip atrodo šis ekranas skirtingose situacijose. Visi duomenys išgalvoti.</Text>
          <SegmentedControl
            orientation="vertical"
            fullWidth
            size="sm"
            value={demoState}
            onChange={(v) => { setDemoState(v); setOpened(false); }}
            data={states.map(s => ({ label: s, value: s }))}
          />
        </Stack>
      </Popover.Dropdown>
    </Popover>
  );
}

function DemoStateView({ children }: { children: React.ReactNode }) {
  const { state, setState } = useDemoState();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  if (state === 'Kraunama') {
    return (
      <Stack gap="md">
        <Skeleton height={36} width={280} radius="sm" />
        <Group grow>{[0, 1, 2].map(i => <Skeleton key={i} height={110} radius="md" />)}</Group>
        <Skeleton height={360} radius="md" />
      </Stack>
    );
  }
  const reset = () => setState('Užpildyta');
  const banner = (() => {
    switch (state) {
      case 'Klaida': return { color: 'red', title: 'Duomenų atnaujinti nepavyko', text: 'Rodomi paskutiniai turimi duomenys (atnaujinta 2026-10-06 08:00). Darbą galite tęsti.', action: 'Bandyti dar kartą' };
      case 'Vėluojantys duomenys': return { color: 'orange', title: 'Vieta neatnaujinta nuo 09:10', text: 'Sekimo šaltinis vėluoja. Rodoma paskutinė žinoma vieta su matavimo laiku.', action: 'Atnaujinti' };
      case 'Trūksta likučio': return { color: 'orange', title: 'Trūksta pabaigos likučio', text: 'DEMO-01 spalio pabaigos likutis negautas. Nurašomas kiekis neskaičiuojamas, kol likutis nebus įvestas su paaiškinimu.', action: 'Įvesti likutį' };
      case 'Sėkmė': return { color: 'green', title: 'Dokumentas nuskaitytas', text: 'Rasti 12 laukų, 3 iš jų reikia patikrinti.', action: 'Tikrinti duomenis' };
      case 'Nepalaikomas failas': return { color: 'red', title: 'Šis failo formatas nepalaikomas', text: 'Įkelkite PDF, JPG arba PNG failą.', action: 'Pasirinkti kitą failą' };
      default: return null;
    }
  })();
  if (state === 'Tuščia' && (pathname === '/' || pathname.startsWith('/apzvalga'))) {
    return (
      <Card withBorder radius="md" p={40}>
        <Stack align="center" gap="xs">
          <Text fw={600} fz="16px" c="var(--color-text-strong)">Šiandien darbų nėra</Text>
          <Text fz="14px" c="var(--color-text-secondary)">Sukurkite pirmą užsakymą arba nuskaitykite užsakymo dokumentą.</Text>
          <MantineButton mt="sm" onClick={() => navigate('/uzsakymai/naujas')}>Naujas užsakymas</MantineButton>
        </Stack>
      </Card>
    );
  }
  return (
    <>
      {banner && (
        <Alert color={banner.color} variant="light" mb="md" title={banner.title}>
          <Group justify="space-between" wrap="nowrap" gap="md">
            <Text fz="14px">{banner.text}</Text>
            <MantineButton size="xs" variant="default" onClick={() => { reset(); if (banner.action === 'Tikrinti duomenis') navigate('/di-nuskaitymas/perziura/di-001'); }}>{banner.action}</MantineButton>
          </Group>
        </Alert>
      )}
      {children}
    </>
  );
}

export function AppShellLayout() {
  const [drawerOpened, { toggle: toggleDrawer, close: closeDrawer }] = useDisclosure(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useLocalStorage<boolean>({
    key: 'salune-sidebar-collapsed',
    defaultValue: typeof window !== 'undefined' && window.innerWidth < 1280,
  });
  const pagePadding = 24;
  const [searchValue, setSearchValue] = useState('');
  const [debounced] = useDebouncedValue(searchValue, 300);
  const location = useLocation();
  const navigate = useNavigate();
  const { data: user } = useCurrentUser();
  const { data: reminders } = useGetReminders();
  const { data: fuelTxns } = useGetFuelTransactions();
  const { data: invoices } = useGetInvoices();
  const [notifOpened, { toggle: toggleNotif, close: closeNotif }] = useDisclosure(false);

  const unreadDocumentCount = (reminders ?? []).filter(r => !r.read && r.category === 'document' && (isExpired(r.deadline) || isExpiringSoon(r.deadline, 30))).length;
  const fuelIssueCount = (fuelTxns ?? []).filter(t => t.comparisonResult !== 'Sutampa' || needsFuelAllocationReview(t)).length;
  const invoiceErrorCount = (invoices ?? []).filter(i => i.sendStatus === 'Siuntimo klaida' || i.transferStatus === 'Perdavimo klaida').length;
  const totalUnread = unreadDocumentCount + fuelIssueCount + invoiceErrorCount;
  const sidebarWidth = sidebarCollapsed ? SIDEBAR_COLLAPSED : SIDEBAR_EXPANDED;

  useEffect(() => { closeDrawer(); }, [location.pathname, closeDrawer]);


  // Close notification popover on navigation
  useEffect(() => { closeNotif(); }, [location.pathname, closeNotif]);

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      {/* Sidebar — full height, left column */}
      <Box
        style={{
          width: sidebarWidth,
          flexShrink: 0,
          backgroundColor: 'var(--color-surface)',
          borderRight: '1px solid var(--color-border)',
          transition: 'width 200ms ease',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
        }}
        visibleFrom="lg"
      >
        {/* Logo block — same height as header, only the logo */}
        <Box
          style={{
            height: HEADER_HEIGHT,
            display: 'flex',
            alignItems: 'center',
            justifyContent: sidebarCollapsed ? 'center' : 'space-between',
            gap: 4,
            paddingLeft: sidebarCollapsed ? 0 : 24,
            paddingRight: sidebarCollapsed ? 0 : 12,
            borderBottom: '1px solid var(--color-border)',
            flexShrink: 0,
          }}
        >
          {sidebarCollapsed ? (
            <Text fw={700} fz="18px" c="var(--color-accent)">S</Text>
          ) : (
            <Text fw={700} fz="18px" c="var(--color-accent)" style={{ letterSpacing: '0.5px' }}>SALŪNĖ</Text>
          )}
          <Tooltip label={sidebarCollapsed ? 'Išskleisti meniu' : 'Suskleisti meniu'} position="right" withinPortal>
            <ActionIcon
              variant="subtle"
              size={28}
              radius="md"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              aria-label={sidebarCollapsed ? 'Išskleisti meniu' : 'Suskleisti meniu'}
              styles={{ root: { color: 'var(--color-text-secondary)' } }}
            >
              {sidebarCollapsed ? <CaretDoubleRight size={16} /> : <CaretDoubleLeft size={16} />}
            </ActionIcon>
          </Tooltip>
        </Box>
        <SidebarContent collapsed={sidebarCollapsed} />
      </Box>

      {/* Right column — header + content */}
      <Box style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Header */}
        <Box
          style={{
            height: HEADER_HEIGHT,
            flexShrink: 0,
            backgroundColor: 'var(--color-surface)',
            borderBottom: '1px solid var(--color-border)',
            padding: '0 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            zIndex: 'var(--z-sticky)',
          }}
        >
          <Group gap="md" style={{ flex: 1, minWidth: 0 }}>
            <Box hiddenFrom="lg">
              <Burger opened={drawerOpened} onClick={toggleDrawer} size="sm" />
            </Box>
            <GlobalSearch />
          </Group>
          <Group gap="sm">
            <DemoButton />
            <NotificationPopover>
              <Box style={{ position: 'relative' }}>
                <ActionIcon variant="subtle" size="lg" aria-label="Pranešimai">
                  <Bell size={20} />
                </ActionIcon>
                {totalUnread > 0 && (
                  <Box
                    style={{
                      position: 'absolute',
                      top: 2,
                      right: 2,
                      minWidth: 14,
                      height: 14,
                      borderRadius: 999,
                      backgroundColor: 'var(--color-error)',
                      color: '#fff',
                      fontSize: 9,
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '0 3px',
                      pointerEvents: 'none',
                      border: '1.5px solid var(--color-surface)',
                    }}
                  >
                    {totalUnread > 99 ? '99+' : totalUnread}
                  </Box>
                )}
              </Box>
            </NotificationPopover>
            {user && (
              <Group gap="xs" wrap="nowrap" visibleFrom="lg">
                <Avatar size="sm" color="accent" radius="xl">
                  {user.firstName[0]}{user.lastName[0]}
                </Avatar>
                <Box>
                  <Text fz="13px" fw={500}>{user.firstName} {user.lastName}</Text>
                  <Text fz="13px" c="var(--color-text-muted)">{ROLES[user.role].label}</Text>
                </Box>
              </Group>
            )}
          </Group>
        </Box>

        {/* Content area */}
        <Box style={{ flex: 1, overflow: 'auto', backgroundColor: 'var(--color-page-bg)' }}>
          <Box style={{ padding: `${pagePadding}px` }}>
            <DemoStateView><Outlet /></DemoStateView>
          </Box>
        </Box>
      </Box>


      {/* Mobile drawer */}
      <Drawer
        opened={drawerOpened}
        onClose={closeDrawer}
        size={SIDEBAR_EXPANDED}
        padding={0}
        withCloseButton={false}
        hiddenFrom="lg"
        styles={{ overlay: { zIndex: 'var(--z-drawer)' }, content: { zIndex: 'var(--z-drawer)' } }}
      >
        <Box style={{ height: HEADER_HEIGHT, display: 'flex', alignItems: 'center', paddingLeft: 24, paddingRight: 16, borderBottom: '1px solid var(--color-border)' }}>
          <Text fw={700} fz="18px" c="var(--color-accent)" style={{ letterSpacing: '0.5px' }}>SALŪNĖ</Text>
        </Box>
        <SidebarContent collapsed={false} onNavigate={closeDrawer} />
      </Drawer>
    </div>
  );
}
