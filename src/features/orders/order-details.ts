import assets from '../../../scripts/demo-assets.json';
import type { OrderDocument, RoutePoint } from '@/lib/types';

export const demoInvoiceAttachmentUrl = 'data:application/pdf;base64,' + assets['Demonstracinis_CMR.pdf'];

export function orderDocumentUrl(document: OrderDocument) {
  return document.assetUrl ?? (document.type === 'Nuotrauka'
    ? 'data:image/png;base64,' + assets['Demonstracine_krovinio_nuotrauka.png']
    : demoInvoiceAttachmentUrl);
}

export function parseCoordinates(value: string): [number, number] | null {
  const parts = value.trim().split(/[;,\s]+/);
  if (parts.length !== 2 || parts.some(part => !part)) return null;
  const [lat, lng] = parts.map(Number);
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? [lat, lng] : null;
}


export function routeValidationErrors(points: RoutePoint[], requireComplete = true) {
  const errors: Record<string, string> = {};
  if (requireComplete && !['Pakrovimas', 'Iškrovimas'].every(type => points.some(point => point.type === type))) {
    errors.route = 'Reikia bent vieno pakrovimo ir vieno iškrovimo taško';
  }
  points.forEach((point, index) => {
    if (requireComplete) {
      for (const field of ['country', 'city', 'address', 'date'] as const) {
        if (!point[field]?.trim()) errors['rp-' + index + '-' + field] = 'Privalomas laukas';
      }
    }
    if (point.coordinates?.trim() && !parseCoordinates(point.coordinates)) {
      errors['rp-' + index + '-coordinates'] = 'Įveskite platumą ir ilgumą, pvz. 54.6872, 25.2797';
    }
  });
  return errors;
}
