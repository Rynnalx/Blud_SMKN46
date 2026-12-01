import * as XLSX from 'xlsx';
import { Order, Department } from '../shared/types';
import { formatRupiah } from '../shared/pricing';

export function generateDepartmentExcelReport(
  department: Department,
  orders: Order[],
  students: {
    id: number;
    name: string;
    email: string;
    nis?: string;
    className?: string;
    validOmzet: number;
    percentage: number;
    isAchieved: boolean;
  }[]
): Buffer {
  const wb = XLSX.utils.book_new();

  // 1. Sheet Ringkasan Transaksi
  const transactionRows = orders.map((o, idx) => ({
    'No': idx + 1,
    'No Pesanan': o.orderNumber,
    'Token Pelacakan': o.trackingToken,
    'Tanggal Pesan': o.createdAt.slice(0, 19).replace('T', ' '),
    'Nama Pembeli': o.buyerName,
    'No WhatsApp': o.buyerPhone,
    'Siswa Penanggung Jawab': o.studentName,
    'Nilai Produk (Rp)': o.totalProductValue,
    'Alokasi BLUD (Rp)': o.totalBludAllocation,
    'Hak Siswa (Rp)': o.studentEarnings,
    'Metode Bayar': o.paymentMethod === 'qris' ? 'QRIS' : 'Transfer BCA',
    'Status Bayar': o.paymentStatus,
    'Status Pesanan': o.orderStatus,
    'Keterangan Refund': o.refundReason || '-',
  }));

  const wsTransactions = XLSX.utils.json_to_sheet(transactionRows);
  XLSX.utils.book_append_sheet(wb, wsTransactions, 'Ringkasan Transaksi');

  // 2. Sheet Detail Item
  const itemRows: any[] = [];
  orders.forEach((o) => {
    o.items.forEach((it, idx) => {
      const optionsText = it.selectedOptions
        .map((opt) => `${opt.optionName}: ${opt.valueLabel}`)
        .join(', ');
      itemRows.push({
        'No Pesanan': o.orderNumber,
        'Item #': idx + 1,
        'Nama Produk': it.productName,
        'Opsi Custom': optionsText || '-',
        'Harga Satuan (Rp)': it.unitPriceSnapshot,
        'Alokasi BLUD / Unit (Rp)': it.bludAllocationSnapshot,
        'Qty': it.quantity,
        'Subtotal (Rp)': it.subtotal,
        'Total Alokasi BLUD (Rp)': it.bludSubtotal,
        'Catatan Custom': it.notes || '-',
      });
    });
  });

  const wsItems = XLSX.utils.json_to_sheet(itemRows);
  XLSX.utils.book_append_sheet(wb, wsItems, 'Detail Item Pesanan');

  // 3. Sheet Rekap Siswa & Target Omzet Rp150.000
  const studentRows = students.map((s, idx) => ({
    'No': idx + 1,
    'Nama Siswa': s.name,
    'NIS': s.nis || '-',
    'Email Belajar.id': s.email,
    'Kelas': s.className || '-',
    'Target Omzet (Rp)': 150000,
    'Omzet Valid (Rp)': s.validOmzet,
    'Capaian (%)': `${s.percentage}%`,
    'Status Target': s.isAchieved ? 'Tercapai' : 'Belum Tercapai',
  }));

  const wsStudents = XLSX.utils.json_to_sheet(studentRows);
  XLSX.utils.book_append_sheet(wb, wsStudents, 'Rekap Siswa & Target');

  // Generate buffer
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
}
