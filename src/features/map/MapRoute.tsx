import { Suspense, lazy, type ReactNode } from 'react';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { Text, Box } from '@mantine/core';
import { MapTrifold } from '@phosphor-icons/react';

const MapPage = lazy(() => import('@/features/map/MapPage'));

function MapFallback() {
  return (
    <Box>
      <div style={{ height: 'calc(100vh - 160px)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--color-border)', backgroundColor: 'var(--color-surface)' }}>
        <Text c="var(--color-text-hint)">Kraunama…</Text>
      </div>
    </Box>
  );
}

function MapError() {
  return (
    <Box>
      <Text fw={500} fz="16px" mb="md" c="var(--color-text-secondary)">Žemėlapio nepavyko įkelti</Text>
      <div style={{ height: 'calc(100vh - 220px)', borderRadius: 12, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--color-border)', backgroundColor: 'var(--color-surface)', gap: 12 }}>
        <MapTrifold size={48} color="var(--color-text-hint)" />
        <Text c="var(--color-text-hint)">Žemėlapio komponentas nepasiekiamas. Patikrinkite interneto ryšį.</Text>
      </div>
    </Box>
  );
}

export function MapRoute() {
  return (
    <ErrorBoundary fallback={<MapError />}>
      <Suspense fallback={<MapFallback />}>
        <MapPage />
      </Suspense>
    </ErrorBoundary>
  );
}
