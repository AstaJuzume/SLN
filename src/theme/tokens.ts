/**
 * Single source of truth for all design tokens.
 * Import these values instead of hardcoding colours, font sizes, spacing, etc.
 */

export const colors = {
  // Brand primary — used ONLY for primary buttons, links, active nav, focus rings, selected states
  brand: '#195D9C',
  brandHover: '#144C80',
  brandPressed: '#103E68',
  brandTint50: '#EEF4FA',
  brandTint100: '#D6E4F2',

  // Text — exactly four levels
  textStrong: '#383838',
  textBody: '#4A4F57',
  textSecondary: '#6B7280',
  textMuted: '#8A94A6',

  // Surfaces
  appBg: '#F4F6F9',
  card: '#FFFFFF',
  subtleFill: '#F8FAFC',
  border: '#E3E8EF',

  // Semantic — statuses only
  success: '#1E8E5A',
  successTint: '#E6F4EC',
  warning: '#B7791F',
  warningTint: '#FBF1DD',
  error: '#C53030',
  errorTint: '#FBEAEA',
  neutral: '#6B7280',
  neutralTint: '#F1F2F4',
  info: '#2B6CB0',
  infoTint: '#EBF4FF',

  // Row hover
  rowHover: '#F1F5F9',

  // Secondary button
  btnSecondaryBorder: '#D0D7E2',
  btnSecondaryText: '#383838',
  btnSecondaryIcon: '#6B7280',
  btnTertiaryText: '#4A4F57',
} as const;

export const typography = {
  // Font family
  fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif',

  // One scale — nothing below 13px
  pageTitle: { fontSize: '26px', fontWeight: 700, lineHeight: 1.25 },
  cardTitle: { fontSize: '18px', fontWeight: 600, lineHeight: 1.25 },
  sectionTitle: { fontSize: '16px', fontWeight: 600, lineHeight: 1.25 },

  body: { fontSize: '15px', fontWeight: 400, lineHeight: 1.5 },
  bodyStrong: { fontSize: '15px', fontWeight: 500, lineHeight: 1.5 },

  label: { fontSize: '13px', fontWeight: 500, lineHeight: 1.5 },
  meta: { fontSize: '13px', fontWeight: 400, lineHeight: 1.5 },

  button: { fontSize: '15px', fontWeight: 600, lineHeight: 1.25 },
  tab: { fontSize: '15px', fontWeight: 500, lineHeight: 1.25 },
  tabActive: { fontSize: '15px', fontWeight: 600, lineHeight: 1.25 },
  badge: { fontSize: '13px', fontWeight: 600, lineHeight: 1.25 },
  kpiNumber: { fontSize: '32px', fontWeight: 700, lineHeight: 1.2 },
} as const;

export const spacing = {
  // 4/8px scale
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,

  pagePadding: 24,
  sectionGap: 24,
  cardPadding: 20,
  cardGridGap: 20,
  cardTitleToContent: 16,
  modalPadding: 24,
  modalFooterTop: 16,
} as const;

export const radius = {
  card: 12,
  input: 8,
  button: 8,
  badge: 999,
} as const;

export const shadows = {
  card: '0 1px 2px rgba(16, 24, 40, 0.06)',
  dropdown: '0 4px 12px rgba(16, 24, 40, 0.08)',
  drawer: '0 8px 24px rgba(16, 24, 40, 0.12)',
  modal: '0 8px 24px rgba(16, 24, 40, 0.12)',
} as const;

export const zIndex = {
  sticky: 100,
  dropdown: 1000,
  drawer: 1100,
  modal: 1200,
  toast: 1300,
  tooltip: 1400,
} as const;

/**
 * Mantine accent colour scale (10 steps) derived from brand #195D9C.
 */
export const accentColorScale: readonly string[] = [
  '#EEF4FA', // 0 — brandTint50
  '#D6E4F2', // 1 — brandTint100
  '#B3D0E8', // 2
  '#8FBCDE', // 3
  '#6BA8D4', // 4
  '#4793C9', // 5
  '#2F7BB5', // 6
  '#195D9C', // 7 — brand (Mantine uses index 6 for default, but 7 is also common)
  '#144C80', // 8 — brandHover
  '#103E68', // 9 — brandPressed
] as const;

/**
 * Status badge colour mapping — semantic tints.
 * Returns { bg, color } for inline-style badges.
 */
