import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  TrendingUp,
  CreditCard,
  Users,
  CheckCircle,
  XCircle,
  FileSpreadsheet,
  AlertCircle,
  ExternalLink,
  Edit,
  History,
  RotateCcw,
  Plus,
  RefreshCw,
  Eye,
  Filter,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import { formatRupiah } from '../shared/pricing';
import { Order, OrderStatus, Product, CatalogAuditLog } from '../shared/types';

export const KaprogDashboard: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'orders' | 'students' | 'catalog' | 'audit'>('overview');
  const [dashboardData, setDashboardData] = useState<any | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [auditLogs, setAuditLogs] = useState<CatalogAuditLog[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  // Modals state
  const [verifyModalOrder, setVerifyModalOrder] = useState<Order | null>(null);
  const [rejectedReason, setRejectedReason] = useState('');
  const [refundModalOrder, setRefundModalOrder] = useState<Order | null>(null);
  const [refundReason, setRefundReason] = useState('');
  const [isProcessingModal, setIsProcessingModal] = useState(false);

  // Student form state
  const [isAddingStudent, setIsAddingStudent] = useState(false);
  const [studentForm, setStudentForm] = useState({
    name: '',
    email: '',
    nis: '',
    classId: '',
  });

  // Catalog edit state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [newBasePrice, setNewBasePrice] = useState<number>(0);

  // Date filters for Excel export & orders
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  const loadAllData = async () => {
    if (!user) return;
    setIsLoading(true);
    setErrorMsg('');
    try {
      const [dash, ords, studs, prods, logs, cls] = await Promise.all([
        apiRequest('/dashboard/kaprog'),
        apiRequest<Order[]>('/orders/kaprog'),
        apiRequest<any[]>('/students'),
        apiRequest<Product[]>('/products'),
        apiRequest<CatalogAuditLog[]>('/audit-logs'),
        apiRequest<any[]>(`/classes?departmentId=${user.departmentId}`),
      ]);
      setDashboardData(dash);
      setOrders(ords);
      setStudents(studs);
      setProducts(prods);
      setAuditLogs(logs);
      setClasses(cls);
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal memuat data dashboard');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, [user]);

  // Payment Verification Action
  const handleVerifyPayment = async (approved: boolean) => {
    if (!verifyModalOrder) return;
    if (!approved && !rejectedReason.trim()) {
      setErrorMsg('Alasan penolakan pembayaran wajib diisi.');
      return;
    }

    setIsProcessingModal(true);
    setErrorMsg('');
    try {
      await apiRequest(`/orders/${verifyModalOrder.id}/verify-payment`, {
        method: 'POST',
        body: JSON.stringify({
          approved,
          rejectedReason: approved ? undefined : rejectedReason.trim(),
        }),
      });
      setActionSuccess(approved ? 'Pembayaran berhasil disetujui!' : 'Bukti pembayaran berhasil ditolak.');
      setVerifyModalOrder(null);
      setRejectedReason('');
      await loadAllData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal memproses verifikasi');
    } finally {
      setIsProcessingModal(false);
    }
  };

  // Full Refund Action
  const handleProcessRefund = async () => {
    if (!refundModalOrder) return;
    if (!refundReason.trim()) {
      setErrorMsg('Alasan pengembalian dana wajib diisi.');
      return;
    }

    setIsProcessingModal(true);
    setErrorMsg('');
    try {
      await apiRequest(`/orders/${refundModalOrder.id}/refund`, {
        method: 'POST',
        body: JSON.stringify({ reason: refundReason.trim() }),
      });
      setActionSuccess('Pengembalian dana penuh (full refund) berhasil diproses.');
      setRefundModalOrder(null);
      setRefundReason('');
      await loadAllData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal memproses refund');
    } finally {
      setIsProcessingModal(false);
    }
  };

  // Order Status Update
  const handleStatusChange = async (orderId: number, newStatus: OrderStatus) => {
    try {
      await apiRequest(`/orders/${orderId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
      setActionSuccess('Status pesanan berhasil diperbarui.');
      await loadAllData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal memperbarui status');
    }
  };

  // Add Student
  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentForm.name || !studentForm.email || !studentForm.nis || !studentForm.classId) {
      setErrorMsg('Semua data siswa wajib diisi');
      return;
    }

    const selectedCls = classes.find((c) => c.id === parseInt(studentForm.classId, 10));

    try {
      await apiRequest('/students', {
        method: 'POST',
        body: JSON.stringify({
          name: studentForm.name,
          email: studentForm.email,
          nis: studentForm.nis,
          classId: studentForm.classId,
          className: selectedCls ? selectedCls.name : 'Kelas',
        }),
      });
      setActionSuccess('Siswa baru berhasil didaftarkan dengan kata sandi awal berupa NIS!');
      setIsAddingStudent(false);
      setStudentForm({ name: '', email: '', nis: '', classId: '' });
      await loadAllData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal menambah siswa');
    }
  };

  // Toggle student active state
  const handleToggleStudentActive = async (student: any) => {
    try {
      await apiRequest(`/students/${student.id}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: !student.isActive }),
      });
      setActionSuccess(`Status siswa ${student.name} berhasil diubah.`);
      await loadAllData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal memperbarui status siswa');
    }
  };

  // Update Catalog Product Price
  const handleSaveProductPrice = async () => {
    if (!editingProduct) return;
    try {
      await apiRequest(`/products/${editingProduct.id}`, {
        method: 'PUT',
        body: JSON.stringify({ basePrice: newBasePrice }),
      });
      setActionSuccess(`Harga dasar produk ${editingProduct.name} berhasil diperbarui.`);
      setEditingProduct(null);
      await loadAllData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal memperbarui harga produk');
    }
  };

  // Export Excel Download
  const handleExportExcel = () => {
    let url = `/api/reports/export-excel?`;
    if (filterStartDate) url += `&startDate=${filterStartDate}`;
    if (filterEndDate) url += `&endDate=${filterEndDate}`;

    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Laporan_BLUD_${user?.departmentCode}.xlsx`);
    // Pass Bearer token via query or fetch blob
    fetch(url, {
      headers: { Authorization: `Bearer ${localStorage.getItem('blud_token')}` },
    })
      .then((res) => res.blob())
      .then((blob) => {
        const blobUrl = window.URL.createObjectURL(blob);
        link.href = blobUrl;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setActionSuccess('File laporan Microsoft Excel (.xlsx) berhasil diunduh!');
      })
      .catch((err) => {
        setErrorMsg('Gagal mengunduh file Excel: ' + err.message);
      });
  };

  if (!user || user.role !== 'kaprog') {
    return (
      <div className="p-8 text-center text-red-600">
        Akses ditolak. Halaman ini khusus Kepala Program Keahlian.
      </div>
    );
  }

  const stats = dashboardData?.stats;

  const filteredOrders = orders.filter((o) => {
    if (filterStatus !== 'all' && o.orderStatus !== filterStatus) return false;
    if (filterStartDate && o.createdAt < filterStartDate) return false;
    if (filterEndDate && o.createdAt > filterEndDate + 'T23:59:59Z') return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-neutral-50 pb-20">
      {/* Top Banner */}
      <div className="bg-[#191919] text-white py-8 border-b border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-[#244BFF] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" />
              <span>Dashboard Kepala Program Keahlian</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight mt-1">
              Jurusan {user.departmentCode} · {dashboardData?.department?.name}
            </h1>
            <p className="text-xs text-neutral-400 mt-1">
              Pengelola: {user.name} ({user.email})
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportExcel}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Ekspor Laporan Excel</span>
            </button>
            <button
              onClick={loadAllData}
              className="p-2 bg-neutral-800 hover:bg-neutral-700 text-white border border-neutral-700 transition-colors cursor-pointer"
              title="Segarkan Data"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Tabs Bar */}
      <div className="bg-white border-b border-neutral-200 sticky top-18 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-6 overflow-x-auto">
          {[
            { key: 'overview', label: 'Ringkasan & Metrik' },
            {
              key: 'orders',
              label: `Pesanan (${orders.length}) ${
                stats?.pendingVerificationCount > 0
                  ? `[${stats.pendingVerificationCount} Butuh Verifikasi]`
                  : ''
              }`,
            },
            { key: 'students', label: `Manajemen Siswa (${students.length})` },
            { key: 'catalog', label: 'Pengaturan Harga Katalog' },
            { key: 'audit', label: 'Audit Log' },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`py-4 text-xs font-bold uppercase tracking-wider cursor-pointer border-b-2 whitespace-nowrap transition-colors ${
                activeTab === tab.key
                  ? 'border-[#244BFF] text-[#244BFF]'
                  : 'border-transparent text-neutral-500 hover:text-[#191919]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Notifications */}
        {actionSuccess && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center justify-between">
            <span>{actionSuccess}</span>
            <button onClick={() => setActionSuccess('')} className="font-bold ml-2">✕</button>
          </div>
        )}
        {errorMsg && (
          <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between">
            <span>{errorMsg}</span>
            <button onClick={() => setErrorMsg('')} className="font-bold ml-2">✕</button>
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* KPI Cards Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 bg-white border border-neutral-200">
                <div className="text-[11px] font-bold uppercase text-neutral-400">Omzet Valid Jurusan</div>
                <div className="text-2xl font-black text-[#191919] mt-1 tabular-nums">
                  {formatRupiah(stats?.totalValidOmzet || 0)}
                </div>
                <div className="text-[11px] text-emerald-600 mt-1 flex items-center gap-1">
                  <span>Pembayaran terverifikasi</span>
                </div>
              </div>

              <div className="p-5 bg-white border border-neutral-200">
                <div className="text-[11px] font-bold uppercase text-neutral-400">Alokasi Kas BLUD</div>
                <div className="text-2xl font-black text-[#244BFF] mt-1 tabular-nums">
                  {formatRupiah(stats?.totalBludAllocation || 0)}
                </div>
                <div className="text-[11px] text-neutral-500 mt-1">
                  Rp5.000 / unit produk verified
                </div>
              </div>

              <div className="p-5 bg-white border border-neutral-200">
                <div className="text-[11px] font-bold uppercase text-neutral-400">Butuh Verifikasi Bukti</div>
                <div className="text-2xl font-black text-amber-600 mt-1 tabular-nums">
                  {stats?.pendingVerificationCount || 0}
                </div>
                <div className="text-[11px] text-neutral-500 mt-1">
                  Pembayaran masuk menunggu persetujuan
                </div>
              </div>

              <div className="p-5 bg-white border border-neutral-200">
                <div className="text-[11px] font-bold uppercase text-neutral-400">Siswa Capai Target (Rp150rb)</div>
                <div className="text-2xl font-black text-[#191919] mt-1 tabular-nums">
                  {stats?.targetAchieversCount || 0} / {stats?.activeStudentsCount || 0}
                </div>
                <div className="text-[11px] text-neutral-500 mt-1">
                  Target BLUD Rp150.000 / siswa
                </div>
              </div>
            </div>

            {/* Quick action alert if pending verification exists */}
            {stats?.pendingVerificationCount > 0 && (
              <div className="p-4 bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
                  <span>
                    Ada <strong>{stats.pendingVerificationCount} bukti pembayaran</strong> yang menunggu tindakan verifikasi Anda.
                  </span>
                </div>
                <button
                  onClick={() => setActiveTab('orders')}
                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold uppercase tracking-wider text-[11px] cursor-pointer"
                >
                  Lihat Pesanan
                </button>
              </div>
            )}

            {/* Orders Status Grid */}
            <div className="bg-white border border-neutral-200 p-6 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#191919]">
                Distribusi Status Pesanan Jurusan {user.departmentCode}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 text-center">
                {stats?.statusCounts &&
                  Object.entries(stats.statusCounts).map(([st, cnt]) => (
                    <div key={st} className="p-3 bg-neutral-50 border border-neutral-100">
                      <div className="text-lg font-black text-[#191919] tabular-nums">{cnt as number}</div>
                      <div className="text-[10px] text-neutral-500 uppercase font-semibold mt-0.5 truncate">
                        {st.replace(/_/g, ' ')}
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Student Progress Overview Table */}
            <div className="bg-white border border-neutral-200 p-6 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#191919]">
                Progres Target Penjualan Siswa (Target: Rp150.000 / Siswa)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-neutral-50 text-neutral-400 uppercase text-[10px] border-b border-neutral-200">
                    <tr>
                      <th className="py-2.5 px-3">Nama Siswa</th>
                      <th className="py-2.5 px-3">NIS</th>
                      <th className="py-2.5 px-3">Kelas</th>
                      <th className="py-2.5 px-3">Omzet Valid</th>
                      <th className="py-2.5 px-3">Progres Capaian</th>
                      <th className="py-2.5 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {stats?.studentPerformance?.map((s: any) => (
                      <tr key={s.id} className="hover:bg-neutral-50">
                        <td className="py-3 px-3 font-semibold text-[#191919]">{s.name}</td>
                        <td className="py-3 px-3 font-mono text-neutral-500">{s.nis || '-'}</td>
                        <td className="py-3 px-3">{s.className || '-'}</td>
                        <td className="py-3 px-3 font-bold tabular-nums">{formatRupiah(s.validOmzet)}</td>
                        <td className="py-3 px-3 w-48">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 bg-neutral-200 h-2 rounded-full overflow-hidden">
                              <div
                                className="bg-[#244BFF] h-full"
                                style={{ width: `${s.percentage}%` }}
                              />
                            </div>
                            <span className="text-[10px] font-bold tabular-nums">{s.percentage}%</span>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          {s.isAchieved ? (
                            <span className="text-emerald-700 font-bold text-[11px]">Tercapai</span>
                          ) : (
                            <span className="text-neutral-400 text-[11px]">Proses</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ORDERS MANAGEMENT */}
        {activeTab === 'orders' && (
          <div className="bg-white border border-neutral-200 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-200">
              <div>
                <h3 className="text-base font-bold text-[#191919]">
                  Kelola Transaksi & Pesanan ({filteredOrders.length})
                </h3>
                <p className="text-xs text-neutral-500">
                  Verifikasi bukti pembayaran, perbarui tahapan produksi, dan proses refund penuh.
                </p>
              </div>

              {/* Status filter */}
              <div className="flex items-center gap-2">
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="py-1.5 px-3 text-xs border border-neutral-300 focus:border-[#244BFF] focus:outline-none bg-white cursor-pointer"
                >
                  <option value="all">Semua Status</option>
                  <option value="awaiting_payment">Menunggu Pembayaran</option>
                  <option value="awaiting_confirmation">Menunggu Konfirmasi</option>
                  <option value="processing">Dalam Proses Produksi</option>
                  <option value="ready_for_pickup">Siap Diambil</option>
                  <option value="completed">Selesai</option>
                  <option value="cancelled">Dibatalkan</option>
                </select>
              </div>
            </div>

            {/* Orders Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-neutral-50 text-neutral-400 uppercase text-[10px] border-b border-neutral-200">
                  <tr>
                    <th className="py-2.5 px-3">No. Pesanan / Token</th>
                    <th className="py-2.5 px-3">Pembeli</th>
                    <th className="py-2.5 px-3">Siswa</th>
                    <th className="py-2.5 px-3">Nilai Produk</th>
                    <th className="py-2.5 px-3">Status Bayar</th>
                    <th className="py-2.5 px-3">Status Pesanan</th>
                    <th className="py-2.5 px-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-neutral-400">
                        Tidak ada transaksi pada filter ini
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-neutral-50">
                        <td className="py-3 px-3">
                          <div className="font-bold text-[#191919]">{ord.orderNumber}</div>
                          <div className="text-[10px] text-neutral-400 font-mono">{ord.trackingToken}</div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-[#191919]">{ord.buyerName}</div>
                          <div className="text-[10px] text-neutral-400">{ord.buyerPhone}</div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-neutral-700">{ord.studentName}</div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-[#191919] tabular-nums">
                            {formatRupiah(ord.totalProductValue)}
                          </div>
                          <div className="text-[10px] text-[#244BFF]">
                            BLUD: {formatRupiah(ord.totalBludAllocation)}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`font-semibold text-[11px] ${
                              ord.paymentStatus === 'verified'
                                ? 'text-emerald-700'
                                : ord.paymentStatus === 'awaiting_verification'
                                ? 'text-amber-600 font-bold'
                                : ord.paymentStatus === 'rejected'
                                ? 'text-red-600'
                                : ord.paymentStatus === 'refunded'
                                ? 'text-purple-600'
                                : 'text-neutral-500'
                            }`}
                          >
                            {ord.paymentStatus}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <select
                            value={ord.orderStatus}
                            disabled={ord.orderStatus === 'cancelled' || ord.paymentStatus === 'refunded'}
                            onChange={(e) => handleStatusChange(ord.id, e.target.value as OrderStatus)}
                            className="text-xs p-1 border border-neutral-300 focus:outline-none bg-white cursor-pointer disabled:bg-neutral-100"
                          >
                            <option value="awaiting_payment">awaiting_payment</option>
                            <option value="awaiting_confirmation">awaiting_confirmation</option>
                            <option value="processing" disabled={ord.paymentStatus !== 'verified'}>
                              processing {ord.paymentStatus !== 'verified' ? '(Perlu Verifikasi)' : ''}
                            </option>
                            <option value="ready_for_pickup">ready_for_pickup</option>
                            <option value="in_delivery">in_delivery</option>
                            <option value="completed">completed</option>
                            <option value="cancelled">cancelled</option>
                          </select>
                        </td>
                        <td className="py-3 px-3 text-right space-x-1">
                          {/* Payment Verification Button */}
                          {ord.paymentStatus === 'awaiting_verification' && (
                            <button
                              onClick={() => {
                                setVerifyModalOrder(ord);
                                setRejectedReason('');
                              }}
                              className="px-2.5 py-1 bg-[#244BFF] hover:bg-blue-700 text-white font-bold text-[10px] uppercase tracking-wider cursor-pointer transition-colors"
                            >
                              Verifikasi Bukti
                            </button>
                          )}

                          {/* Refund Button: Only for verified payment and not refunded */}
                          {ord.paymentStatus === 'verified' && (
                            <button
                              onClick={() => {
                                setRefundModalOrder(ord);
                                setRefundReason('');
                              }}
                              className="px-2.5 py-1 border border-red-300 hover:bg-red-50 text-red-600 font-bold text-[10px] uppercase tracking-wider cursor-pointer transition-colors"
                            >
                              Refund Penuh
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: STUDENTS MANAGEMENT */}
        {activeTab === 'students' && (
          <div className="bg-white border border-neutral-200 p-6 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
              <div>
                <h3 className="text-base font-bold text-[#191919]">
                  Daftar Siswa Jurusan {user.departmentCode} ({students.length})
                </h3>
                <p className="text-xs text-neutral-500">
                  Akun dibuat oleh Kaprog dengan email resmi @belajar.id dan NIS sebagai password awal.
                </p>
              </div>
              <button
                onClick={() => setIsAddingStudent(!isAddingStudent)}
                className="px-3.5 py-2 bg-[#244BFF] hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>{isAddingStudent ? 'Batal' : 'Tambah Siswa'}</span>
              </button>
            </div>

            {/* Add Student Form */}
            {isAddingStudent && (
              <form onSubmit={handleAddStudent} className="p-4 bg-neutral-50 border border-neutral-200 space-y-4">
                <div className="text-xs font-bold uppercase tracking-wider text-[#191919]">
                  Formulir Tambah Siswa Baru
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Nama Lengkap Siswa *
                    </label>
                    <input
                      type="text"
                      required
                      value={studentForm.name}
                      onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })}
                      placeholder="Contoh: Danang Wijaya"
                      className="w-full px-3 py-2 text-xs border border-neutral-300 focus:outline-none bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Email @belajar.id *
                    </label>
                    <input
                      type="email"
                      required
                      value={studentForm.email}
                      onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })}
                      placeholder="danang.rpl@belajar.id"
                      className="w-full px-3 py-2 text-xs border border-neutral-300 focus:outline-none bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      NIS (Password Awal) *
                    </label>
                    <input
                      type="text"
                      required
                      value={studentForm.nis}
                      onChange={(e) => setStudentForm({ ...studentForm, nis: e.target.value })}
                      placeholder="Contoh: 22015"
                      className="w-full px-3 py-2 text-xs border border-neutral-300 focus:outline-none bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Kelas *
                    </label>
                    <select
                      required
                      value={studentForm.classId}
                      onChange={(e) => setStudentForm({ ...studentForm, classId: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-neutral-300 focus:outline-none bg-white cursor-pointer"
                    >
                      <option value="">Pilih Kelas</option>
                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-neutral-200">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#244BFF] hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider cursor-pointer"
                  >
                    Simpan Siswa
                  </button>
                </div>
              </form>
            )}

            {/* Students Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-neutral-50 text-neutral-400 uppercase text-[10px] border-b border-neutral-200">
                  <tr>
                    <th className="py-2.5 px-3">Nama Siswa</th>
                    <th className="py-2.5 px-3">NIS</th>
                    <th className="py-2.5 px-3">Email Belajar.id</th>
                    <th className="py-2.5 px-3">Kelas</th>
                    <th className="py-2.5 px-3">Omzet Valid</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {students.map((stud) => (
                    <tr key={stud.id} className="hover:bg-neutral-50">
                      <td className="py-3 px-3 font-semibold text-[#191919]">{stud.name}</td>
                      <td className="py-3 px-3 font-mono text-neutral-500">{stud.nis || '-'}</td>
                      <td className="py-3 px-3 text-neutral-600">{stud.email}</td>
                      <td className="py-3 px-3">{stud.className || '-'}</td>
                      <td className="py-3 px-3 font-bold tabular-nums">
                        {formatRupiah(stud.validOmzet || 0)}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`font-semibold text-[11px] ${
                            stud.isActive ? 'text-emerald-700' : 'text-neutral-400'
                          }`}
                        >
                          {stud.isActive ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          onClick={() => handleToggleStudentActive(stud)}
                          className={`px-2 py-1 text-[10px] font-bold uppercase tracking-wider border cursor-pointer transition-colors ${
                            stud.isActive
                              ? 'border-neutral-300 text-neutral-600 hover:bg-neutral-100'
                              : 'border-emerald-300 text-emerald-700 hover:bg-emerald-50'
                          }`}
                        >
                          {stud.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: CATALOG SETTINGS */}
        {activeTab === 'catalog' && (
          <div className="bg-white border border-neutral-200 p-6 space-y-6">
            <div className="pb-4 border-b border-neutral-200">
              <h3 className="text-base font-bold text-[#191919]">
                Pengaturan Katalog & Harga Dasar
              </h3>
              <p className="text-xs text-neutral-500 mt-0.5">
                Semua Kaprog berwenang memperbarui harga dan opsi katalog. Setiap perubahan dicatat ke dalam audit log sistem.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {products.map((prod) => (
                <div key={prod.id} className="border border-neutral-200 p-4 space-y-3 bg-white">
                  <div className="aspect-4/3 bg-neutral-100 overflow-hidden border border-neutral-200">
                    <img src={prod.imageUrl} alt={prod.name} className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-[#244BFF]">{prod.departmentCode}</span>
                    <h4 className="text-sm font-bold text-[#191919]">{prod.name}</h4>
                  </div>
                  <div className="p-3 bg-neutral-50 border border-neutral-100 space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-neutral-500">Harga Dasar:</span>
                      <span className="font-bold text-[#191919] tabular-nums">{formatRupiah(prod.basePrice)}</span>
                    </div>
                    <div className="flex justify-between text-[11px] text-[#244BFF]">
                      <span>Alokasi BLUD:</span>
                      <span>{formatRupiah(prod.bludAllocationPerUnit)} (Include)</span>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setEditingProduct(prod);
                      setNewBasePrice(prod.basePrice);
                    }}
                    className="w-full py-2 bg-neutral-100 hover:bg-neutral-200 text-[#191919] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    <span>Ubah Harga Dasar</span>
                  </button>
                </div>
              ))}
            </div>

            {/* Modal Edit Price */}
            {editingProduct && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
                <div className="bg-white max-w-sm w-full p-6 border border-neutral-300 shadow-2xl space-y-4">
                  <h4 className="text-sm font-bold text-[#191919]">
                    Ubah Harga Dasar: {editingProduct.name}
                  </h4>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Harga Dasar Baru (Rp)
                    </label>
                    <input
                      type="number"
                      step={1000}
                      value={newBasePrice}
                      onChange={(e) => setNewBasePrice(parseInt(e.target.value, 10) || 0)}
                      className="w-full px-3 py-2 text-sm border border-neutral-300 focus:outline-none"
                    />
                    <span className="text-[10px] text-neutral-400 mt-1 block">
                      Catatan: Alokasi kas BLUD Rp5.000 tetap termasuk dalam harga ini.
                    </span>
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setEditingProduct(null)}
                      className="px-3 py-1.5 border border-neutral-300 text-xs font-semibold"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveProductPrice}
                      className="px-3 py-1.5 bg-[#244BFF] text-white text-xs font-bold"
                    >
                      Simpan & Audit
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: AUDIT LOG */}
        {activeTab === 'audit' && (
          <div className="bg-white border border-neutral-200 p-6 space-y-4">
            <div className="pb-4 border-b border-neutral-200">
              <h3 className="text-base font-bold text-[#191919]">
                Catatan Audit Log Perubahan Katalog
              </h3>
              <p className="text-xs text-neutral-500 mt-0.5">
                Mencatat riwayat modifikasi harga dan konfigurasi katalog produk, aktor, dan waktu perubahan.
              </p>
            </div>

            <div className="space-y-3">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-4 border border-neutral-200 bg-neutral-50/50 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#191919]">{log.productName}</span>
                    <span className="text-neutral-400 text-[11px] tabular-nums">
                      {log.createdAt.slice(0, 19).replace('T', ' ')}
                    </span>
                  </div>
                  <div className="text-neutral-600">
                    Aksi: <strong>{log.action}</strong> oleh <strong>{log.actorName}</strong> ({log.actorRole})
                  </div>
                  <div className="grid grid-cols-2 gap-2 p-2 bg-white border border-neutral-200 text-[11px] font-mono">
                    <div>
                      <span className="text-neutral-400 block">Data Sebelum:</span>
                      <pre className="text-neutral-700 whitespace-pre-wrap">{JSON.stringify(log.oldValue, null, 2)}</pre>
                    </div>
                    <div>
                      <span className="text-neutral-400 block">Data Sesudah:</span>
                      <pre className="text-[#244BFF] whitespace-pre-wrap">{JSON.stringify(log.newValue, null, 2)}</pre>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* VERIFY PAYMENT MODAL */}
      {verifyModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-white max-w-lg w-full p-6 border border-neutral-300 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
              <h3 className="text-sm font-bold text-[#191919]">
                Verifikasi Pembayaran: {verifyModalOrder.orderNumber}
              </h3>
              <button onClick={() => setVerifyModalOrder(null)} className="font-bold text-neutral-400">✕</button>
            </div>

            <div className="p-3 bg-neutral-50 text-xs space-y-1">
              <div>Pembeli: <strong>{verifyModalOrder.buyerName}</strong> ({verifyModalOrder.buyerPhone})</div>
              <div>Nominal Produk: <strong>{formatRupiah(verifyModalOrder.totalProductValue)}</strong></div>
              <div>Metode: <strong>{verifyModalOrder.paymentMethod === 'qris' ? 'QRIS' : 'Transfer BCA'}</strong></div>
            </div>

            {/* Payment proof preview */}
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Bukti Transfer Pelanggan
              </label>
              {verifyModalOrder.paymentProofUrl ? (
                <div className="border border-neutral-300 bg-neutral-100 p-2 max-h-64 overflow-auto flex justify-center">
                  <img
                    src={verifyModalOrder.paymentProofUrl}
                    alt="Bukti Transfer"
                    className="max-h-60 object-contain"
                  />
                </div>
              ) : (
                <div className="p-4 bg-neutral-100 text-neutral-500 text-xs text-center">
                  Bukti pembayaran belum terlampir.
                </div>
              )}
            </div>

            {/* Rejection reason input */}
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Alasan Penolakan (Wajib jika menolak)
              </label>
              <textarea
                rows={2}
                value={rejectedReason}
                onChange={(e) => setRejectedReason(e.target.value)}
                placeholder="Contoh: Nominal transfer kurang atau dana belum masuk ke mutasi bank..."
                className="w-full px-3 py-2 text-xs border border-neutral-300 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-neutral-200">
              <button
                type="button"
                disabled={isProcessingModal}
                onClick={() => handleVerifyPayment(false)}
                className="px-4 py-2 border border-red-300 text-red-600 hover:bg-red-50 text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
              >
                Tolak Bukti
              </button>
              <button
                type="button"
                disabled={isProcessingModal}
                onClick={() => handleVerifyPayment(true)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
              >
                Setujui Pembayaran
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FULL REFUND MODAL */}
      {refundModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-white max-w-md w-full p-6 border border-neutral-300 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
              <h3 className="text-sm font-bold text-red-600">
                Proses Pengembalian Dana Penuh (Full Refund)
              </h3>
              <button onClick={() => setRefundModalOrder(null)} className="font-bold text-neutral-400">✕</button>
            </div>

            <p className="text-xs text-neutral-600 leading-relaxed">
              Pengembalian dana penuh sebesar <strong>{formatRupiah(refundModalOrder.totalProductValue)}</strong> akan mengoreksi omzet valid siswa penanggung jawab ({refundModalOrder.studentName}) dan mengoreksi alokasi kas BLUD sekolah.
            </p>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Alasan Pengembalian Dana *
              </label>
              <textarea
                rows={3}
                required
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Alasan pembatalan dan persetujuan pengembalian dana..."
                className="w-full px-3 py-2 text-xs border border-neutral-300 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-neutral-200">
              <button
                type="button"
                onClick={() => setRefundModalOrder(null)}
                className="px-3 py-1.5 border border-neutral-300 text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isProcessingModal}
                onClick={handleProcessRefund}
                className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-wider disabled:opacity-50"
              >
                Proses Refund
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
