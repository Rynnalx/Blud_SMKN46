import React from 'react';
import { ShieldCheck, CheckCircle2, DollarSign, Truck, Users, ArrowRight } from 'lucide-react';

interface BludInfoPageProps {
  onBackToCatalog: () => void;
}

export const BludInfoPage: React.FC<BludInfoPageProps> = ({ onBackToCatalog }) => {
  return (
    <div className="min-h-screen bg-white py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        
        {/* Header */}
        <div className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-widest text-[#244BFF]">
            Transparansi Tata Kelola Sekolah
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-[#191919] tracking-tight">
            Ketentuan Transaksi & Alokasi BLUD SMKN 46
          </h1>
          <p className="text-sm text-neutral-600 leading-relaxed max-w-2xl">
            Aplikasi ini merupakan sarana resmi Badan Layanan Umum Daerah (BLUD) SMK Negeri 46 Jakarta untuk melatih jiwa kewirausahaan siswa vokasi melalui produksi dan penjualan produk custom secara profesional, transparan, dan akuntabel.
          </p>
        </div>

        {/* 4 Pillars Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 border border-neutral-200 bg-neutral-50/50 space-y-3">
            <div className="w-10 h-10 bg-blue-100 text-[#244BFF] flex items-center justify-center font-bold text-sm">
              01
            </div>
            <h3 className="text-base font-bold text-[#191919]">
              Alokasi Kas BLUD Rp5.000 Per Unit (Include)
            </h3>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Setiap harga jual produk (Mug Rp25.000, Baju Rp75.000, Tumbler Rp45.000) telah mencakup alokasi kas BLUD sebesar Rp5.000 per unit. Biaya ini <strong>tidak boleh ditambahkan kembali</strong> saat checkout sehingga pembeli membayar harga produk murni tanpa markup siluman.
            </p>
          </div>

          <div className="p-6 border border-neutral-200 bg-neutral-50/50 space-y-3">
            <div className="w-10 h-10 bg-blue-100 text-[#244BFF] flex items-center justify-center font-bold text-sm">
              02
            </div>
            <h3 className="text-base font-bold text-[#191919]">
              Target Omzet Siswa Rp150.000
            </h3>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Setiap siswa memiliki target penjualan sebesar Rp150.000. Omzet valid hanya dihitung setelah bukti pembayaran sah diverifikasi oleh Kepala Program Keahlian. Pesanan yang menunggu pembayaran atau direfund tidak dihitung ke dalam omzet siswa.
            </p>
          </div>

          <div className="p-6 border border-neutral-200 bg-neutral-50/50 space-y-3">
            <div className="w-10 h-10 bg-blue-100 text-[#244BFF] flex items-center justify-center font-bold text-sm">
              03
            </div>
            <h3 className="text-base font-bold text-[#191919]">
              Ongkos Kirim Di Luar Transaksi BLUD
            </h3>
            <p className="text-xs text-neutral-600 leading-relaxed">
              BLUD SMKN 46 tidak memungut atau mengelola ongkos kirim. Pengiriman disepakati langsung antara pembeli dan siswa penanggung jawab (misalnya pengambilan langsung di sekolah atau kurir pihak ketiga), sehingga omzet sistem tetap murni mencerminkan nilai barang.
            </p>
          </div>

          <div className="p-6 border border-neutral-200 bg-neutral-50/50 space-y-3">
            <div className="w-10 h-10 bg-blue-100 text-[#244BFF] flex items-center justify-center font-bold text-sm">
              04
            </div>
            <h3 className="text-base font-bold text-[#191919]">
              Verifikasi & Otorisasi 5 Jurusan
            </h3>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Pengelolaan pesanan dan verifikasi bukti bayar dilakukan mandiri oleh masing-masing Kaprog (RPL, DKV, AKL, MP, BR) dengan isolasi data ketat. Kaprog satu jurusan tidak dapat mengakses transaksi atau bukti bayar jurusan lain.
            </p>
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-6 border-t border-neutral-200 flex justify-between items-center">
          <span className="text-xs text-neutral-400">SMK Negeri 46 Jakarta · Tahun Ajaran 2026/2027</span>
          <button
            onClick={onBackToCatalog}
            className="px-5 py-2.5 bg-[#244BFF] hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-colors"
          >
            <span>Mulai Pesan Produk</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

      </div>
    </div>
  );
};
