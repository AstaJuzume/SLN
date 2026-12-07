import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { notifications } from '@mantine/notifications';
import { dataStore } from '@/lib/data-store';

export function useGetIntegrations() {
  return useQuery({
    queryKey: ['integrations'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.integrations;
    },
  });
}

export function useGetMigrationPackages() {
  return useQuery({
    queryKey: ['migration-packages'],
    queryFn: async () => {
      await dataStore.delay();
      return dataStore.migrationPackages;
    },
  });
}

const nowStamp = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `2026-10-06T${p(d.getHours())}:${p(d.getMinutes())}:00`;
};

/** Simulated connection test / data refresh for one integration source. */
export function useRefreshIntegration() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, mode }: { id: string; mode: 'test' | 'refresh' }) => {
      await dataStore.delay(900);
      const int = dataStore.integrations.find((i) => i.id === id);
      if (!int) throw new Error('Integracija nerasta');
      if (mode === 'test' && int.status === 'Klaida') {
        return { ok: false, name: int.name };
      }
      int.lastFetch = nowStamp();
      int.processedRecords += mode === 'refresh' ? 12 : 0;
      dataStore.notify();
      return { ok: true, name: int.name };
    },
    onSuccess: (r, v) => {
      qc.invalidateQueries({ queryKey: ['integrations'] });
      if (!r.ok) notifications.show({ message: `${r.name}: ryšys vis dar neveikia. Patikrinkite prisijungimo duomenis.`, color: 'red' });
      else notifications.show({ message: v.mode === 'test' ? `${r.name}: ryšys veikia` : `${r.name}: duomenys atnaujinti`, color: 'green' });
    },
  });
}

/** Approve or reject a KLEVAS migration package. */
export function useDecideMigration() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, decision }: { id: string; decision: 'approve' | 'reject' }) => {
      await dataStore.delay(600);
      const pkg = dataStore.migrationPackages.find((p) => p.id === id);
      if (!pkg) throw new Error('Paketas nerastas');
      pkg.status = decision === 'approve' ? 'Patvirtinta' : 'Atmesta';
      pkg.importedAt = decision === 'approve' ? nowStamp().replace('T', ' ').slice(0, 16) : null;
      dataStore.notify();
      return pkg;
    },
    onSuccess: (pkg) => {
      qc.invalidateQueries({ queryKey: ['migration-packages'] });
      notifications.show({
        message: pkg.status === 'Patvirtinta' ? `Importuota įrašų: ${pkg.valid}. Atmesta: ${pkg.errors + pkg.duplicates}.` : 'Migracijos paketas atmestas',
        color: pkg.status === 'Patvirtinta' ? 'green' : 'gray',
      });
    },
  });
}
