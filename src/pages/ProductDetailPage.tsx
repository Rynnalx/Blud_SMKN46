import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Upload,
  Check,
  AlertCircle,
  FileCheck,
  Trash2,
  Users,
  ShieldCheck,
  ShoppingBag,
  Info,
} from 'lucide-react';
import { Product, SelectedOption } from '../shared/types';
import { apiRequest, uploadFile } from '../services/api';
import { calculateUnitPrice, calculateItemSubtotal, calculateItemBludAllocation, formatRupiah } from '../shared/pricing';
import { useCart } from '../context/CartContext';

interface ProductDetailPageProps {
  productId: number;
  onBack: () => void;
  onGoToCart: () => void;
}

interface StudentOption {
  id: number;
  name: string;
  className?: string;
  departmentCode: string;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  productId,
  onBack,
  onGoToCart,
}) => {
  const { addItem } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [selectedValues, setSelectedValues] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState<number>(1);
  const [sellerMode, setSellerMode] = useState<'auto' | 'manual'>('auto');
  const [eligibleStudents, setEligibleStudents] = useState<StudentOption[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);

  // File upload state
  const [customFile, setCustomFile] = useState<{
    id: number;
    name: string;
    previewUrl: string;
    mimeType: string;
  } | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [notes, setNotes] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const fetchProductAndStudents = async () => {
      try {
        setIsLoading(true);
        const prod = await apiRequest<Product>(`/products/${productId}`);
        setProduct(prod);

        // Pre-select first values for each option
        const defaults: Record<string, string> = {};
        prod.options.forEach((opt) => {
          if (opt.values.length > 0) {
            defaults[opt.id] = opt.values[0].id;
          }
        });
        setSelectedValues(defaults);

        // Fetch eligible students for this department
        const students = await apiRequest<StudentOption[]>(
          `/students/eligible?departmentId=${prod.departmentId}`
        );
        setEligibleStudents(students);
        if (students.length > 0) {
          setSelectedStudentId(students[0].id);
        }
      } catch (err: any) {
        setFeedbackMsg({ type: 'error', text: err.message || 'Gagal memuat detail produk' });
      } finally {
        setIsLoading(false);
      }
    };

    fetchProductAndStudents();
  }, [productId]);

  if (isLoading || !product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <div className="w-8 h-8 border-4 border-[#244BFF] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-xs text-neutral-500">Memuat konfigurator produk custom...</p>
      </div>
    );
  }

  // Calculate selected options objects
  const selectedOptionsList: SelectedOption[] = [];
  product.options.forEach((opt) => {
    const valId = selectedValues[opt.id];
    const valObj = opt.values.find((v) => v.id === valId);
    if (valObj) {
      selectedOptionsList.push({
        optionId: opt.id,
        optionName: opt.name,
        valueId: valObj.id,
        valueLabel: valObj.label,
        priceAdjustment: valObj.priceAdjustment,
      });
    }
  });

  const unitPrice = calculateUnitPrice(product.basePrice, selectedOptionsList);
  const subtotal = calculateItemSubtotal(unitPrice, quantity);
  const bludAllocation = calculateItemBludAllocation(quantity);

  // File upload handler
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];

    // Max 10MB
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('Ukuran file maksimal adalah 10MB.');
      return;
    }

    setIsUploading(true);
    setUploadError('');
    try {
      const res = await uploadFile(file, 'design');
      setCustomFile({
        id: res.fileId,
        name: res.fileName,
        previewUrl: res.previewUrl,
        mimeType: file.type,
      });
    } catch (err: any) {
      setUploadError(err.message || 'Gagal mengunggah file desain.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleAddToCart = () => {
    setFeedbackMsg(null);

    let incomingSeller: any;
    if (sellerMode === 'auto') {
      incomingSeller = {
        mode: 'auto',
        departmentId: product.departmentId,
        departmentCode: product.departmentCode,
      };
    } else {
      const student = eligibleStudents.find((s) => s.id === selectedStudentId);
      if (!student) {
        setFeedbackMsg({ type: 'error', text: 'Harap pilih siswa penanggung jawab pesanan.' });
        return;
      }
      incomingSeller = {
        mode: 'manual',
        studentId: student.id,
        studentName: student.name,
        departmentId: product.departmentId,
        departmentCode: product.departmentCode,
      };
    }

    const result = addItem(
      {
        productId: product.id,
        productName: product.name,
        productImage: product.imageUrl,
        departmentId: product.departmentId,
        departmentCode: product.departmentCode,
        basePrice: product.basePrice,
        unitPrice,
        quantity,
        selectedOptions: selectedOptionsList,
        customDesignFileId: customFile?.id,
        customDesignFileName: customFile?.name,
        customDesignPreviewUrl: customFile?.previewUrl,
        notes,
      },
      incomingSeller
    );

    if (!result.success && result.conflict) {
      setFeedbackMsg({ type: 'error', text: result.conflict });
    } else {
      setFeedbackMsg({
        type: 'success',
        text: 'Produk berhasil ditambahkan ke keranjang belanja!',
      });
    }
  };

  return (
    <div className="min-h-screen bg-white pb-20">
      {/* Top back button */}
      <div className="border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-xs font-semibold text-neutral-600 hover:text-[#191919] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Katalog</span>
          </button>
          <div className="text-xs text-neutral-400">
            {product.departmentCode} · ID Produk #{product.id}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          
          {/* Left Column: Image and Details */}
          <div className="lg:col-span-6 space-y-6">
            <div className="border border-neutral-200 aspect-4/3 overflow-hidden bg-neutral-100 shadow-sm">
              <img
                src={product.imageUrl}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Product Specifications & BLUD Allocation Box */}
            <div className="p-6 border border-neutral-200 bg-neutral-50/50 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#191919] flex items-center gap-2">
                <Info className="w-4 h-4 text-[#244BFF]" />
                Ketentuan & Alokasi BLUD
              </h3>

              <div className="text-xs text-neutral-600 space-y-2 leading-relaxed">
                <p>
                  Setiap unit produk ini memiliki <strong>alokasi biaya BLUD sebesar Rp5.000</strong> yang sudah langsung termasuk dalam harga jual dasar. Biaya ini digunakan untuk kas operasional workshop sekolah dan pemeliharaan mesin produksi, sehingga <em>tidak akan ditambahkan lagi</em> pada tagihan saat checkout.
                </p>
                <p>
                  Ongkos kirim disepakati langsung antara pembeli dan siswa penanggung jawab di luar sistem transaksi BLUD sekolah.
                </p>
              </div>

              <div className="pt-3 border-t border-neutral-200 grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-neutral-500 block text-[11px]">Jurusan Pengampu</span>
                  <span className="font-bold text-[#191919]">{product.departmentCode}</span>
                </div>
                <div>
                  <span className="text-neutral-500 block text-[11px]">Alokasi Kas Sekolah</span>
                  <span className="font-bold text-[#244BFF] tabular-nums">Rp5.000 / unit (Include)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Contiguous Purchase Module */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-[#244BFF] mb-1">
                Karya Siswa Jurusan {product.departmentCode}
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-[#191919] tracking-tight leading-snug">
                {product.name}
              </h1>
              <div className="text-sm text-neutral-600 mt-2 leading-relaxed">
                {product.description}
              </div>
            </div>

            {/* Price Preview */}
            <div className="p-4 bg-neutral-100 border border-neutral-200 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase text-neutral-500 block">
                  Harga Satuan
                </span>
                <span className="text-2xl font-black text-[#191919] tabular-nums">
                  {formatRupiah(unitPrice)}
                </span>
              </div>
              <div className="text-right text-xs text-neutral-500">
                <div>Harga Dasar: {formatRupiah(product.basePrice)}</div>
                <div className="text-[11px] text-[#244BFF] font-semibold">Include Kas BLUD Rp5.000</div>
              </div>
            </div>

            {feedbackMsg && (
              <div
                className={`p-3 text-xs border flex items-start gap-2 ${
                  feedbackMsg.type === 'error'
                    ? 'bg-red-50 border-red-200 text-red-700'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                }`}
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="flex-1">{feedbackMsg.text}</div>
              </div>
            )}

            {/* Configurable Options */}
            <div className="space-y-5 pt-2 border-t border-neutral-200">
              {product.options.map((option) => (
                <div key={option.id}>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#191919] mb-2">
                    {option.name}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {option.values.map((val) => {
                      const isSelected = selectedValues[option.id] === val.id;
                      return (
                        <button
                          key={val.id}
                          type="button"
                          onClick={() =>
                            setSelectedValues({ ...selectedValues, [option.id]: val.id })
                          }
                          className={`p-2.5 text-left border cursor-pointer transition-colors ${
                            isSelected
                              ? 'border-[#244BFF] bg-blue-50/50 text-[#191919]'
                              : 'border-neutral-200 hover:border-neutral-300 text-neutral-700'
                          }`}
                        >
                          <div className="text-xs font-semibold leading-tight">{val.label}</div>
                          {val.priceAdjustment > 0 && (
                            <div className="text-[11px] text-[#244BFF] font-medium mt-1 tabular-nums">
                              +{formatRupiah(val.priceAdjustment)}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Custom Design File Upload with Actual Preview */}
            <div className="space-y-3 pt-4 border-t border-neutral-200">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#191919]">
                Unggah File Desain Custom (Opsional / Siap Cetak)
              </label>

              {customFile ? (
                <div className="p-4 border border-neutral-300 bg-neutral-50 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    {customFile.mimeType.startsWith('image/') ? (
                      <img
                        src={customFile.previewUrl}
                        alt="Preview Desain"
                        className="w-12 h-12 object-cover border border-neutral-200 bg-white shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 bg-neutral-200 flex items-center justify-center shrink-0">
                        <FileCheck className="w-6 h-6 text-[#244BFF]" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#191919] truncate">
                        {customFile.name}
                      </div>
                      <div className="text-[10px] text-neutral-500">File tersimpan aman di server</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCustomFile(null)}
                    className="p-1.5 text-neutral-400 hover:text-red-600 transition-colors cursor-pointer"
                    aria-label="Hapus file desain"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <label className="border-2 border-dashed border-neutral-300 hover:border-[#244BFF] p-6 text-center block cursor-pointer transition-colors bg-white">
                  <Upload className="w-6 h-6 text-neutral-400 mx-auto mb-2" />
                  <span className="text-xs font-bold text-[#191919] block">
                    Klik untuk Unggah Desain Anda
                  </span>
                  <span className="text-[11px] text-neutral-500 block mt-1">
                    Format: JPG, PNG, WEBP, SVG, atau PDF (Maks. 10MB)
                  </span>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,.svg,.pdf"
                    onChange={handleFileUpload}
                    disabled={isUploading}
                    className="hidden"
                  />
                  {isUploading && (
                    <div className="text-xs text-[#244BFF] font-semibold mt-2">
                      Mengunggah file ke penyimpanan privat...
                    </div>
                  )}
                </label>
              )}

              {uploadError && (
                <div className="text-xs text-red-600 font-medium">{uploadError}</div>
              )}

              <div>
                <input
                  type="text"
                  placeholder="Catatan teks atau instruksi posisi desain (opsional)..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-neutral-300 focus:border-[#244BFF] focus:outline-none"
                />
              </div>
            </div>

            {/* Seller Selector: Auto vs Manual */}
            <div className="space-y-3 pt-4 border-t border-neutral-200">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#191919] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#244BFF]" />
                Penetapan Siswa Penjual
              </label>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSellerMode('auto')}
                  className={`p-3 text-left border cursor-pointer transition-colors ${
                    sellerMode === 'auto'
                      ? 'border-[#244BFF] bg-blue-50/50'
                      : 'border-neutral-200 hover:border-neutral-300'
                  }`}
                >
                  <div className="text-xs font-bold text-[#191919]">Pilihan Otomatis (Sistem)</div>
                  <div className="text-[11px] text-neutral-500 mt-0.5">
                    Rekomendasi adil ke siswa aktif yang membutuhkan giliran order
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSellerMode('manual')}
                  className={`p-3 text-left border cursor-pointer transition-colors ${
                    sellerMode === 'manual'
                      ? 'border-[#244BFF] bg-blue-50/50'
                      : 'border-neutral-200 hover:border-neutral-300'
                  }`}
                >
                  <div className="text-xs font-bold text-[#191919]">Pilih Siswa Manual</div>
                  <div className="text-[11px] text-neutral-500 mt-0.5">
                    Pilih nama siswa tertentu di jurusan {product.departmentCode}
                  </div>
                </button>
              </div>

              {sellerMode === 'manual' && (
                <div className="mt-2">
                  <select
                    value={selectedStudentId || ''}
                    onChange={(e) => setSelectedStudentId(parseInt(e.target.value, 10))}
                    className="w-full p-2.5 text-xs border border-neutral-300 focus:border-[#244BFF] focus:outline-none bg-white cursor-pointer"
                  >
                    {eligibleStudents.length === 0 ? (
                      <option value="">Tidak ada siswa aktif di jurusan ini</option>
                    ) : (
                      eligibleStudents.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.className || s.departmentCode})
                        </option>
                      ))
                    )}
                  </select>
                </div>
              )}
            </div>

            {/* Quantity and Add to Cart Section */}
            <div className="pt-6 border-t border-neutral-200 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#191919]">
                  Jumlah Pesanan
                </span>
                <div className="flex items-center border border-neutral-300">
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="px-3 py-1.5 text-sm font-bold text-neutral-600 hover:bg-neutral-100 cursor-pointer"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min={1}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    className="w-14 text-center text-xs font-bold py-1.5 focus:outline-none tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => setQuantity(quantity + 1)}
                    className="px-3 py-1.5 text-sm font-bold text-neutral-600 hover:bg-neutral-100 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Dynamic summary */}
              <div className="p-4 bg-neutral-50 border border-neutral-200 text-xs space-y-1.5">
                <div className="flex justify-between font-bold text-[#191919]">
                  <span>Total Produk ({quantity} unit)</span>
                  <span className="tabular-nums text-base">{formatRupiah(subtotal)}</span>
                </div>
                <div className="flex justify-between text-[11px] text-neutral-500">
                  <span>Alokasi BLUD SMKN 46</span>
                  <span className="tabular-nums">{formatRupiah(bludAllocation)} (Termasuk)</span>
                </div>
              </div>

              {/* Add to Cart CTA */}
              <button
                type="button"
                onClick={handleAddToCart}
                className="w-full py-3.5 bg-[#244BFF] hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-md"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Tambahkan ke Keranjang</span>
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
