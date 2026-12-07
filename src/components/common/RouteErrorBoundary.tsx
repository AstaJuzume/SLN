import { Box, Text, Button, Stack } from '@mantine/core';
import { ArrowsClockwise } from '@phosphor-icons/react';

export function RouteErrorBoundary() {
  return (
    <Box style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh', padding: 24 }}>
      <Stack gap={16} align="center">
        <Text fz="16px" fw={500} c="var(--color-text-strong)">Įvyko klaida užkraunant šį puslapį</Text>
        <Text fz="14px" c="var(--color-text-muted)">Atnaujinkite puslapį, kad bandytumėte iš naujo.</Text>
        <Button leftSection={<ArrowsClockwise size={16} />} variant="filled" size="sm" onClick={() => window.location.reload()} styles={{ root: { height: 36 } }}>
          Atnaujinti
        </Button>
      </Stack>
    </Box>
  );
}
