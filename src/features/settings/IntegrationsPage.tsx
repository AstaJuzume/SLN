import { Card, Group, Box, Text, Stack, Divider, Table, Badge, Button, Alert } from '@mantine/core';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useGetIntegrations, useRefreshIntegration } from './api/hooks';
import { formatDateTime } from '@/utils/format';

export default function IntegrationsPage() {
  const { data: integrations, isLoading } = useGetIntegrations();
  const refresh = useRefreshIntegration();
  const busy = (id: string) => refresh.isPending && refresh.variables?.id === id;

  return (
    <Box>
      <PageHeader title="Integracijos" code="E30" breadcrumbs={[{ label: 'Nustatymai', href: '/nustatymai' }, { label: 'Integracijos' }]} showBack />
      <Stack gap="md">
        {isLoading ? <Text c="var(--color-text-hint)">Kraunama...</Text> :
          integrations?.map(int_ => (
            <Card key={int_.id} radius="sm" style={{ backgroundColor: 'var(--color-surface)' }}>
              <Stack gap="md">
                <Group justify="space-between">
                  <Group gap="md">
                    <Box>
                      <Text fw={500}>{int_.name}</Text>
                      <Text fz="13px" c="var(--color-text-hint)">{int_.id === 'int-001' || int_.id === 'int-002' ? int_.type : `SharePoint aplankas (Excel): /Kuro sąskaitos`}</Text>
                    </Box>
                  </Group>
                  <Group gap="sm">
                    <StatusBadge status={int_.status} />
                    {int_.status === 'Klaida' && <Button size="sm" variant="default" loading={busy(int_.id)} onClick={() => refresh.mutate({ id: int_.id, mode: 'test' })}>Tikrinti ryšį</Button>}
                    {int_.status === 'Veikia' && <Button size="sm" variant="default" loading={busy(int_.id)} onClick={() => refresh.mutate({ id: int_.id, mode: 'refresh' })}>Atnaujinti duomenis</Button>}
                  </Group>
                </Group>
                <Group gap="md" grow>
                  <Box><Text fz="13px" c="var(--color-text-hint)">Paskutinė sėkminga užklausa</Text><Text fz="13px">{formatDateTime(int_.lastFetch)}</Text></Box>
                  <Box><Text fz="13px" c="var(--color-text-hint)">Apdorota įrašų</Text><Text fz="13px">{int_.processedRecords}</Text></Box>
                </Group>
                {int_.errorExplanation && (
                  <Alert color="red" variant="light">{int_.errorExplanation}</Alert>
                )}
                {int_.columnMappings && int_.columnMappings.length > 0 && (
                  <>
                    <Divider />
                    <Text fw={500} fz="15px">Stulpelių atitikimas</Text>
                    <Table>
                      <Table.Thead><Table.Tr><Table.Th>Laukas</Table.Th><Table.Th>Excel stulpelis</Table.Th></Table.Tr></Table.Thead>
                      <Table.Tbody>
                        {int_.columnMappings.map((cm, i) => (
                          <Table.Tr key={i}>
                            <Table.Td>{cm.target}</Table.Td>
                            <Table.Td>{cm.sourceColumn}</Table.Td>
                          </Table.Tr>
                        ))}
                      </Table.Tbody>
                    </Table>
                  </>
                )}
                {int_.mappings.length > 0 && (
                  <>
                    <Divider />
                    <Text fw={500} fz="15px">Atvaizdavimai</Text>
                    <Table>
                      <Table.Thead><Table.Tr><Table.Th>Išorinis objektas</Table.Th><Table.Th>Vidinis objektas</Table.Th><Table.Th>Aktyvus</Table.Th></Table.Tr></Table.Thead>
                      <Table.Tbody>
                        {int_.mappings.map((m, i) => (
                          <Table.Tr key={i}>
                            <Table.Td>{m.externalObject}</Table.Td>
                            <Table.Td>{m.internalName}</Table.Td>
                            <Table.Td>{m.active ? <Badge color="green" variant="light" radius="xl" size="sm">Taip</Badge> : <Badge color="gray" variant="light" radius="xl" size="sm">Ne</Badge>}</Table.Td>
                          </Table.Tr>
                        ))}
                      </Table.Tbody>
                    </Table>
                  </>
                )}
              </Stack>
            </Card>
          ))
        }
        <Alert color="blue" variant="light">
          <Text fz="13px">Konfigūracija matoma tik administratoriui. Vadybininko ekrane rodomas konkretus padarinys, pvz. „Vieta neatnaujinta nuo 09:10“. Ryšio laukai paslėpti; techniniai klaidų kodai — tik administratoriaus vaizde.</Text>
        </Alert>
      </Stack>
    </Box>
  );
}
