import React, { useState } from 'react';
import { X, Trash2, Plus, Minus, ArrowRight, ShieldCheck, AlertTriangle, CreditCard, QrCode } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatRupiah } from '../shared/pricing';
import { apiRequest } from '../services/api';

interface CartDrawerProps {
  onOrderCreated: (trackingToken: string) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ onOrderCreated }) => {
  const {
    items,
    seller,
    isOpen,
    setIsOpen,
    removeItem,
    updateQuantity,
    clearCart,
    totalProductValue,
    totalBludAllocation,
    studentEarnings,
    totalQuantity,
  } = useCart();

  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerAddress, setBuyerAddress] = useState('');
  const [buyerNotes, setBuyerNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'qris' | 'bca_transfer'>('qris');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!seller) return;
    setErrorMsg('');
    setIsSubmitting(true);

    try {
      const payload = {
        sellerMode: seller.mode,
        studentId: seller.studentId,
        departmentId: seller.departmentId,
        buyerName,
        buyerPhone,
        buyerAddress,
        buyerNotes,
        paymentMethod,
        items: items.map((it) => ({
          productId: it.productId,
          productName: it.productName,
          quantity: it.quantity,
          selectedOptions: it.selectedOptions,
          customDesignFileId: it.customDesignFileId,
          customDesignFileName: it.customDesignFileName,
          notes: it.notes,
        })),
      };

      const res = await apiRequest('/orders', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      clearCart();
      setIsCheckingOut(false);
      setIsOpen(false);
      onOrderCreated(res.order.trackingToken);
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal membuat pesanan');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-xs flex justify-end">
      <div className="w-full max-w-lg bg-white h-full flex flex-col shadow-2xl relative border-l border-neutral-300">
        
        {/* Header */}
        <div className="p-6 border-b border-neutral-200 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#244BFF]">
              {isCheckingOut ? 'Formulir Pemesanan' : 'Keranjang Belanja'}
            </div>
            <h2 className="text-xl font-bold text-[#191919] tracking-tight">
              {isCheckingOut ? 'Konfirmasi Checkout' : `Daftar Produk (${totalQuantity} Unit)`}
            </h2>
          </div>
          <button
            onClick={() => {
              if (isCheckingOut) setIsCheckingOut(false);
              else setIsOpen(false);
            }}
            className="p-2 text-neutral-400 hover:text-[#191919] transition-colors cursor-pointer"
            aria-label="Tutup keranjang"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {items.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-12 h-12 bg-neutral-100 text-neutral-400 flex items-center justify-center mx-auto mb-4 font-bold text-sm">
                0
              </div>
              <h3 className="text-base font-bold text-[#191919] mb-1">Keranjang Masih Kosong</h3>
              <p className="text-xs text-neutral-500 max-w-xs mx-auto">
                Silakan pilih produk custom di katalog untuk mulai melakukan pemesanan melalui BLUD SMK Negeri 46.
              </p>
            </div>
          ) : !isCheckingOut ? (
            <>
              {/* Single Seller Notice Banner */}
              {seller && (
                <div className="p-3 bg-neutral-50 border border-neutral-200 text-xs text-neutral-700 flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#244BFF] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-[#191919]">
                      Penanggung Jawab Pesanan ({seller.departmentCode})
                    </div>
                    <div className="text-[11px] text-neutral-500">
                      {seller.mode === 'auto'
                        ? 'Dialokasikan otomatis oleh sistem ke siswa aktif sesuai giliran BLUD.'
                        : `Dikerjakan langsung oleh siswa: ${seller.studentName}`}
                    </div>
                  </div>
                </div>
              )}

              {/* Items List */}
              <div className="space-y-4">
                {items.map((item) => (
                  <div
                    key={item.cartItemId}
                    className="p-4 border border-neutral-200 hover:border-neutral-300 transition-colors bg-white"
                  >
                    <div className="flex items-start gap-4">
                      <img
                        src={item.productImage}
                        alt={item.productName}
                        className="w-16 h-16 object-cover bg-neutral-100 shrink-0 border border-neutral-200"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-bold text-[#191919] truncate">
                            {item.productName}
                          </h4>
                          <button
                            onClick={() => removeItem(item.cartItemId)}
                            className="text-neutral-400 hover:text-red-600 transition-colors p-1"
                            aria-label={`Hapus ${item.productName}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Selected Options */}
                        <div className="text-xs text-neutral-500 mt-1 space-y-0.5">
                          {item.selectedOptions.map((opt) => (
                            <div key={opt.optionId} className="flex items-center gap-1">
                              <span>{opt.optionName}:</span>
                              <span className="font-medium text-neutral-700">{opt.valueLabel}</span>
                            </div>
                          ))}
                          {item.customDesignFileName && (
                            <div className="text-[11px] text-[#244BFF] truncate">
                              File Desain: {item.customDesignFileName}
                            </div>
                          )}
                        </div>

                        {/* Price & Quantity stepper */}
                        <div className="flex items-center justify-between mt-3 pt-2 border-t border-neutral-100">
                          <div className="flex items-center border border-neutral-300">
                            <button
                              onClick={() => updateQuantity(item.cartItemId, item.quantity - 1)}
                              className="px-2 py-1 text-neutral-600 hover:bg-neutral-100 cursor-pointer"
                              aria-label="Kurangi kuantitas"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-3 py-1 text-xs font-bold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => updateQuantity(item.cartItemId, item.quantity + 1)}
                              className="px-2 py-1 text-neutral-600 hover:bg-neutral-100 cursor-pointer"
                              aria-label="Tambah kuantitas"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <div className="text-right">
                            <div className="text-xs font-bold text-[#191919] tabular-nums">
                              {formatRupiah(item.subtotal)}
                            </div>
                            <div className="text-[10px] text-neutral-400">
                              @{formatRupiah(item.unitPrice)}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Price Breakdown */}
              <div className="p-4 bg-neutral-50 border border-neutral-200 text-xs space-y-2">
                <div className="flex justify-between text-neutral-600">
                  <span>Subtotal Nilai Produk ({totalQuantity} unit)</span>
                  <span className="font-semibold text-neutral-900 tabular-nums">
                    {formatRupiah(totalProductValue)}
                  </span>
                </div>
                <div className="flex justify-between text-neutral-500 text-[11px] border-t border-neutral-200 pt-2">
                  <span>Alokasi Kas BLUD (Rp5.000 × {totalQuantity})</span>
                  <span className="tabular-nums">{formatRupiah(totalBludAllocation)} (Termasuk)</span>
                </div>
                <div className="flex justify-between text-neutral-500 text-[11px]">
                  <span>Porsi Siswa Penjual</span>
                  <span className="tabular-nums">{formatRupiah(studentEarnings)}</span>
                </div>
                <div className="flex justify-between text-neutral-500 text-[11px]">
                  <span>Ongkos Kirim</span>
                  <span className="italic">Di luar transaksi BLUD (Rp0 pada sistem)</span>
                </div>
              </div>
            </>
          ) : (
            /* Checkout Form */
            <form id="checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-4">
              {errorMsg && (
                <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Nama Lengkap Pemesan *
                </label>
                <input
                  type="text"
                  required
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="Contoh: Bpk. Ahmad Dahlan"
                  className="w-full px-3 py-2 text-sm border border-neutral-300 focus:border-[#244BFF] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Nomor WhatsApp Aktif *
                </label>
                <input
                  type="tel"
                  required
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  placeholder="Contoh: 081234567890"
                  className="w-full px-3 py-2 text-sm border border-neutral-300 focus:border-[#244BFF] focus:outline-none"
                />
                <span className="text-[10px] text-neutral-400 mt-0.5 block">
                  Digunakan siswa untuk konfirmasi detail produksi dan koordinasi penyerahan barang.
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Alamat Pengiriman / Catatan Pengambilan
                </label>
                <textarea
                  rows={2}
                  value={buyerAddress}
                  onChange={(e) => setBuyerAddress(e.target.value)}
                  placeholder="Tuliskan alamat lengkap atau ketik: 'Diambil langsung di SMKN 46'"
                  className="w-full px-3 py-2 text-sm border border-neutral-300 focus:border-[#244BFF] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Instruksi Khusus untuk Siswa (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={buyerNotes}
                  onChange={(e) => setBuyerNotes(e.target.value)}
                  placeholder="Catatan penempatan logo, deadline acara, dll."
                  className="w-full px-3 py-2 text-sm border border-neutral-300 focus:border-[#244BFF] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-2">
                  Metode Pembayaran *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('qris')}
                    className={`p-3 text-left border cursor-pointer transition-colors ${
                      paymentMethod === 'qris'
                        ? 'border-[#244BFF] bg-blue-50/50'
                        : 'border-neutral-200 hover:border-neutral-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <QrCode className="w-4 h-4 text-[#244BFF]" />
                      <span className="text-xs font-bold text-[#191919]">QRIS BLUD</span>
                    </div>
                    <div className="text-[10px] text-neutral-500">Scan via GoPay, OVO, Dana, BCA, Livin</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('bca_transfer')}
                    className={`p-3 text-left border cursor-pointer transition-colors ${
                      paymentMethod === 'bca_transfer'
                        ? 'border-[#244BFF] bg-blue-50/50'
                        : 'border-neutral-200 hover:border-neutral-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <CreditCard className="w-4 h-4 text-[#244BFF]" />
                      <span className="text-xs font-bold text-[#191919]">Transfer BCA</span>
                    </div>
                    <div className="text-[10px] text-neutral-500">Rekening Resmi BLUD SMKN 46</div>
                  </button>
                </div>
              </div>

              {/* Ongkir Policy Clear Notice */}
              <div className="p-3 bg-neutral-100 border border-neutral-200 text-[11px] text-neutral-600 space-y-1">
                <div className="font-semibold text-[#191919]">Kebijakan Transaksi BLUD:</div>
                <p>
                  1. Total yang dibayarkan adalah <strong>{formatRupiah(totalProductValue)}</strong> murni untuk produk custom.
                </p>
                <p>
                  2. Alokasi kas BLUD Rp5.000/unit telah include, tidak ada biaya layanan tersembunyi.
                </p>
                <p>
                  3. Ongkos kirim disepakati dan dibayarkan terpisah kepada kurir / siswa di luar transaksi sistem BLUD.
                </p>
              </div>
            </form>
          )}
        </div>

        {/* Footer Actions */}
        {items.length > 0 && (
          <div className="p-6 border-t border-neutral-200 bg-white">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                Total Pembayaran Produk
              </span>
              <span className="text-xl font-bold text-[#191919] tabular-nums">
                {formatRupiah(totalProductValue)}
              </span>
            </div>

            {!isCheckingOut ? (
              <button
                onClick={() => setIsCheckingOut(true)}
                className="w-full py-3 bg-[#244BFF] hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <span>Lanjutkan ke Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsCheckingOut(false)}
                  className="px-4 py-3 border border-neutral-300 text-neutral-700 font-bold text-xs uppercase tracking-wider hover:bg-neutral-50 cursor-pointer"
                >
                  Kembali
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={isSubmitting}
                  className="flex-1 py-3 bg-[#244BFF] hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? 'Memproses Pesanan...' : 'Buat Pesanan & Bayar'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