export const statusBadgeColors: Record<string, { bg: string; color: string }> = {
  // Execution statuses
  'Juodraštis': { bg: colors.neutralTint, color: colors.neutral },
  'Naujas': { bg: colors.infoTint, color: colors.info },
  'Suplanuotas': { bg: colors.infoTint, color: colors.info },
  'Vykdomas': { bg: colors.infoTint, color: colors.info },
  'Įvykdytas': { bg: colors.successTint, color: colors.success },
  'Atšauktas': { bg: colors.errorTint, color: colors.error },
  // Invoice doc statuses
  'Išrašyta': { bg: colors.successTint, color: colors.success },
  'Anuliuota': { bg: colors.errorTint, color: colors.error },
  // Invoice send statuses
  'Neišsiųsta': { bg: colors.neutralTint, color: colors.neutral },
  'Išsiųsta': { bg: colors.successTint, color: colors.success },
  'Siuntimo klaida': { bg: colors.errorTint, color: colors.error },
  // Invoice transfer statuses
  'Neperduota': { bg: colors.neutralTint, color: colors.neutral },
  'Eksportuota': { bg: colors.infoTint, color: colors.info },
  'Perduota apskaitai': { bg: colors.successTint, color: colors.success },
  'Perdavimo klaida': { bg: colors.errorTint, color: colors.error },
  // Business trip & write-off statuses
  'Patvirtinta': { bg: colors.successTint, color: colors.success },
  // Fuel comparison results
  'Sutampa': { bg: colors.successTint, color: colors.success },
  'Kiekio neatitikimas': { bg: colors.errorTint, color: colors.error },
  'Nesusieta operacija': { bg: colors.neutralTint, color: colors.neutral },
  'Galimas dublikatas': { bg: colors.warningTint, color: colors.warning },
  'Trūksta duomenų': { bg: colors.neutralTint, color: colors.neutral },
  // Fuel review progress
  'Neperžiūrėta': { bg: colors.neutralTint, color: colors.neutral },
  'Tikrinama': { bg: colors.warningTint, color: colors.warning },
  'Peržiūrėta': { bg: colors.successTint, color: colors.success },
  // Data freshness
  'Aktualūs duomenys': { bg: colors.successTint, color: colors.success },
  'Vėluojantys duomenys': { bg: colors.warningTint, color: colors.warning },
  'Duomenų nėra': { bg: colors.neutralTint, color: colors.neutral },
  'Nesusietas objektas': { bg: colors.neutralTint, color: colors.neutral },
  // Fuel card statuses
  'Aktyvi': { bg: colors.successTint, color: colors.success },
  'Užblokuota': { bg: colors.errorTint, color: colors.error },
  'Nebegalioja': { bg: colors.neutralTint, color: colors.neutral },
  // Integration statuses
  'Veikia': { bg: colors.successTint, color: colors.success },
  'Klaida': { bg: colors.errorTint, color: colors.error },
  'Nekonfigūruota': { bg: colors.neutralTint, color: colors.neutral },
  'Galimybės tikslinamos': { bg: colors.warningTint, color: colors.warning },
  // Reminder non-deadline event types
  'Reikia susieti': { bg: colors.warningTint, color: colors.warning },
  // Active/Inactive
  'Aktyvus': { bg: colors.successTint, color: colors.success },
  'Neaktyvus': { bg: colors.neutralTint, color: colors.neutral },
  // Migration statuses
  'Patikrinimas': { bg: colors.warningTint, color: colors.warning },
  'Importuota': { bg: colors.successTint, color: colors.success },
  'Atmesta': { bg: colors.errorTint, color: colors.error },
  // Driver channel statuses
  'Prijungtas': { bg: colors.successTint, color: colors.success },
  'Neprijungtas': { bg: colors.neutralTint, color: colors.neutral },
  // Pallet exchange types
  'Su padėklų keitimu': { bg: colors.infoTint, color: colors.info },
  'Neutralus': { bg: colors.neutralTint, color: colors.neutral },
  'Su kabliais': { bg: colors.warningTint, color: colors.warning },
  'Kabliai': { bg: colors.warningTint, color: colors.warning },
  // Ferry types
  'Komplektas': { bg: colors.infoTint, color: colors.info },
  'Tik puspriekabė': { bg: colors.neutralTint, color: colors.neutral },
  // Fuel supplier invoice statuses
  'Sutikrinta': { bg: colors.successTint, color: colors.success },
  'Neatitikimas': { bg: colors.errorTint, color: colors.error },
  // Fuel balance data sources
  'FMS': { bg: colors.infoTint, color: colors.info },
  'e. transportas + norma': { bg: colors.neutralTint, color: colors.neutral },
  // Fuel norm violation
  'Viršytos normos': { bg: colors.errorTint, color: colors.error },
};

export const defaultStatusBadge = { bg: colors.neutralTint, color: colors.neutral };
