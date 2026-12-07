import assets from '../../../scripts/demo-assets.json';
import type { OrderDocument } from '@/lib/types';

export const demoInvoiceAttachmentUrl = 'data:application/pdf;base64,' + assets['Demonstracinis_CMR.pdf'];

export function orderDocumentUrl(document: OrderDocument) {
  return document.assetUrl ?? (document.type === 'Nuotrauka'
    ? 'data:image/png;base64,' + assets['Demonstracine_krovinio_nuotrauka.png']
    : demoInvoiceAttachmentUrl);
}

export function parseCoordinates(value: string): [number, number] | null {
  const parts = value.trim().split(/[;,\\s]+/);
  if (parts.length !== 2 || parts.some(part => !part)) return null;
  const [lat, lng] = parts.map(Number);
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? [lat, lng] : null;
}
