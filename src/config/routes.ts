export const ROUTES = {
  OVERVIEW: '/apzvalga',
  CLIENTS: '/klientai',
  CLIENT_DETAIL: '/klientai/:id',
  CLIENT_CREATE: '/klientai/naujas',
  ORDERS: '/uzsakymai',
  ORDER_DETAIL: '/uzsakymai/:id',
  ORDER_CREATE: '/uzsakymai/naujas',
  DI_SCAN: '/di-nuskaitymas',
  DI_REVIEW: '/di-nuskaitymas/perziura/:id',
  INVOICES: '/saskaitos',
  INVOICE_DETAIL: '/saskaitos/:id',
  INVOICE_CREATE: '/saskaitos/nauja',
  TRUCKS: '/vilkikai',
  TRUCK_CREATE: '/vilkikai/naujas',
  TRUCK_DETAIL: '/vilkikai/:id',
  TRAILERS: '/puspriekabes',
  TRAILER_CREATE: '/puspriekabes/naujas',
  TRAILER_DETAIL: '/puspriekabes/:id',
  FUEL_CARDS: '/kuro-kortes',
  FUEL_CARD_DETAIL: '/kuro-kortes/:id',
  PERSONNEL: '/personalas',
  EMPLOYEE_CREATE: '/personalas/naujas',
  EMPLOYEE_DETAIL: '/personalas/:id',
  MAP: '/zemelapis',
  FUEL: '/kuras',
  FUEL_COMPARISON: '/kuras/:id',
  BUSINESS_TRIPS: '/komandiruotes',
  BUSINESS_TRIP_DETAIL: '/komandiruotes/:id',
  BUSINESS_TRIP_CREATE: '/komandiruotes/nauja',
  FUEL_WRITEOFF: '/kuro-nurasymas',
  FUEL_WRITEOFF_DETAIL: '/kuro-nurasymas/:id',
  FUEL_WRITEOFF_CREATE: '/kuro-nurasymas/naujas',
  REMINDERS: '/priminimai',
  SETTINGS: '/nustatymai',
  SETTINGS_INTEGRATIONS: '/nustatymai/integracijos',
  SETTINGS_MIGRATION: '/nustatymai/migracija',
  PALLETS: '/padeklai',
} as const;

type RouteKey = keyof typeof ROUTES;

function buildHref(route: typeof ROUTES[keyof typeof ROUTES]): string {
  return route;
}

export function getRoute<K extends RouteKey>(key: K): string {
  return ROUTES[key];
}

export function getHref(path: string, ...params: string[]): string {
  let result = path;
  params.forEach((param) => {
    result = result.replace(/:[a-z-]+/, param);
  });
  return result;
}
