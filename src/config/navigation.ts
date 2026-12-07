import type { ComponentType } from 'react';
import type { IconProps } from '@phosphor-icons/react';

export interface NavItem {
  label: string;
  icon: ComponentType<IconProps>;
  path: string;
  code?: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

import {
  SquaresFour,
  Users,
  Package,
  Scan,
  Receipt,
  Truck,
  TruckTrailer,
  CreditCard,
  User,
  MapPin,
  GasPump,
  AirplaneTilt,
  Clock,
  Gear,
} from '@phosphor-icons/react';

export const navGroups: NavGroup[] = [
  {
    label: 'Pagrindinis',
    items: [
      { label: 'Apžvalga', icon: SquaresFour, path: '/apzvalga', code: 'E01' },
    ],
  },
  {
    label: 'Klientai ir užsakymai',
    items: [
      { label: 'Klientai', icon: Users, path: '/klientai', code: 'E02-E03' },
      { label: 'Užsakymai', icon: Package, path: '/uzsakymai', code: 'E04-E06' },
      { label: 'DI nuskaitymas', icon: Scan, path: '/di-nuskaitymas', code: 'E07-E08' },
      { label: 'Sąskaitos', icon: Receipt, path: '/saskaitos', code: 'E09-E11' },
    ],
  },
  {
    label: 'Transportas',
    items: [
      { label: 'Vilkikai', icon: Truck, path: '/vilkikai', code: 'E12-E13' },
      { label: 'Puspriekabės', icon: TruckTrailer, path: '/puspriekabes', code: 'E14-E15' },
      { label: 'Kuro kortelės', icon: CreditCard, path: '/kuro-kortes', code: 'E16' },
      { label: 'Žemėlapis', icon: MapPin, path: '/zemelapis', code: 'E19' },
      { label: 'Padėklai', icon: Package, path: '/padeklai', code: 'E32' },
    ],
  },
  {
    label: 'Personalas',
    items: [
      { label: 'Personalas', icon: User, path: '/personalas', code: 'E17-E18' },
    ],
  },
  {
    label: 'Kuras',
    items: [
      { label: 'Kuras', icon: GasPump, path: '/kuras', code: 'E20-E21' },
    ],
  },
  {
    label: 'Dokumentai',
    items: [
      { label: 'Komandiruotės', icon: AirplaneTilt, path: '/komandiruotes', code: 'E22-E24' },
      { label: 'Kuro nurašymas', icon: GasPump, path: '/kuro-nurasymas', code: 'E25-E27' },
    ],
  },
  {
    label: 'Sistema',
    items: [
      { label: 'Priminimai', icon: Clock, path: '/priminimai', code: 'E28' },
      { label: 'Nustatymai', icon: Gear, path: '/nustatymai', code: 'E29-E31' },
    ],
  },
];
