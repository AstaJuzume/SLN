import type { Employee, Order } from '@/lib/types';

export async function downloadOrdersWorkbook(orders: Order[], employees: Employee[]) {
  const { Workbook } = await import('exceljs');
  const workbook = new Workbook();
  const sheet = workbook.addWorksheet('Užsakymai', { views: [{ state: 'frozen', ySplit: 1 }] });
  sheet.addRow(['Užsakymas', 'Klientas', 'Vairuotojas', 'Pakrovimo datos', 'Pakrovimo šalys', 'Iškrovimo datos', 'Iškrovimo šalys', 'Būsena', 'Kaina', 'Valiuta', 'PVM']);
  const drivers = new Map(employees.map(e => [e.id, `${e.firstName} ${e.lastName}`]));
  for (const order of orders) {
    const loads = order.routePoints.filter(point => point.type === 'Pakrovimas');
    const unloads = order.routePoints.filter(point => point.type === 'Iškrovimas');
    sheet.addRow([
      order.internalNumber, order.clientName, drivers.get(order.driverId ?? '') ?? '',
      loads.map(point => point.date).join(', '), loads.map(point => point.country).join(', '),
      unloads.map(point => point.date).join(', '), unloads.map(point => point.country).join(', '),
      order.status, order.price, order.currency, order.priceIncludesVat ? 'Su PVM' : 'Be PVM',
    ]);
  }
  sheet.getRow(1).font = { bold: true };
  for (const column of sheet.columns) column.width = 21;
  const bytes = await workbook.xlsx.writeBuffer();
  const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'Uzsakymu_ataskaita.xlsx';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
