import { Box } from '@mantine/core';
import type { ReactNode } from 'react';

export function PageContainer({ children }: { children: ReactNode }) {
  return <Box style={{ width: '100%' }}>{children}</Box>;
}
