import { Card, Group, Box, Text, Stack, Divider, Table, Badge, Button, Alert, Progress } from '@mantine/core';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useGetMigrationPackages, useDecideMigration } from './api/hooks';

export default function MigrationPage() {
  const { data: packages, isLoading } = useGetMigrationPackages();
  const decide = useDecideMigration();

  return (
    <Box>
      <PageHeader title="Duomenų migracija (KLEVAS)" code="E31" breadcrumbs={[{ label: 'Nustatymai', href: '/nustatymai' }, { label: 'Migracija' }]} showBack />
      <Stack gap="md">
        {isLoading ? <Text c="var(--color-text-hint)">Kraunama...</Text> :
          packages?.map(pkg => (
            <Card key={pkg.id} radius="sm" style={{ backgroundColor: 'var(--color-surface)' }}>
              <Stack gap="md">
                <Group justify="space-between">
                  <Box>
                    <Text fw={500}>{pkg.fileName}</Text>
                    <Text fz="13px" c="var(--color-text-hint)">{pkg.objectGroups.join(', ')}</Text>
                  </Box>
                  <StatusBadge status={pkg.status} />
                </Group>
                <Group gap="md" grow>
                  <Box><Text fz="13px" c="var(--color-text-hint)">Rasta</Text><Text fw={500}>{pkg.found}</Text></Box>
                  <Box><Text fz="13px" c="var(--color-text-hint)">Tinkami</Text><Text fw={500} c="var(--color-success)">{pkg.valid}</Text></Box>
                  <Box><Text fz="13px" c="var(--color-text-hint)">Dublikatai</Text><Text fw={500} c="var(--color-warning)">{pkg.duplicates}</Text></Box>
                  <Box><Text fz="13px" c="var(--color-text-hint)">Klaidos</Text><Text fw={500} c="var(--color-error)">{pkg.errors}</Text></Box>
                </Group>
                <Progress value={(pkg.valid / pkg.found) * 100} color="green" size="sm" />
                {pkg.errorRows.length > 0 && (
                  <>
                    <Divider />
                    <Text fw={500} fz="15px">Klaidų eilutės</Text>
                    <Table>
                      <Table.Thead><Table.Tr><Table.Th>Objektas</Table.Th><Table.Th>Laukas</Table.Th><Table.Th>Priežastis</Table.Th></Table.Tr></Table.Thead>
                      <Table.Tbody>
                        {pkg.errorRows.map((row, i) => (
                          <Table.Tr key={i}>
                            <Table.Td>{row.object}</Table.Td>
                            <Table.Td><Text c="var(--color-warning)">{row.field}</Text></Table.Td>
                            <Table.Td>{row.reason}</Table.Td>
                          </Table.Tr>
                        ))}
                      </Table.Tbody>
                    </Table>
                  </>
                )}
                {pkg.status === 'Patikrinimas' && (
                  <Group gap="sm">
                    <Button variant="subtle" color="red" loading={decide.isPending && decide.variables?.decision === 'reject'} onClick={() => decide.mutate({ id: pkg.id, decision: 'reject' })}>Atmesti</Button>
                    <Button loading={decide.isPending && decide.variables?.decision === 'approve'} onClick={() => decide.mutate({ id: pkg.id, decision: 'approve' })}>Patvirtinti importą ({pkg.valid} įrašų)</Button>
                  </Group>
                )}
                {pkg.importedAt && (
                  <Text fz="13px" c="var(--color-text-hint)">Importuota: {pkg.importedAt}</Text>
                )}
              </Stack>
            </Card>
          ))
        }
        <Alert color="blue" variant="light">
          <Text fz="13px">Pirmasis perkėlimas migruoja vilkikus, vairuotojus, technines apžiūras, kuro korteles ir jų priskyrimus. Puspriekabės ir kito personalo duomenys — jei yra KLEVAS eksporte. Trūkstami duomenys pildomi naujoje sistemoje. KLEVAS ID išlaikomi kaip kilmės nuorodos.</Text>
        </Alert>
      </Stack>
    </Box>
  );
}
