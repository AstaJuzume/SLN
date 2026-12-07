import { notifications } from '@mantine/notifications';

/** Renders an element (the document preview) into a real A4 PDF file and downloads it. */
export async function downloadElementAsPdf(el: HTMLElement | null, fileName: string): Promise<void> {
  if (!el) {
    notifications.show({ message: 'Dokumento peržiūra dar neparuošta. Bandykite dar kartą.', color: 'orange' });
    return;
  }
  const id = notifications.show({ message: 'Ruošiamas PDF…', loading: true, autoClose: false, withCloseButton: false });
  try {
    const pdf = await renderElementPdf(el);
    pdf.save(fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`);
    notifications.update({ id, message: `Atsisiųsta: ${fileName}`, color: 'green', loading: false, autoClose: 3000, withCloseButton: true });
  } catch {
    notifications.update({ id, message: 'PDF sukurti nepavyko. Bandykite dar kartą.', color: 'red', loading: false, autoClose: 4000, withCloseButton: true });
  }
}

export async function renderElementPdf(el: HTMLElement) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
  const canvas = await html2canvas(el, { scale: 2, backgroundColor: '#ffffff', useCORS: true });
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const margin = 10;
  const imgW = pageW - margin * 2;
  const imgH = (canvas.height * imgW) / canvas.width;
  const img = canvas.toDataURL('image/png');
  let y = 0;
  pdf.addImage(img, 'PNG', margin, margin, imgW, imgH);
  while (imgH - y > pageH - margin * 2) {
    y += pageH - margin * 2;
    pdf.addPage();
    pdf.addImage(img, 'PNG', margin, margin - y, imgW, imgH);
  }
  return pdf;
}

/** Prints only the given element (the document preview), using the app styles. */
export function printElement(el: HTMLElement | null, title: string): void {
  if (!el) {
    notifications.show({ message: 'Dokumento peržiūra dar neparuošta. Bandykite dar kartą.', color: 'orange' });
    return;
  }
  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  document.body.appendChild(iframe);
  const doc = iframe.contentDocument;
  if (!doc) return;
  const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]')).map((n) => n.outerHTML).join('');
  doc.open();
  doc.write(`<!doctype html><html lang="lt"><head><meta charset="utf-8"><title>${title}</title>${styles}<style>@page{size:A4;margin:12mm}body{margin:0;background:#fff}</style></head><body>${el.outerHTML}</body></html>`);
  doc.close();
  const run = () => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    window.setTimeout(() => iframe.remove(), 1000);
  };
  window.setTimeout(run, 400);
}

/** Downloads rows as a CSV file (semicolon separated, UTF-8 with BOM for Excel). */
export function downloadCsv(fileName: string, header: string[], rows: Array<Array<string | number | null | undefined>>): void {
  const esc = (v: string | number | null | undefined) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [header, ...rows].map((r) => r.map(esc).join(';')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName.endsWith('.csv') ? fileName : `${fileName}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  notifications.show({ message: `Atsisiųsta: ${a.download}`, color: 'green' });
}
