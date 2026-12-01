import React from 'react';

interface FooterProps {
  onNavigate: (view: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="border-t border-neutral-200 bg-white py-12 text-xs text-neutral-500">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8 pb-8 border-b border-neutral-100">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 flex items-center justify-center shrink-0">
                <img
                  src="/assets/aistudio/46_4e75dc7c.jpg"
                  alt="Logo SMK Negeri 46 Jakarta"
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="font-bold text-sm text-[#191919]">BLUD SMK Negeri 46 Jakarta</span>
            </div>
            <p className="max-w-md text-neutral-600 leading-relaxed text-[11px]">
              Platform unit produksi dan teaching factory resmi SMK Negeri 46 Jakarta. Menjual mug custom, baju heavy cotton custom, dan tumbler stainless vacuum hasil karya siswa 5 program keahlian.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-[#191919] uppercase text-[11px] mb-3">Tautan Cepat</h4>
            <ul className="space-y-2">
              <li>
                <button
                  onClick={() => onNavigate('catalog')}
                  className="hover:text-[#244BFF] transition-colors cursor-pointer"
                >
                  Katalog Merchandise
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('tracking')}
                  className="hover:text-[#244BFF] transition-colors cursor-pointer"
                >
                  Lacak Status Pesanan
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('blud-info')}
                  className="hover:text-[#244BFF] transition-colors cursor-pointer"
                >
                  Alokasi Kas BLUD Rp5.000
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-[#191919] uppercase text-[11px] mb-3">Program Keahlian</h4>
            <ul className="space-y-1 text-neutral-600">
              <li>RPL · Rekayasa Perangkat Lunak</li>
              <li>DKV · Desain Komunikasi Visual</li>
              <li>AKL · Akuntansi Keuangan Lembaga</li>
              <li>MP · Manajemen Perkantoran</li>
              <li>BR · Bisnis Retail</li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px]">
          <div>
            © {new Date().getFullYear()} BLUD SMK Negeri 46 Jakarta. Seluruh hak cipta dilindungi.
          </div>
          <div className="text-neutral-400">
            Sistem Pemesanan Custom & Teaching Factory Terintegrasi
          </div>
        </div>
      </div>
    </footer>
  );
};
