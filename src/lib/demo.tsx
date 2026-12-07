import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';

export type DemoState = string;
interface DemoCtx { state: DemoState; setState: (s: DemoState) => void }
const Ctx = createContext<DemoCtx>({ state: 'Užpildyta', setState: () => undefined });

/** Global demo state (Užpildyta / Tuščia / Kraunama / Klaida + screen-specific). Resets on navigation. */
export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DemoState>('Užpildyta');
  const { pathname } = useLocation();
  useEffect(() => { setState('Užpildyta'); }, [pathname]);
  return <Ctx.Provider value={{ state, setState }}>{children}</Ctx.Provider>;
}
export const useDemoState = () => useContext(Ctx);

export const DEMO_STATES: Array<{ prefix: string; states: string[] }> = [
  { prefix: '/di-nuskaitymas', states: ['Užpildyta', 'Kraunama', 'Sėkmė', 'Klaida', 'Nepalaikomas failas'] },
  { prefix: '/zemelapis', states: ['Užpildyta', 'Tuščia', 'Kraunama', 'Klaida', 'Vėluojantys duomenys'] },
  { prefix: '/kuro-nurasymas', states: ['Užpildyta', 'Tuščia', 'Kraunama', 'Klaida', 'Trūksta likučio'] },
];
export function statesFor(pathname: string): string[] {
  return DEMO_STATES.find((d) => pathname.startsWith(d.prefix))?.states ?? ['Užpildyta', 'Tuščia', 'Kraunama', 'Klaida'];
}
