import React, { useState, useEffect } from 'react';
import { Search, ArrowRight, ShieldCheck, Sparkles, Filter } from 'lucide-react';
import { Product, Department } from '../shared/types';
import { apiRequest } from '../services/api';
import { formatRupiah } from '../shared/pricing';

interface CatalogPageProps {
  onSelectProduct: (productId: number) => void;
  onNavigateTracking: () => void;
}

export const CatalogPage: React.FC<CatalogPageProps> = ({ onSelectProduct, onNavigateTracking }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedDeptId, setSelectedDeptId] = useState<number | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'recommended' | 'price_low' | 'price_high'>('recommended');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const [prodData, deptData] = await Promise.all([
          apiRequest<Product[]>('/products'),
          apiRequest<Department[]>('/departments'),
        ]);
        setProducts(prodData);
        setDepartments(deptData);
      } catch (err: any) {
        setErrorMsg(err.message || 'Gagal memuat katalog produk');
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const filteredProducts = products
    .filter((p) => {
      if (!p.isActive) return false;
      const matchesDept = selectedDeptId === 'all' || p.departmentId === selectedDeptId;
      const matchesSearch =
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesDept && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === 'price_low') return a.basePrice - b.basePrice;
      if (sortBy === 'price_high') return b.basePrice - a.basePrice;
      return a.id - b.id;
    });

  return (
    <div className="min-h-screen bg-white">
      {/* Editorial Hero Section */}
      <section className="relative border-b border-neutral-200 overflow-hidden bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            {/* Left Hero Typography */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#244BFF]">
                <span>Badan Layanan Umum Daerah</span>
                <span aria-hidden="true">·</span>
                <span>SMK Negeri 46 Jakarta</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-black text-[#191919] tracking-tight leading-[1.1] max-w-2xl">
                Karya Nyata Siswa, Standar Profesional Industri.
              </h1>

              <p className="text-sm sm:text-base text-neutral-600 leading-relaxed max-w-xl">
                Dukung kewirausahaan siswa vokasi melalui platform pemesanan merchandise custom resmi BLUD SMKN 46. Setiap pesanan dialokasikan transparan untuk pembinaan siswa dan kas BLUD sekolah.
              </p>

              {/* Trust Points */}
              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-neutral-200 text-xs">
                <div>
                  <div className="font-bold text-[#191919] text-base tabular-nums">Rp5.000</div>
                  <div className="text-neutral-500 text-[11px] mt-0.5">Alokasi BLUD Include</div>
                </div>
                <div>
                  <div className="font-bold text-[#191919] text-base tabular-nums">Rp150.000</div>
                  <div className="text-neutral-500 text-[11px] mt-0.5">Target Omzet Siswa</div>
                </div>
                <div>
                  <div className="font-bold text-[#191919] text-base">Verifikasi Resmi</div>
                  <div className="text-neutral-500 text-[11px] mt-0.5">Diawasi 5 Kaprog</div>
                </div>
              </div>
            </div>

            {/* Right Hero Image */}
            <div className="lg:col-span-5 relative">
              <div className="relative border border-neutral-300 shadow-xl overflow-hidden aspect-4/3 bg-neutral-100">
                <img
                  src="/src/assets/images/blud_hero_editorial_1793017426871.jpg"
                  alt="Workshop Produksi Kreatif Siswa SMK Negeri 46 Jakarta"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end p-5">
                  <div className="text-white text-xs">
                    <div className="font-bold">Workshop Kreatif & Print Center SMKN 46</div>
                    <div className="text-[11px] text-white/80">Produksi kaos, mug keramik, dan tumbler custom siswa</div>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Catalog Main Content */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Filters and Search Toolbar */}
        <div className="space-y-4 mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-[#191919] tracking-tight">
                Katalog Produk Custom
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Pilih produk, sesuaikan opsi spesifikasi, dan tentukan siswa penanggung jawab.
              </p>
            </div>

            {/* Search and Sort */}
            <div className="flex items-center gap-3">
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Cari produk custom..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs border border-neutral-300 focus:border-[#244BFF] focus:outline-none"
                />
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="py-1.5 px-3 text-xs border border-neutral-300 focus:border-[#244BFF] focus:outline-none bg-white cursor-pointer"
              >
                <option value="recommended">Urutkan: Rekomendasi</option>
                <option value="price_low">Harga: Terendah</option>
                <option value="price_high">Harga: Tertinggi</option>
              </select>
            </div>
          </div>

          {/* Department Filter Segmented Control */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-neutral-200">
            <button
              onClick={() => setSelectedDeptId('all')}
              className={`px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                selectedDeptId === 'all'
                  ? 'bg-[#191919] text-white'
                  : 'text-neutral-600 hover:text-[#191919] bg-neutral-100 hover:bg-neutral-200'
              }`}
            >
              Semua Jurusan
            </button>
            {departments.map((dept) => (
              <button
                key={dept.id}
                onClick={() => setSelectedDeptId(dept.id)}
                className={`px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  selectedDeptId === dept.id
                    ? 'bg-[#244BFF] text-white'
                    : 'text-neutral-600 hover:text-[#191919] bg-neutral-100 hover:bg-neutral-200'
                }`}
              >
                {dept.code} · {dept.name}
              </button>
            ))}
          </div>
        </div>

        {/* Products Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 py-12">
            {[1, 2, 3].map((n) => (
              <div key={n} className="border border-neutral-200 p-4 space-y-4 animate-pulse">
                <div className="aspect-4/3 bg-neutral-200" />
                <div className="h-4 bg-neutral-200 w-3/4" />
                <div className="h-3 bg-neutral-200 w-1/2" />
                <div className="h-8 bg-neutral-200" />
              </div>
            ))}
          </div>
        ) : errorMsg ? (
          <div className="p-8 border border-red-200 bg-red-50 text-center max-w-md mx-auto my-12">
            <p className="text-sm text-red-700 font-semibold mb-2">{errorMsg}</p>
            <button
              onClick={() => window.location.reload()}
              className="text-xs text-[#244BFF] underline cursor-pointer"
            >
              Muat Ulang Halaman
            </button>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-neutral-300">
            <h3 className="text-base font-bold text-[#191919] mb-1">Tidak Ada Produk Ditemukan</h3>
            <p className="text-xs text-neutral-500 max-w-xs mx-auto mb-4">
              Silakan ubah filter jurusan atau kata kunci pencarian Anda.
            </p>
            <button
              onClick={() => {
                setSelectedDeptId('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 text-xs font-bold uppercase tracking-wider text-white bg-[#244BFF]"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="group border border-neutral-200 hover:border-neutral-400 transition-all bg-white flex flex-col justify-between"
              >
                <div>
                  {/* Image Container */}
                  <div className="aspect-4/3 overflow-hidden bg-neutral-100 relative border-b border-neutral-200">
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                    />
                  </div>

                  {/* Body Content */}
                  <div className="p-5 space-y-3">
                    {/* Clean unboxed metadata with separators */}
                    <div className="flex items-center gap-2 text-xs text-neutral-500">
                      <span className="font-semibold text-[#244BFF]">{product.departmentCode}</span>
                      <span aria-hidden="true">·</span>
                      <span>SMKN 46 BLUD</span>
                      <span aria-hidden="true">·</span>
                      <span>Custom Design</span>
                    </div>

                    <h3 className="text-base font-bold text-[#191919] group-hover:text-[#244BFF] transition-colors leading-snug">
                      {product.name}
                    </h3>

                    <p className="text-xs text-neutral-600 line-clamp-2 leading-relaxed">
                      {product.description}
                    </p>

                    {/* Available options sneak preview */}
                    <div className="pt-2 border-t border-neutral-100 text-[11px] text-neutral-500">
                      Tersedia: {product.options.map((o) => o.name).join(', ')}
                    </div>
                  </div>
                </div>

                {/* Footer price & CTA */}
                <div className="p-5 pt-0">
                  <div className="pt-3 border-t border-neutral-200 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] uppercase font-bold text-neutral-400">Harga Dasar</div>
                      <div className="text-base font-black text-[#191919] tabular-nums">
                        {formatRupiah(product.basePrice)}
                      </div>
                    </div>
                    <button
                      onClick={() => onSelectProduct(product.id)}
                      className="px-4 py-2.5 bg-[#244BFF] hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <span>Sesuaikan</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
