import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  Target,
  Package,
  Clock,
  CheckCircle,
  FileCheck,
  Download,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import { formatRupiah } from '../shared/pricing';
import { Order } from '../shared/types';

export const SiswaDashboard: React.FC = () => {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const loadData = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const data = await apiRequest('/dashboard/siswa');
      setDashboardData(data);
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal memuat dashboard siswa');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  if (!user || user.role !== 'siswa') {
    return (
      <div className="p-8 text-center text-red-600">
        Akses ditolak. Halaman ini khusus siswa SMKN 46.
      </div>
    );
  }

  const validOmzet = dashboardData?.validOmzet || 0;
  const target = dashboardData?.target || 150000;
  const percentage = dashboardData?.targetPercentage || 0;
  const isAchieved = dashboardData?.isTargetAchieved || false;
  const remaining = dashboardData?.remainingToTarget || 0;
  const orders: Order[] = dashboardData?.orders || [];

  return (
    <div className="min-h-screen bg-neutral-50 pb-20">
      {/* Student Header */}
      <div className="bg-[#191919] text-white py-8 border-b border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-[#244BFF] flex items-center gap-2">
              <Package className="w-4 h-4" />
              <span>Portal Siswa Penjual BLUD</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight mt-1">
              {user.name} ({user.className || user.departmentCode})
            </h1>
            <p className="text-xs text-neutral-400 mt-1">
              NIS: {user.nis || '-'} · Email: {user.email} · Jurusan {user.departmentCode}
            </p>
          </div>

          <button
            onClick={loadData}
            className="self-start sm:self-auto p-2 bg-neutral-800 hover:bg-neutral-700 text-white border border-neutral-700 transition-colors cursor-pointer"
            title="Segarkan Data"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {errorMsg && (
          <div className="p-4 bg-red-50 border border-red-200 text-xs text-red-700">
            {errorMsg}
          </div>
        )}

        {/* Target Progress Card */}
        <div className="bg-white border border-neutral-200 p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Target Capaian Omzet Penjualan
              </div>
              <h2 className="text-2xl font-black text-[#191919] mt-0.5 tabular-nums">
                {formatRupiah(validOmzet)} <span className="text-sm font-normal text-neutral-400">/ {formatRupiah(target)}</span>
              </h2>
            </div>

            <div className="text-right">
              {isAchieved ? (
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-xs uppercase tracking-wider">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Target Rp150.000 Tercapai!</span>
                </div>
              ) : (
                <div className="text-xs text-neutral-500">
                  Sisa target yang harus dicapai:{' '}
                  <strong className="text-[#244BFF] tabular-nums">{formatRupiah(remaining)}</strong>
                </div>
              )}
            </div>
          </div>

          {/* Large Progress Bar */}
          <div className="space-y-1.5">
            <div className="w-full bg-neutral-100 h-4 border border-neutral-200 rounded-full overflow-hidden p-0.5">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  isAchieved ? 'bg-emerald-600' : 'bg-[#244BFF]'
                }`}
                style={{ width: `${percentage}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-neutral-400">
              <span>0%</span>
              <span className="font-bold text-[#191919] tabular-nums">{percentage}% Terpenuhi</span>
              <span>100% Target</span>
            </div>
          </div>

          <div className="text-[11px] text-neutral-500 pt-2 border-t border-neutral-100">
            Catatan: Omzet valid dihitung dari pesanan dengan status pembayaran yang telah diverifikasi sah oleh Kaprog jurusan Anda. Pesanan yang menunggu verifikasi atau direfund tidak dihitung dalam omzet.
          </div>
        </div>

        {/* Assigned Orders Table */}
        <div className="bg-white border border-neutral-200 p-6 space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
            <div>
              <h3 className="text-base font-bold text-[#191919]">
                Daftar Tanggung Jawab Pesanan Anda ({orders.length})
              </h3>
              <p className="text-xs text-neutral-500">
                Unduh file desain pemesan dan koordinasikan pengerjaan dengan workshop BLUD.
              </p>
            </div>
          </div>

          {orders.length === 0 ? (
            <div className="text-center py-12 text-neutral-400 text-xs">
              Belum ada pesanan yang ditugaskan kepada Anda saat ini.
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((ord) => (
                <div
                  key={ord.id}
                  className="p-5 border border-neutral-200 bg-white hover:border-neutral-300 transition-colors space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-neutral-100 text-xs">
                    <div>
                      <span className="text-[10px] text-neutral-400 uppercase font-mono block">
                        Token: {ord.trackingToken}
                      </span>
                      <div className="font-bold text-sm text-[#191919]">{ord.orderNumber}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-semibold text-xs ${
                          ord.paymentStatus === 'verified'
                            ? 'text-emerald-700'
                            : 'text-amber-600'
                        }`}
                      >
                        Bayar: {ord.paymentStatus}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-xs text-[#244BFF]">
                        Status: {ord.orderStatus}
                      </span>
                    </div>
                  </div>

                  {/* Buyer & Customer Notes */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div>
                      <div className="text-[11px] font-semibold text-neutral-400 uppercase">
                        Kontak Pelanggan
                      </div>
                      <div className="font-bold text-[#191919]">{ord.buyerName}</div>
                      <div className="text-neutral-500">WhatsApp: {ord.buyerPhone}</div>
                      {ord.buyerAddress && (
                        <div className="text-[11px] text-neutral-500 mt-1">
                          Alamat/Pengambilan: {ord.buyerAddress}
                        </div>
                      )}
                    </div>

                    <div>
                      <div className="text-[11px] font-semibold text-neutral-400 uppercase">
                        Catatan Khusus Produksi
                      </div>
                      <p className="text-neutral-600 italic">
                        {ord.buyerNotes || 'Tidak ada catatan tambahan'}
                      </p>
                    </div>
                  </div>

                  {/* Items list and custom designs */}
                  <div className="pt-3 border-t border-neutral-100 text-xs space-y-2">
                    <div className="font-semibold text-neutral-700">Item Produk:</div>
                    {ord.items.map((it, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-neutral-50 border border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="font-bold text-[#191919]">
                            {it.quantity}x {it.productName}
                          </div>
                          <div className="text-[11px] text-neutral-500">
                            {it.selectedOptions.map((o) => `${o.optionName}: ${o.valueLabel}`).join(' · ')}
                          </div>
                          {it.notes && (
                            <div className="text-[11px] text-neutral-600 mt-0.5">
                              Catatan Item: {it.notes}
                            </div>
                          )}
                        </div>

                        {it.customDesignFileId && (
                          <a
                            href={`/api/storage/files/${it.customDesignFileId}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#244BFF] text-white font-bold text-xs uppercase tracking-wider hover:bg-blue-700 transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Lihat Desain</span>
                          </a>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-between items-center pt-2 text-xs border-t border-neutral-100">
                    <span className="text-neutral-400">
                      Tanggal Pesan: {ord.createdAt.slice(0, 16).replace('T', ' ')}
                    </span>
                    <span className="font-bold text-[#191919] tabular-nums">
                      Total Pesanan: {formatRupiah(ord.totalProductValue)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
