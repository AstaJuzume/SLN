import type { OrderDocument } from '@/lib/types';

export function orderDocumentUrl(document: OrderDocument) {
  return document.assetUrl ?? (document.type === 'Nuotrauka' ? '/demo/Demonstracine_krovinio_nuotrauka.png' : '/demo/Demonstracinis_CMR.pdf');
}

export function parseCoordinates(value: string): [number, number] | null {
  const parts = value.trim().split(/[;,\\s]+/);
  if (parts.length !== 2 || parts.some(part => !part)) return null;
  const [lat, lng] = parts.map(Number);
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? [lat, lng] : null;
}
