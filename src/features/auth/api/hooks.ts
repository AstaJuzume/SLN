import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { ROLES, type CurrentUser, type RoleKey } from '../types';

const STORAGE_KEY = 'salune-current-role';

const users: Record<RoleKey, CurrentUser> = {
  vadybininkas: { id: 'emp-010', firstName: 'Demo', lastName: 'Vadybininkė', role: 'vadybininkas', email: 'demo-1@example.invalid' },
  transporto_administratorius: { id: 'sys-001', firstName: 'Demo', lastName: 'Administratorius', role: 'transporto_administratorius', email: 'demo-2@example.invalid' },
  buhalterija: { id: 'sys-002', firstName: 'Demo', lastName: 'Buhalterė', role: 'buhalterija', email: 'demo-3@example.invalid' },
  vadovas: { id: 'sys-003', firstName: 'Demo', lastName: 'Vadovas', role: 'vadovas', email: 'demo-4@example.invalid' },
  sistemos_administratorius: { id: 'sys-004', firstName: 'Demo', lastName: 'Sistemų administratorius', role: 'sistemos_administratorius', email: 'demo-5@example.invalid' },
};

function getInitialRole(): RoleKey {
  const saved = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
  if (saved && saved in users) return saved as RoleKey;
  return 'vadybininkas';
}

let currentRole: RoleKey = getInitialRole();
const roleListeners: Set<() => void> = new Set();

export function useCurrentUserId() {
  const [, setTick] = useState(0);
  const queryClient = useQueryClient();

  useEffect(() => {
    const listener = () => setTick((t) => t + 1);
    roleListeners.add(listener);
    return () => { roleListeners.delete(listener); };
  }, []);

  const switchRole = (role: RoleKey) => {
    currentRole = role;
    if (typeof window !== 'undefined') localStorage.setItem(STORAGE_KEY, role);
    roleListeners.forEach((l) => l());
    queryClient.invalidateQueries();
  };

  return { currentRole, switchRole };
}

export function useCurrentUser(): { data: CurrentUser | undefined; isLoading: boolean } {
  const { currentRole } = useCurrentUserId();

  return useQuery({
    queryKey: ['current-user', currentRole],
    queryFn: async () => {
      await new Promise((r) => setTimeout(r, 100));
      return users[currentRole];
    },
    initialData: users[currentRole],
  });
}

export function useCurrentUserValue(): CurrentUser {
  const { data } = useCurrentUser();
  return data!;
}

export { ROLES };
