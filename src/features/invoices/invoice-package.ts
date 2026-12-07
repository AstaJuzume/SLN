import type { Invoice, Order } from '@/lib/types';
import { renderElementPdf } from '@/utils/documents';
import { demoInvoiceAttachmentUrl, orderDocumentUrl } from '@/features/orders/order-details';

type Attachment = Invoice['attachments'][number];

export function attachmentUrl(attachment: Attachment, orders: Order[]) {
  const documents = orders.find(item => item.id === attachment.orderId)?.orderDocuments ?? [];
  const document = documents.find(item => attachment.documentId ? item.id === attachment.documentId : item.name === attachment.name);
  return document ? orderDocumentUrl(document) : demoInvoiceAttachmentUrl;
}

function download(bytes: BlobPart, type: string, name: string) {
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadInvoicePackage(element: HTMLElement, invoice: Invoice, orders: Order[], mode: 'merged' | 'separate') {
  const pdf = await renderElementPdf(element);
  const name = `Saskaita_${invoice.number.replace(/[^\w-]/g, '_')}`;
  const files = await Promise.all(invoice.attachments.map(async attachment => {
    const response = await fetch(attachmentUrl(attachment, orders));
    if (!response.ok) throw new Error('Priedas nerastas');
    return { name: attachment.name, type: response.headers.get('content-type') ?? '', data: new Uint8Array(await response.arrayBuffer()) };
  }));
  if (mode === 'separate') {
    const { default: JSZip } = await import('jszip');
    const zip = new JSZip();
    zip.file(`${name}.pdf`, pdf.output('arraybuffer'));
    files.forEach((file, index) => zip.file(`${index + 1}_${file.name.replace(/[\\/]/g, '-')}`, file.data));
    download(await zip.generateAsync({ type: 'blob' }), 'application/zip', `${name}_priedai.zip`);
    return;
  }
  const { PDFDocument } = await import('pdf-lib');
  const combined = await PDFDocument.load(pdf.output('arraybuffer'));
  for (const file of files) {
    if (file.type.includes('pdf') || file.data[0] === 37) {
      const attachment = await PDFDocument.load(file.data);
      for (const page of await combined.copyPages(attachment, attachment.getPageIndices())) combined.addPage(page);
    } else {
      const png = file.type.includes('png') ? file.data : await imageAsPng(file.data, file.type);
      const image = await combined.embedPng(png);
      const page = combined.addPage([595, 842]);
      const size = image.scale(Math.min(555 / image.width, 802 / image.height, 1));
      page.drawImage(image, { ...size, x: (595 - size.width) / 2, y: (842 - size.height) / 2 });
    }
  }
  download(new Uint8Array(await combined.save()), 'application/pdf', `${name}_su_priedais.pdf`);
}

async function imageAsPng(data: Uint8Array, type: string) {
  const blob = new Blob([new Uint8Array(data)], { type });
  const image = await createImageBitmap(blob);
  try {
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 2000 / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Vaizdas neprieinamas');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/png');
  } finally {
    image.close();
  }
}
