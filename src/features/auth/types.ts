export type RoleKey =
  | 'vadybininkas'
  | 'transporto_administratorius'
  | 'buhalterija'
  | 'vadovas'
  | 'sistemos_administratorius';

export interface RoleInfo {
  label: string;
  description: string;
}

export const ROLES: Record<RoleKey, RoleInfo> = {
  vadybininkas: {
    label: 'Vadybininkas',
    description: 'Klientai, užsakymai, dokumentų įkėlimas, transporto ir vairuotojo priskyrimas, sąskaitų parengimas ir siuntimas.',
  },
  transporto_administratorius: {
    label: 'Transporto administratorius',
    description: 'Vilkikai, puspriekabės, personalas, techninės apžiūros ir kitų dokumentų terminai, kuro kortelės, komandiruotės, kuro neatitikimų patikrinimas.',
  },
  buhalterija: {
    label: 'Buhalterija',
    description: 'Sąskaitų tikrinimas ir perdavimas apskaitai, kuro operacijos, nurašymo dokumentai, apskaitai reikalingi eksportai.',
  },
  vadovas: {
    label: 'Vadovas',
    description: 'Visų operacinių ir finansinių suvestinių peržiūra. Redagavimo teisės suteikiamos atskirai.',
  },
  sistemos_administratorius: {
    label: 'Sistemos administratorius',
    description: 'Naudotojai, rolės, žinynų sąrašai, dokumentų šablonai, integracijų atvaizdavimai ir duomenų migracija.',
  },
};

export interface CurrentUser {
  id: string;
  firstName: string;
  lastName: string;
  role: RoleKey;
  email: string;
}

export const PERMISSIONS = {
  canManageClients: (role: RoleKey) => role === 'vadybininkas' || role === 'vadovas' || role === 'sistemos_administratorius',
  canManageOrders: (role: RoleKey) => role === 'vadybininkas' || role === 'vadovas',
  canManageTransport: (role: RoleKey) => role === 'transporto_administratorius' || role === 'vadovas' || role === 'sistemos_administratorius',
  canManagePersonnel: (role: RoleKey) => role === 'transporto_administratorius' || role === 'vadovas' || role === 'sistemos_administratorius',
  canManageInvoices: (role: RoleKey) => role === 'vadybininkas' || role === 'buhalterija' || role === 'vadovas',
  canIssueInvoices: (role: RoleKey) => role === 'vadybininkas' || role === 'buhalterija',
  canTransferToAccounting: (role: RoleKey) => role === 'buhalterija',
  canManageFuel: (role: RoleKey) => role === 'buhalterija' || role === 'transporto_administratorius' || role === 'vadovas',
  canManageBusinessTrips: (role: RoleKey) => role === 'transporto_administratorius' || role === 'vadovas',
  canManageFuelWriteoff: (role: RoleKey) => role === 'buhalterija' || role === 'transporto_administratorius',
  canViewAllManagers: (role: RoleKey) => role === 'vadovas',
  canManageSettings: (role: RoleKey) => role === 'sistemos_administratorius',
  canViewFinancialData: (role: RoleKey) => !(role === 'transporto_administratorius' || role === 'vadovas'),
  canApproveDocuments: (role: RoleKey) => role === 'transporto_administratorius' || role === 'vadovas' || role === 'buhalterija',
} as const;
