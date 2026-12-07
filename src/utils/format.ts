import dayjs from 'dayjs';

export function formatDate(iso: string | null): string {
  if (!iso) return '—';
  return dayjs(iso).format('YYYY-MM-DD');
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  return dayjs(iso).format('YYYY-MM-DD HH:mm');
}

export function formatTime(iso: string | null): string {
  if (!iso) return '—';
  return dayjs(iso).format('HH:mm');
}

export function formatCurrency(amount: number, currency: string): string {
  return new Intl.NumberFormat('lt-LT', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
  }).format(amount);
}

export function formatNumber(value: number, unit?: string): string {
  const formatted = new Intl.NumberFormat('lt-LT', { maximumFractionDigits: 2 }).format(value);
  return unit ? `${formatted} ${unit}` : formatted;
}

export function formatLitres(value: number): string {
  return `${new Intl.NumberFormat('lt-LT', { maximumFractionDigits: 1 }).format(value)} l`;
}

export function truncate(text: string, max: number): string {
  return text.length > max ? text.slice(0, max) + '...' : text;
}

export function isExpired(dateStr: string): boolean {
  return dayjs(dateStr).isBefore(dayjs().startOf('day'), 'day');
}

export function isExpiringSoon(dateStr: string, days: number = 14): boolean {
  const deadline = dayjs(dateStr);
  const now = dayjs().startOf('day');
  return deadline.isValid() && !deadline.isBefore(now, 'day') && !deadline.isAfter(now.add(days, 'day'), 'day');
}
