import React, { useState, useEffect } from 'react';
import {
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  Upload,
  QrCode,
  CreditCard,
  FileCheck,
  RefreshCw,
  PackageCheck,
  Truck,
  ArrowRight,
} from 'lucide-react';
import { apiRequest, uploadFile } from '../services/api';
import { formatRupiah } from '../shared/pricing';

interface TrackingPageProps {
  initialToken?: string;
  onClearInitialToken?: () => void;
}

export const TrackingPage: React.FC<TrackingPageProps> = ({
  initialToken,
  onClearInitialToken,
}) => {
  const [tokenInput, setTokenInput] = useState(initialToken || '');
  const [order, setOrder] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Payment proof upload
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [isUploadingProof, setIsUploadingProof] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState('');
  const [uploadError, setUploadError] = useState('');

  const fetchOrder = async (token: string) => {
    if (!token.trim()) return;
    setIsLoading(true);
    setErrorMessage('');
    setUploadSuccess('');
    setUploadError('');

    try {
      const data = await apiRequest(`/orders/track/${encodeURIComponent(token.trim())}`);
      setOrder(data);
    } catch (err: any) {
      setOrder(null);
      setErrorMessage(err.message || 'Pesanan tidak ditemukan. Periksa kembali token pelacakan Anda.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (initialToken) {
      setTokenInput(initialToken);
      fetchOrder(initialToken);
      if (onClearInitialToken) onClearInitialToken();
    }
  }, [initialToken]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchOrder(tokenInput);
  };

  const handleProofChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];
    setProofFile(file);
    if (file.type.startsWith('image/')) {
      setProofPreview(URL.createObjectURL(file));
    } else {
      setProofPreview(null);
    }
  };

  const handleUploadProofSubmit = async () => {
    if (!proofFile || !order) return;
    setIsUploadingProof(true);
    setUploadError('');
    setUploadSuccess('');

    try {
      await uploadFile(proofFile, 'payment_proof', order.trackingToken);
      setUploadSuccess('Bukti pembayaran berhasil diunggah! Status pesanan kini menunggu verifikasi Kaprog.');
      setProofFile(null);
      setProofPreview(null);
      // Refresh order
      await fetchOrder(order.trackingToken);
    } catch (err: any) {
      setUploadError(err.message || 'Gagal mengunggah bukti pembayaran.');
    } finally {
      setIsUploadingProof(false);
    }
  };

  // Status step configuration
  const steps = [
    { key: 'awaiting_payment', label: 'Menunggu Pembayaran' },
    { key: 'awaiting_verification', label: 'Menunggu Verifikasi Kaprog' },
    { key: 'processing', label: 'Dalam Proses Produksi' },
    { key: 'ready_for_pickup', label: 'Siap Diambil / Dikirim' },
    { key: 'completed', label: 'Pesanan Selesai' },
  ];

  const getStepIndex = (orderStatus: string, paymentStatus: string) => {
    if (paymentStatus === 'refunded' || orderStatus === 'cancelled') return -1;
    if (paymentStatus === 'awaiting_payment') return 0;
    if (paymentStatus === 'awaiting_verification') return 1;
    if (paymentStatus === 'rejected') return 0;
    if (orderStatus === 'processing') return 2;
    if (orderStatus === 'ready_for_pickup' || orderStatus === 'in_delivery') return 3;
    if (orderStatus === 'completed') return 4;
    return 1;
  };

  const currentStepIndex = order ? getStepIndex(order.orderStatus, order.paymentStatus) : 0;

  return (
    <div className="min-h-screen bg-white py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Title & Search Bar */}
        <div className="text-center max-w-xl mx-auto space-y-3">
          <div className="text-xs font-bold uppercase tracking-widest text-[#244BFF]">
            Layanan Mandiri Pelanggan
          </div>
          <h1 className="text-3xl font-black text-[#191919] tracking-tight">
            Lacak Status & Pembayaran
          </h1>
          <p className="text-xs text-neutral-500">
            Masukkan token unik pelacakan pesanan Anda yang didapatkan setelah checkout (contoh: TRK-46RPL-...)
          </p>

          <form onSubmit={handleSearchSubmit} className="mt-4 flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
              <input
                type="text"
                required
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="Masukkan Token Pelacakan..."
                className="w-full pl-9 pr-3 py-2.5 text-xs font-mono uppercase border border-neutral-300 focus:border-[#244BFF] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="px-5 py-2.5 bg-[#244BFF] hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider cursor-pointer transition-colors disabled:opacity-50"
            >
              {isLoading ? 'Mencari...' : 'Lacak'}
            </button>
          </form>
        </div>

        {errorMessage && (
          <div className="p-4 bg-red-50 border border-red-200 text-xs text-red-700 max-w-xl mx-auto flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Order Details Display */}
        {order && (
          <div className="space-y-6">
            
            {/* Order Header Card */}
            <div className="border border-neutral-200 p-6 bg-white space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-200">
                <div>
                  <div className="text-xs text-neutral-400 font-mono">
                    Token: {order.trackingToken}
                  </div>
                  <h2 className="text-xl font-bold text-[#191919] tracking-tight mt-0.5">
                    No. Pesanan: {order.orderNumber}
                  </h2>
                  <div className="text-xs text-neutral-500 mt-1 flex items-center gap-2">
                    <span>Pemesan: <strong>{order.buyerName}</strong></span>
                    <span aria-hidden="true">·</span>
                    <span>Siswa Penanggung Jawab: <strong>{order.studentName} ({order.departmentCode})</strong></span>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-[11px] uppercase font-bold text-neutral-400">Total Produk</div>
                  <div className="text-2xl font-black text-[#191919] tabular-nums">
                    {formatRupiah(order.totalProductValue)}
                  </div>
                </div>
              </div>

              {/* Status Stepper */}
              <div className="pt-2">
                <div className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-3">
                  Perkembangan Pesanan
                </div>
                
                {order.paymentStatus === 'refunded' ? (
                  <div className="p-4 bg-red-50 border border-red-200 text-xs text-red-800">
                    <div className="font-bold">Pesanan Telah Direfund Penuh (Batal)</div>
                    <div className="text-[11px] mt-0.5">
                      Alokasi omzet dan kas BLUD telah dikoreksi pada sistem.
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {steps.map((step, idx) => {
                      const isCompleted = idx < currentStepIndex;
                      const isCurrent = idx === currentStepIndex;
                      return (
                        <div
                          key={step.key}
                          className={`p-3 border text-xs transition-colors ${
                            isCurrent
                              ? 'border-[#244BFF] bg-blue-50/40 text-[#244BFF] font-bold'
                              : isCompleted
                              ? 'border-neutral-200 bg-neutral-50 text-neutral-700'
                              : 'border-neutral-200 bg-white text-neutral-400'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 mb-1 text-[11px]">
                            {isCompleted ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            ) : isCurrent ? (
                              <Clock className="w-3.5 h-3.5 text-[#244BFF] animate-pulse" />
                            ) : (
                              <span className="w-3.5 h-3.5 rounded-full border border-neutral-300 flex items-center justify-center text-[9px]">
                                {idx + 1}
                              </span>
                            )}
                            <span className="uppercase tracking-wider font-semibold">Tahap {idx + 1}</span>
                          </div>
                          <div className="leading-tight text-[11px]">{step.label}</div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Rejected Payment Notice with Re-upload Prompt */}
              {order.paymentStatus === 'rejected' && (
                <div className="p-4 bg-red-50 border border-red-200 text-xs text-red-800 space-y-1">
                  <div className="font-bold flex items-center gap-1.5 text-red-700">
                    <AlertCircle className="w-4 h-4" />
                    <span>Bukti Pembayaran Ditolak oleh Kaprog {order.departmentCode}</span>
                  </div>
                  <p>
                    <strong>Alasan Penolakan:</strong> {order.paymentProofRejectedReason || 'Bukti pembayaran tidak sesuai nominal atau mutasi rekening belum masuk.'}
                  </p>
                  <p className="text-[11px] text-red-600">
                    Silakan periksa kembali transfer Anda dan unggah ulang bukti pembayaran yang valid di bawah.
                  </p>
                </div>
              )}
            </div>

            {/* Payment Instructions & Proof Upload Box */}
            {(order.paymentStatus === 'awaiting_payment' ||
              order.paymentStatus === 'rejected' ||
              order.paymentStatus === 'awaiting_verification') && (
              <div className="border border-neutral-200 p-6 bg-white space-y-6">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#244BFF] mb-1">
                    Instruksi Pembayaran BLUD
                  </div>
                  <h3 className="text-lg font-bold text-[#191919]">
                    Selesaikan Pembayaran {formatRupiah(order.totalProductValue)}
                  </h3>
                  <p className="text-xs text-neutral-500 mt-1">
                    Pesanan Anda menggunakan metode <strong>{order.paymentMethod === 'qris' ? 'QRIS Resmi' : 'Transfer Bank BCA'}</strong>.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                  {/* Payment Details */}
                  {order.paymentMethod === 'qris' ? (
                    <div className="p-5 border border-neutral-200 bg-neutral-50 text-center space-y-3">
                      <div className="w-36 h-36 mx-auto bg-white border border-neutral-300 p-2 flex flex-col items-center justify-center">
                        <QrCode className="w-24 h-24 text-[#191919]" />
                        <span className="text-[9px] font-bold uppercase text-neutral-500 mt-1">QRIS SMKN 46</span>
                      </div>
                      <div className="text-xs">
                        <div className="font-bold text-[#191919]">NMID: ID10202646001</div>
                        <div className="text-[11px] text-neutral-500">BLUD SMK NEGERI 46 JAKARTA</div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-5 border border-neutral-200 bg-neutral-50 space-y-3">
                      <div className="flex items-center gap-2 text-xs font-bold text-neutral-700">
                        <CreditCard className="w-4 h-4 text-[#244BFF]" />
                        <span>Rekening Resmi BLUD SMKN 46</span>
                      </div>
                      <div className="space-y-1">
                        <div className="text-xs text-neutral-500">Nomor Rekening BCA:</div>
                        <div className="text-lg font-mono font-bold text-[#191919] tracking-wider">
                          7410 4600 88
                        </div>
                        <div className="text-xs font-semibold text-neutral-700">
                          a.n. BLUD SMK NEGERI 46 JAKARTA
                        </div>
                      </div>
                      <div className="text-[11px] text-neutral-500 pt-2 border-t border-neutral-200">
                        Pastikan nominal transfer tepat sebesar <strong>{formatRupiah(order.totalProductValue)}</strong>
                      </div>
                    </div>
                  )}

                  {/* Upload Proof Box */}
                  <div className="space-y-3">
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#191919]">
                      Unggah Bukti Pembayaran
                    </label>

                    {uploadSuccess && (
                      <div className="p-3 bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                        {uploadSuccess}
                      </div>
                    )}
                    {uploadError && (
                      <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-700">
                        {uploadError}
                      </div>
                    )}

                    {order.hasPaymentProof && order.paymentStatus === 'awaiting_verification' ? (
                      <div className="p-4 border border-blue-200 bg-blue-50/50 text-xs text-neutral-700 space-y-2">
                        <div className="flex items-center gap-2 text-[#244BFF] font-bold">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Bukti Pembayaran Sudah Diunggah</span>
                        </div>
                        <p className="text-[11px] text-neutral-600">
                          Kaprog jurusan {order.departmentCode} sedang memverifikasi mutasi pembayaran Anda. Status pesanan akan otomatis berganti ke "Dalam Proses Produksi" setelah disetujui.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,.pdf"
                          onChange={handleProofChange}
                          className="block w-full text-xs text-neutral-500 file:mr-3 file:py-2 file:px-3 file:border-0 file:text-xs file:font-bold file:uppercase file:bg-neutral-100 file:text-neutral-700 hover:file:bg-neutral-200 cursor-pointer"
                        />

                        {proofPreview && (
                          <div className="border border-neutral-200 p-2 w-32 aspect-square bg-neutral-100">
                            <img
                              src={proofPreview}
                              alt="Preview Bukti"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}

                        <button
                          type="button"
                          disabled={!proofFile || isUploadingProof}
                          onClick={handleUploadProofSubmit}
                          className="w-full py-2.5 bg-[#244BFF] hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider cursor-pointer transition-colors disabled:opacity-50"
                        >
                          {isUploadingProof ? 'Mengunggah...' : 'Kirim Bukti Pembayaran'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Items Summary */}
            <div className="border border-neutral-200 p-6 bg-white space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#191919]">
                Detail Item Produk
              </h3>
              <div className="divide-y divide-neutral-200">
                {order.items.map((it: any, idx: number) => (
                  <div key={idx} className="py-3 flex items-start justify-between gap-4 text-xs">
                    <div>
                      <div className="font-bold text-[#191919]">{it.productName}</div>
                      <div className="text-neutral-500 text-[11px] mt-0.5">
                        {it.selectedOptions.map((o: any) => `${o.optionName}: ${o.valueLabel}`).join(' · ')}
                      </div>
                      {it.customDesignFileId && (
                        <div className="text-[11px] text-[#244BFF] mt-1">
                          File Desain Terlampir ({it.customDesignFileName || 'Design Custom'})
                        </div>
                      )}
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-[#191919] tabular-nums">
                        {formatRupiah(it.subtotal)}
                      </div>
                      <div className="text-[10px] text-neutral-400">
                        {it.quantity} unit @ {formatRupiah(it.unitPrice)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Audit & Timeline History */}
            {order.histories && order.histories.orderHistory.length > 0 && (
              <div className="border border-neutral-200 p-6 bg-white space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#191919]">
                  Riwayat Log Transaksi
                </h3>
                <div className="space-y-2 text-xs">
                  {order.histories.orderHistory.map((h: any, idx: number) => (
                    <div key={idx} className="p-2.5 bg-neutral-50 border border-neutral-100 flex items-start justify-between">
                      <div>
                        <span className="font-semibold text-[#191919]">{h.notes}</span>
                        <div className="text-[10px] text-neutral-400 mt-0.5">Oleh: {h.actorName}</div>
                      </div>
                      <span className="text-[10px] text-neutral-400 tabular-nums">
                        {h.createdAt.slice(0, 16).replace('T', ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        )}
      </div>
    </div>
  );
};
