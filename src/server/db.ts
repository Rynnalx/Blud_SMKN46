import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import {
  Department,
  SchoolClass,
  User,
  Product,
  Order,
  OrderItemSnapshot,
  CatalogAuditLog,
  OrderStatusHistory,
  PaymentStatusHistory,
  PaymentStatus,
  OrderStatus,
} from '../shared/types';
import { calculateOrderTotals, calculateUnitPrice } from '../shared/pricing';

export interface FileAttachment {
  id: number;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  storagePath: string;
  fileCategory: 'design' | 'payment_proof';
  uploaderIdentifier: string; // user id or 'buyer'
  orderId?: number;
  createdAt: string;
}

export interface AuthSession {
  token: string;
  userId: number;
  expiresAt: string;
}

export interface DbState {
  departments: Department[];
  classes: SchoolClass[];
  users: (User & { passwordHash: string })[];
  products: Product[];
  orders: Order[];
  fileAttachments: FileAttachment[];
  catalogAuditLogs: CatalogAuditLog[];
  orderStatusHistory: OrderStatusHistory[];
  paymentStatusHistory: PaymentStatusHistory[];
  sessions: AuthSession[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'database.json');
export const STORAGE_DIR = path.resolve(process.cwd(), 'storage/private');

// Ensure directories exist
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(STORAGE_DIR)) {
  fs.mkdirSync(STORAGE_DIR, { recursive: true });
}

export class Database {
  private state: DbState;
  private isProcessingTransaction = false;

  constructor() {
    this.state = this.loadOrSeed();
  }

  private loadOrSeed(): DbState {
    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        return JSON.parse(raw);
      } catch (err) {
        console.error('Error reading database file, reseeding initial data:', err);
      }
    }
    const initial = this.createInitialSeed();
    this.saveState(initial);
    return initial;
  }

  public save(): void {
    this.saveState(this.state);
  }

  private saveState(state: DbState): void {
    fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), 'utf-8');
  }

  private createInitialSeed(): DbState {
    const salt = bcrypt.genSaltSync(10);

    const departments: Department[] = [
      { id: 1, code: 'RPL', name: 'Rekayasa Perangkat Lunak', description: 'Teknologi aplikasi web & sistem digital cerdas' },
      { id: 2, code: 'DKV', name: 'Desain Komunikasi Visual', description: 'Kreativitas desain grafis, merchandise & media cetak' },
      { id: 3, code: 'AKL', name: 'Akuntansi & Keuangan Lembaga', description: 'Tata kelola keuangan, audit & akuntansi bisnis' },
      { id: 4, code: 'MP', name: 'Manajemen Perkantoran', description: 'Administrasi perkantoran & pelayanan bisnis' },
      { id: 5, code: 'BR', name: 'Bisnis Retail', description: 'Pemasaran ritel, merchandising & penjualan modern' },
    ];

    const classes: SchoolClass[] = [
      { id: 1, departmentId: 1, name: 'XII RPL 1' },
      { id: 2, departmentId: 1, name: 'XII RPL 2' },
      { id: 3, departmentId: 2, name: 'XII DKV 1' },
      { id: 4, departmentId: 2, name: 'XII DKV 2' },
      { id: 5, departmentId: 3, name: 'XII AKL 1' },
      { id: 6, departmentId: 3, name: 'XII AKL 2' },
      { id: 7, departmentId: 4, name: 'XII MP 1' },
      { id: 8, departmentId: 4, name: 'XII MP 2' },
      { id: 9, departmentId: 5, name: 'XII BR 1' },
      { id: 10, departmentId: 5, name: 'XII BR 2' },
    ];

    // Five initial Kaprog accounts (exactly 5, no super admin)
    // Temporary secure passwords required to be changed on first login!
    const users: (User & { passwordHash: string })[] = [
      {
        id: 1,
        name: 'Budi Santoso, S.Kom (Kaprog RPL)',
        email: 'kaprog.rpl@smkn46.sch.id',
        passwordHash: bcrypt.hashSync('kaprog46rpl!', salt),
        role: 'kaprog',
        departmentId: 1,
        departmentCode: 'RPL',
        isActive: true,
        mustChangePassword: true,
        createdAt: '2026-10-01T08:00:00Z',
      },
      {
        id: 2,
        name: 'Dewi Lestari, S.Sn (Kaprog DKV)',
        email: 'kaprog.dkv@smkn46.sch.id',
        passwordHash: bcrypt.hashSync('kaprog46dkv!', salt),
        role: 'kaprog',
        departmentId: 2,
        departmentCode: 'DKV',
        isActive: true,
        mustChangePassword: true,
        createdAt: '2026-10-01T08:00:00Z',
      },
      {
        id: 3,
        name: 'Rahmat Hidayat, S.E (Kaprog AKL)',
        email: 'kaprog.akl@smkn46.sch.id',
        passwordHash: bcrypt.hashSync('kaprog46akl!', salt),
        role: 'kaprog',
        departmentId: 3,
        departmentCode: 'AKL',
        isActive: true,
        mustChangePassword: true,
        createdAt: '2026-10-01T08:00:00Z',
      },
      {
        id: 4,
        name: 'Siti Nurhaliza, M.Pd (Kaprog MP)',
        email: 'kaprog.mp@smkn46.sch.id',
        passwordHash: bcrypt.hashSync('kaprog46mp!', salt),
        role: 'kaprog',
        departmentId: 4,
        departmentCode: 'MP',
        isActive: true,
        mustChangePassword: true,
        createdAt: '2026-10-01T08:00:00Z',
      },
      {
        id: 5,
        name: 'Agus Pratama, S.E (Kaprog BR)',
        email: 'kaprog.br@smkn46.sch.id',
        passwordHash: bcrypt.hashSync('kaprog46br!', salt),
        role: 'kaprog',
        departmentId: 5,
        departmentCode: 'BR',
        isActive: true,
        mustChangePassword: true,
        createdAt: '2026-10-01T08:00:00Z',
      },

      // Student accounts: @belajar.id domain, NIS as initial password (hashed)
      // RPL
      {
        id: 6,
        name: 'Ananda Putra',
        email: 'ananda.rpl@belajar.id',
        nis: '22001',
        passwordHash: bcrypt.hashSync('22001', salt),
        role: 'siswa',
        departmentId: 1,
        departmentCode: 'RPL',
        classId: 1,
        className: 'XII RPL 1',
        isActive: true,
        mustChangePassword: true,
        createdAt: '2026-10-05T09:00:00Z',
      },
      {
        id: 7,
        name: 'Bima Satria',
        email: 'bima.rpl@belajar.id',
        nis: '22002',
        passwordHash: bcrypt.hashSync('22002', salt),
        role: 'siswa',
        departmentId: 1,
        departmentCode: 'RPL',
        classId: 2,
        className: 'XII RPL 2',
        isActive: true,
        mustChangePassword: true,
        createdAt: '2026-10-05T09:00:00Z',
      },
      // DKV
      {
        id: 8,
        name: 'Citra Amelia',
        email: 'citra.dkv@belajar.id',
        nis: '22003',
        passwordHash: bcrypt.hashSync('22003', salt),
        role: 'siswa',
        departmentId: 2,
        departmentCode: 'DKV',
        classId: 3,
        className: 'XII DKV 1',
        isActive: true,
        mustChangePassword: true,
        createdAt: '2026-10-05T09:00:00Z',
      },
      {
        id: 9,
        name: 'Dimas Kurnia',
        email: 'dimas.dkv@belajar.id',
        nis: '22004',
        passwordHash: bcrypt.hashSync('22004', salt),
        role: 'siswa',
        departmentId: 2,
        departmentCode: 'DKV',
        classId: 4,
        className: 'XII DKV 2',
        isActive: true,
        mustChangePassword: true,
        createdAt: '2026-10-05T09:00:00Z',
      },
      // AKL
      {
        id: 10,
        name: 'Eka Rahmawati',
        email: 'eka.akl@belajar.id',
        nis: '22005',
        passwordHash: bcrypt.hashSync('22005', salt),
        role: 'siswa',
        departmentId: 3,
        departmentCode: 'AKL',
        classId: 5,
        className: 'XII AKL 1',
        isActive: true,
        mustChangePassword: true,
        createdAt: '2026-10-05T09:00:00Z',
      },
      {
        id: 11,
        name: 'Fauzan Fadilah',
        email: 'fauzan.akl@belajar.id',
        nis: '22006',
        passwordHash: bcrypt.hashSync('22006', salt),
        role: 'siswa',
        departmentId: 3,
        departmentCode: 'AKL',
        classId: 6,
        className: 'XII AKL 2',
        isActive: true,
        mustChangePassword: true,
        createdAt: '2026-10-05T09:00:00Z',
      },
      // MP
      {
        id: 12,
        name: 'Gita Permata',
        email: 'gita.mp@belajar.id',
        nis: '22007',
        passwordHash: bcrypt.hashSync('22007', salt),
        role: 'siswa',
        departmentId: 4,
        departmentCode: 'MP',
        classId: 7,
        className: 'XII MP 1',
        isActive: true,
        mustChangePassword: true,
        createdAt: '2026-10-05T09:00:00Z',
      },
      // BR
      {
        id: 13,
        name: 'Indah Kusuma',
        email: 'indah.br@belajar.id',
        nis: '22008',
        passwordHash: bcrypt.hashSync('22008', salt),
        role: 'siswa',
        departmentId: 5,
        departmentCode: 'BR',
        classId: 9,
        className: 'XII BR 1',
        isActive: true,
        mustChangePassword: true,
        createdAt: '2026-10-05T09:00:00Z',
      },
    ];

    // Initial products with Rp5.000 BLUD allocation included
    const products: Product[] = [
      {
        id: 1,
        name: 'Mug Custom Keramik SMKN 46',
        slug: 'mug-custom-keramik',
        departmentId: 2, // DKV
        departmentCode: 'DKV',
        basePrice: 25000,
        bludAllocationPerUnit: 5000,
        description: 'Mug keramik premium tahan panas dengan hasil cetak grafis custom beresolusi tinggi. Cocok untuk cenderamata acara, gift korporat, atau koleksi personal.',
        imageUrl: '/src/assets/images/product_mug_custom_1793017427480.jpg',
        isActive: true,
        options: [
          {
            id: 'mug_type',
            name: 'Tipe Mug',
            required: true,
            values: [
              { id: 'white_std', label: 'Keramik Putih Glossy Standard', priceAdjustment: 0 },
              { id: 'magic_mug', label: 'Magic Mug Bunglon (Reaksi Panas)', priceAdjustment: 12000 },
              { id: 'matte_black', label: 'Keramik Hitam Matte', priceAdjustment: 5000 },
            ],
          },
          {
            id: 'packaging',
            name: 'Kemasan',
            required: true,
            values: [
              { id: 'box_std', label: 'Kardus Box Standar', priceAdjustment: 0 },
              { id: 'box_hampers', label: 'Box Hampers Pita Eksklusif', priceAdjustment: 8000 },
            ],
          },
        ],
        createdAt: '2026-10-10T10:00:00Z',
        updatedAt: '2026-10-10T10:00:00Z',
      },
      {
        id: 2,
        name: 'Baju Custom Heavy Cotton DTF/Bordir',
        slug: 'baju-custom-heavy-cotton',
        departmentId: 1, // RPL & DKV merchandise
        departmentCode: 'RPL',
        basePrice: 75000,
        bludAllocationPerUnit: 5000,
        description: 'T-shirt heavy cotton 24s/16s premium tanpa jahitan samping. Cetak sablon DTF resolusi tinggi awet tidak mudah pecah atau bordir digital presisi.',
        imageUrl: '/src/assets/images/product_baju_custom_1793017427635.jpg',
        isActive: true,
        options: [
          {
            id: 'size',
            name: 'Ukuran Kaos',
            required: true,
            values: [
              { id: 's', label: 'Ukuran S (Lebar 48cm)', priceAdjustment: 0 },
              { id: 'm', label: 'Ukuran M (Lebar 50cm)', priceAdjustment: 0 },
              { id: 'l', label: 'Ukuran L (Lebar 52cm)', priceAdjustment: 0 },
              { id: 'xl', label: 'Ukuran XL (Lebar 54cm)', priceAdjustment: 5000 },
              { id: 'xxl', label: 'Ukuran XXL (Lebar 56cm)', priceAdjustment: 10000 },
            ],
          },
          {
            id: 'color',
            name: 'Warna Kaos',
            required: true,
            values: [
              { id: 'black', label: 'Hitam Solid', priceAdjustment: 0 },
              { id: 'white', label: 'Putih Bersih', priceAdjustment: 0 },
              { id: 'navy', label: 'Deep Navy', priceAdjustment: 0 },
              { id: 'sage', label: 'Sage Green', priceAdjustment: 0 },
            ],
          },
          {
            id: 'print_tech',
            name: 'Teknik Produksi',
            required: true,
            values: [
              { id: 'dtf_std', label: 'Sablon DTF High-Definition', priceAdjustment: 0 },
              { id: 'bordir', label: 'Bordir Komputer Presisi Dada', priceAdjustment: 15000 },
            ],
          },
        ],
        createdAt: '2026-10-10T10:00:00Z',
        updatedAt: '2026-10-10T10:00:00Z',
      },
      {
        id: 3,
        name: 'Tumbler Stainless Vacuum Laser Grafir',
        slug: 'tumbler-stainless-laser-grafir',
        departmentId: 5, // BR & MP
        departmentCode: 'BR',
        basePrice: 45000,
        bludAllocationPerUnit: 5000,
        description: 'Tumbler stainless steel 304 double-wall vacuum insulator 500ml tahan dingin/panas 12 jam. Personalisasi teks & logo dengan teknik laser engrave permanen elegan.',
        imageUrl: '/src/assets/images/product_tumbler_custom_1793017428044.jpg',
        isActive: true,
        options: [
          {
            id: 'finish_sides',
            name: 'Finishing Grafir Laser',
            required: true,
            values: [
              { id: 'one_side', label: 'Laser Grafir 1 Sisi', priceAdjustment: 0 },
              { id: 'two_sides', label: 'Laser Grafir 2 Sisi Bolak-Balik', priceAdjustment: 10000 },
            ],
          },
          {
            id: 'tumbler_color',
            name: 'Warna Tumbler',
            required: true,
            values: [
              { id: 'matte_black', label: 'Matte Black Elegan', priceAdjustment: 0 },
              { id: 'brushed_silver', label: 'Brushed Silver Stainless', priceAdjustment: 0 },
              { id: 'forest_green', label: 'Forest Green', priceAdjustment: 0 },
            ],
          },
        ],
        createdAt: '2026-10-10T10:00:00Z',
        updatedAt: '2026-10-10T10:00:00Z',
      },
    ];

    // Initial realistic orders to seed historical records across departments
    const orders: Order[] = [
      {
        id: 1,
        orderNumber: 'BLUD-46-20261020-001',
        trackingToken: 'TRK-46RPL-A92B-01',
        departmentId: 1,
        departmentCode: 'RPL',
        studentId: 6,
        studentName: 'Ananda Putra',
        studentEmail: 'ananda.rpl@belajar.id',
        studentNis: '22001',
        buyerName: 'Dr. Hendra Wijaya',
        buyerPhone: '081234567890',
        buyerNotes: 'Mohon print logo IEEE Chapter di dada kiri',
        buyerAddress: 'Jl. Raya Condet No. 12, Jakarta Timur',
        totalProductValue: 150000, // 2 t-shirts @ 75000 = 150000
        totalBludAllocation: 10000, // 2 * 5000
        studentEarnings: 140000,
        paymentMethod: 'bca_transfer',
        paymentStatus: 'verified',
        orderStatus: 'completed',
        createdAt: '2026-10-20T11:00:00Z',
        updatedAt: '2026-10-22T14:00:00Z',
        items: [
          {
            id: 1,
            productId: 2,
            productName: 'Baju Custom Heavy Cotton DTF/Bordir',
            basePriceSnapshot: 75000,
            unitPriceSnapshot: 75000,
            bludAllocationSnapshot: 5000,
            quantity: 2,
            subtotal: 150000,
            bludSubtotal: 10000,
            selectedOptions: [
              { optionId: 'size', optionName: 'Ukuran Kaos', valueId: 'l', valueLabel: 'Ukuran L', priceAdjustment: 0 },
              { optionId: 'color', optionName: 'Warna Kaos', valueId: 'black', valueLabel: 'Hitam Solid', priceAdjustment: 0 },
              { optionId: 'print_tech', optionName: 'Teknik Produksi', valueId: 'dtf_std', valueLabel: 'Sablon DTF High-Definition', priceAdjustment: 0 },
            ],
            notes: 'Cetak logo SMKN 46 Tech Fest di dada',
          },
        ],
      },
      {
        id: 2,
        orderNumber: 'BLUD-46-20261022-002',
        trackingToken: 'TRK-46DKV-C81K-02',
        departmentId: 2,
        departmentCode: 'DKV',
        studentId: 8,
        studentName: 'Citra Amelia',
        studentEmail: 'citra.dkv@belajar.id',
        studentNis: '22003',
        buyerName: 'Ibu Ratna Susanti',
        buyerPhone: '081399887766',
        buyerNotes: 'Kado wisuda adik, sertakan ucapan di box',
        buyerAddress: 'Rawamangun, Jakarta Timur',
        totalProductValue: 90000, // 2 mugs with gift box (37000 + 8000 + ...)
        totalBludAllocation: 10000,
        studentEarnings: 80000,
        paymentMethod: 'qris',
        paymentStatus: 'verified',
        orderStatus: 'processing',
        createdAt: '2026-10-22T09:30:00Z',
        updatedAt: '2026-10-23T10:15:00Z',
        items: [
          {
            id: 2,
            productId: 1,
            productName: 'Mug Custom Keramik SMKN 46',
            basePriceSnapshot: 25000,
            unitPriceSnapshot: 45000, // base 25000 + magic 12000 + box 8000
            bludAllocationSnapshot: 5000,
            quantity: 2,
            subtotal: 90000,
            bludSubtotal: 10000,
            selectedOptions: [
              { optionId: 'mug_type', optionName: 'Tipe Mug', valueId: 'magic_mug', valueLabel: 'Magic Mug Bunglon', priceAdjustment: 12000 },
              { optionId: 'packaging', optionName: 'Kemasan', valueId: 'box_hampers', valueLabel: 'Box Hampers Pita', priceAdjustment: 8000 },
            ],
          },
        ],
      },
      {
        id: 3,
        orderNumber: 'BLUD-46-20261024-003',
        trackingToken: 'TRK-46RPL-V33X-03',
        departmentId: 1,
        departmentCode: 'RPL',
        studentId: 7,
        studentName: 'Bima Satria',
        studentEmail: 'bima.rpl@belajar.id',
        studentNis: '22002',
        buyerName: 'Ferry Gunawan',
        buyerPhone: '081822334455',
        buyerNotes: 'T-shirt untuk panitia seminar',
        buyerAddress: 'Duren Sawit, Jakarta Timur',
        totalProductValue: 80000,
        totalBludAllocation: 5000,
        studentEarnings: 75000,
        paymentMethod: 'qris',
        paymentStatus: 'awaiting_verification', // Ready for kaprog RPL verification in demo!
        orderStatus: 'awaiting_confirmation',
        createdAt: '2026-10-24T14:20:00Z',
        updatedAt: '2026-10-24T14:35:00Z',
        items: [
          {
            id: 3,
            productId: 2,
            productName: 'Baju Custom Heavy Cotton DTF/Bordir',
            basePriceSnapshot: 75000,
            unitPriceSnapshot: 80000, // base 75000 + XL 5000
            bludAllocationSnapshot: 5000,
            quantity: 1,
            subtotal: 80000,
            bludSubtotal: 5000,
            selectedOptions: [
              { optionId: 'size', optionName: 'Ukuran Kaos', valueId: 'xl', valueLabel: 'Ukuran XL', priceAdjustment: 5000 },
              { optionId: 'color', optionName: 'Warna Kaos', valueId: 'navy', valueLabel: 'Deep Navy', priceAdjustment: 0 },
              { optionId: 'print_tech', optionName: 'Teknik Produksi', valueId: 'dtf_std', valueLabel: 'Sablon DTF High-Definition', priceAdjustment: 0 },
            ],
          },
        ],
      },
      {
        id: 4,
        orderNumber: 'BLUD-46-20261025-004',
        trackingToken: 'TRK-46BR-T99M-04',
        departmentId: 5,
        departmentCode: 'BR',
        studentId: 13,
        studentName: 'Indah Kusuma',
        studentEmail: 'indah.br@belajar.id',
        studentNis: '22008',
        buyerName: 'PT Mandiri Mitra Perkasa',
        buyerPhone: '081900112233',
        buyerNotes: 'Tumbler cinderamata onboarding karyawan',
        buyerAddress: 'Kuningan, Jakarta Selatan',
        totalProductValue: 165000, // 3 tumblers @ 55000 (45000 + 10000 2 sisi)
        totalBludAllocation: 15000, // 3 * 5000
        studentEarnings: 150000,
        paymentMethod: 'bca_transfer',
        paymentStatus: 'verified',
        orderStatus: 'ready_for_pickup',
        createdAt: '2026-10-25T10:00:00Z',
        updatedAt: '2026-10-25T16:30:00Z',
        items: [
          {
            id: 4,
            productId: 3,
            productName: 'Tumbler Stainless Vacuum Laser Grafir',
            basePriceSnapshot: 45000,
            unitPriceSnapshot: 55000,
            bludAllocationSnapshot: 5000,
            quantity: 3,
            subtotal: 165000,
            bludSubtotal: 15000,
            selectedOptions: [
              { optionId: 'finish_sides', optionName: 'Finishing Grafir Laser', valueId: 'two_sides', valueLabel: 'Laser Grafir 2 Sisi Bolak-Balik', priceAdjustment: 10000 },
              { optionId: 'tumbler_color', optionName: 'Warna Tumbler', valueId: 'matte_black', valueLabel: 'Matte Black Elegan', priceAdjustment: 0 },
            ],
          },
        ],
      },
    ];

    const catalogAuditLogs: CatalogAuditLog[] = [
      {
        id: 1,
        productId: 1,
        productName: 'Mug Custom Keramik SMKN 46',
        actorId: 2,
        actorName: 'Dewi Lestari, S.Sn (Kaprog DKV)',
        actorRole: 'kaprog',
        action: 'create',
        oldValue: {},
        newValue: { basePrice: 25000, optionsCount: 2 },
        createdAt: '2026-10-10T10:00:00Z',
      },
    ];

    const orderStatusHistory: OrderStatusHistory[] = [
      {
        id: 1,
        orderId: 1,
        fromStatus: 'awaiting_payment',
        toStatus: 'processing',
        actorName: 'System & Kaprog RPL',
        notes: 'Pembayaran terverifikasi otomatis sinkronisasi sistem',
        createdAt: '2026-10-20T11:05:00Z',
      },
      {
        id: 2,
        orderId: 1,
        fromStatus: 'processing',
        toStatus: 'completed',
        actorName: 'Budi Santoso, S.Kom (Kaprog RPL)',
        notes: 'Pesanan diambil langsung di Lab RPL',
        createdAt: '2026-10-22T14:00:00Z',
      },
    ];

    const paymentStatusHistory: PaymentStatusHistory[] = [
      {
        id: 1,
        orderId: 1,
        fromStatus: 'awaiting_verification',
        toStatus: 'verified',
        actorName: 'Budi Santoso, S.Kom (Kaprog RPL)',
        notes: 'Mutasi BCA masuk Rp150.000 cocok',
        createdAt: '2026-10-20T11:05:00Z',
      },
    ];

    return {
      departments,
      classes,
      users,
      products,
      orders,
      fileAttachments: [],
      catalogAuditLogs,
      orderStatusHistory,
      paymentStatusHistory,
      sessions: [],
    };
  }

  // --- Transactions & Isolation Helpers ---
  public async executeTransaction<T>(work: () => Promise<T> | T): Promise<T> {
    while (this.isProcessingTransaction) {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    this.isProcessingTransaction = true;
    try {
      const result = await work();
      this.save();
      return result;
    } finally {
      this.isProcessingTransaction = false;
    }
  }

  // --- Department & Class Getters ---
  public getDepartments(): Department[] {
    return this.state.departments;
  }

  public getClasses(departmentId?: number): SchoolClass[] {
    if (departmentId) {
      return this.state.classes.filter((c) => c.departmentId === departmentId);
    }
    return this.state.classes;
  }

  // --- User & Auth Methods ---
  public getUserByEmail(email: string) {
    return this.state.users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase()
    );
  }

  public getUserById(id: number) {
    return this.state.users.find((u) => u.id === id);
  }

  public getStudentsByDepartment(departmentId: number) {
    return this.state.users.filter(
      (u) => u.role === 'siswa' && u.departmentId === departmentId
    );
  }

  public createStudent(data: {
    name: string;
    email: string;
    nis: string;
    departmentId: number;
    departmentCode: any;
    classId: number;
    className: string;
  }): User {
    // Validate email domain @belajar.id
    if (!data.email.endsWith('@belajar.id')) {
      throw new Error('Email siswa wajib menggunakan domain resmi @belajar.id');
    }
    // Check uniqueness
    if (this.getUserByEmail(data.email)) {
      throw new Error(`Email ${data.email} sudah terdaftar dalam sistem`);
    }
    if (this.state.users.some((u) => u.nis === data.nis)) {
      throw new Error(`NIS ${data.nis} sudah terdaftar pada siswa lain`);
    }

    const salt = bcrypt.genSaltSync(10);
    const newId = Math.max(...this.state.users.map((u) => u.id), 0) + 1;

    const newUser: User & { passwordHash: string } = {
      id: newId,
      name: data.name,
      email: data.email,
      nis: data.nis,
      passwordHash: bcrypt.hashSync(data.nis, salt), // initial password is NIS
      role: 'siswa',
      departmentId: data.departmentId,
      departmentCode: data.departmentCode,
      classId: data.classId,
      className: data.className,
      isActive: true,
      mustChangePassword: true,
      createdAt: new Date().toISOString(),
    };

    this.state.users.push(newUser);
    this.save();
    return newUser;
  }

  public updateStudent(
    studentId: number,
    data: { name?: string; classId?: number; className?: string; isActive?: boolean }
  ): User {
    const student = this.getUserById(studentId);
    if (!student || student.role !== 'siswa') {
      throw new Error('Data siswa tidak ditemukan');
    }
    if (data.name !== undefined) student.name = data.name;
    if (data.classId !== undefined) student.classId = data.classId;
    if (data.className !== undefined) student.className = data.className;
    if (data.isActive !== undefined) student.isActive = data.isActive;

    this.save();
    return student;
  }

  public changeUserPassword(userId: number, newPasswordPlain: string): void {
    const user = this.getUserById(userId);
    if (!user) throw new Error('Pengguna tidak ditemukan');
    if (newPasswordPlain.length < 6) {
      throw new Error('Password baru minimal 6 karakter');
    }
    const salt = bcrypt.genSaltSync(10);
    user.passwordHash = bcrypt.hashSync(newPasswordPlain, salt);
    user.mustChangePassword = false;
    this.save();
  }

  public createSession(userId: number): string {
    const token = 'blud_' + crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    this.state.sessions.push({ token, userId, expiresAt });
    this.save();
    return token;
  }

  public getSessionUser(token: string): User | null {
    const session = this.state.sessions.find((s) => s.token === token);
    if (!session) return null;
    if (new Date(session.expiresAt) < new Date()) {
      // Expired
      this.state.sessions = this.state.sessions.filter((s) => s.token !== token);
      this.save();
      return null;
    }
    const user = this.getUserById(session.userId);
    return user || null;
  }

  public deleteSession(token: string): void {
    this.state.sessions = this.state.sessions.filter((s) => s.token !== token);
    this.save();
  }

  // --- Product Methods ---
  public getProducts(): Product[] {
    return this.state.products;
  }

  public getProductById(id: number): Product | null {
    return this.state.products.find((p) => p.id === id) || null;
  }

  public updateProduct(
    productId: number,
    actor: User,
    updates: { basePrice?: number; isActive?: boolean; options?: any[]; description?: string }
  ): Product {
    const product = this.getProductById(productId);
    if (!product) throw new Error('Produk tidak ditemukan');

    const oldValue = {
      basePrice: product.basePrice,
      isActive: product.isActive,
      options: JSON.parse(JSON.stringify(product.options)),
      description: product.description,
    };

    if (updates.basePrice !== undefined) {
      if (updates.basePrice < 0) throw new Error('Harga dasar tidak boleh negatif');
      product.basePrice = updates.basePrice;
    }
    if (updates.isActive !== undefined) {
      product.isActive = updates.isActive;
    }
    if (updates.description !== undefined) {
      product.description = updates.description;
    }
    if (updates.options !== undefined) {
      product.options = updates.options;
    }
    product.updatedAt = new Date().toISOString();

    // Create Audit Log
    const newLogId = Math.max(...this.state.catalogAuditLogs.map((l) => l.id), 0) + 1;
    this.state.catalogAuditLogs.unshift({
      id: newLogId,
      productId: product.id,
      productName: product.name,
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'update_price',
      oldValue,
      newValue: updates,
      createdAt: new Date().toISOString(),
    });

    this.save();
    return product;
  }

  public getAuditLogs(): CatalogAuditLog[] {
    return this.state.catalogAuditLogs;
  }

  // --- Order Methods ---
  public getOrders(departmentId?: number, studentId?: number): Order[] {
    let result = this.state.orders;
    if (departmentId !== undefined) {
      result = result.filter((o) => o.departmentId === departmentId);
    }
    if (studentId !== undefined) {
      result = result.filter((o) => o.studentId === studentId);
    }
    return result;
  }

  public getOrderById(id: number): Order | null {
    return this.state.orders.find((o) => o.id === id) || null;
  }

  public getOrderByTrackingToken(token: string): Order | null {
    return this.state.orders.find((o) => o.trackingToken === token) || null;
  }

  public createOrder(data: {
    studentId: number;
    departmentId: number;
    departmentCode: any;
    buyerName: string;
    buyerPhone: string;
    buyerNotes?: string;
    buyerAddress?: string;
    paymentMethod: 'qris' | 'bca_transfer';
    items: OrderItemSnapshot[];
  }): Order {
    const student = this.getUserById(data.studentId);
    if (!student || !student.isActive) {
      throw new Error('Siswa penanggung jawab tidak valid atau sedang nonaktif');
    }

    const totals = calculateOrderTotals(
      data.items.map((i) => ({ subtotal: i.subtotal, quantity: i.quantity }))
    );

    const newId = Math.max(...this.state.orders.map((o) => o.id), 0) + 1;
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const orderNumber = `BLUD-46-${dateStr}-${String(newId).padStart(3, '0')}`;
    const trackingToken = `TRK-46${data.departmentCode}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    const order: Order = {
      id: newId,
      orderNumber,
      trackingToken,
      departmentId: data.departmentId,
      departmentCode: data.departmentCode,
      studentId: student.id,
      studentName: student.name,
      studentEmail: student.email,
      studentNis: student.nis,
      buyerName: data.buyerName,
      buyerPhone: data.buyerPhone,
      buyerNotes: data.buyerNotes,
      buyerAddress: data.buyerAddress,
      totalProductValue: totals.totalProductValue,
      totalBludAllocation: totals.totalBludAllocation,
      studentEarnings: totals.studentEarnings,
      paymentMethod: data.paymentMethod,
      paymentStatus: 'awaiting_payment',
      orderStatus: 'awaiting_payment',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: data.items,
    };

    this.state.orders.unshift(order);

    // Initial Status Histories
    this.state.orderStatusHistory.unshift({
      id: this.state.orderStatusHistory.length + 1,
      orderId: order.id,
      fromStatus: 'awaiting_payment',
      toStatus: 'awaiting_payment',
      actorName: 'Pembeli (Checkout)',
      notes: 'Pesanan baru dibuat menunggu bukti pembayaran',
      createdAt: new Date().toISOString(),
    });

    this.save();
    return order;
  }

  public attachPaymentProof(orderId: number, fileId: number, fileUrl: string): Order {
    const order = this.getOrderById(orderId);
    if (!order) throw new Error('Pesanan tidak ditemukan');

    order.paymentProofFileId = fileId;
    order.paymentProofUrl = fileUrl;
    order.paymentStatus = 'awaiting_verification';
    order.orderStatus = 'awaiting_confirmation';
    order.paymentProofRejectedReason = undefined;
    order.updatedAt = new Date().toISOString();

    this.state.paymentStatusHistory.unshift({
      id: this.state.paymentStatusHistory.length + 1,
      orderId: order.id,
      fromStatus: 'awaiting_payment',
      toStatus: 'awaiting_verification',
      actorName: 'Pembeli',
      notes: 'Bukti pembayaran diunggah, menunggu verifikasi kaprog',
      createdAt: new Date().toISOString(),
    });

    this.save();
    return order;
  }

  public verifyPayment(
    orderId: number,
    actor: User,
    approved: boolean,
    rejectedReason?: string
  ): Order {
    const order = this.getOrderById(orderId);
    if (!order) throw new Error('Pesanan tidak ditemukan');

    if (actor.role !== 'kaprog' || actor.departmentId !== order.departmentId) {
      throw new Error('Anda tidak memiliki wewenang memverifikasi pembayaran pesanan jurusan ini');
    }

    if (order.paymentStatus !== 'awaiting_verification') {
      throw new Error('Hanya pembayaran berstatus menunggu verifikasi yang dapat diproses');
    }

    const prevPaymentStatus = order.paymentStatus;
    const prevOrderStatus = order.orderStatus;

    if (approved) {
      order.paymentStatus = 'verified';
      order.orderStatus = 'processing'; // verified payment moves order to processing
      order.paymentProofRejectedReason = undefined;
    } else {
      if (!rejectedReason || !rejectedReason.trim()) {
        throw new Error('Alasan penolakan wajib disertakan untuk transparansi pembeli');
      }
      order.paymentStatus = 'rejected';
      order.paymentProofRejectedReason = rejectedReason.trim();
    }

    order.updatedAt = new Date().toISOString();

    // History logs
    this.state.paymentStatusHistory.unshift({
      id: this.state.paymentStatusHistory.length + 1,
      orderId: order.id,
      fromStatus: prevPaymentStatus,
      toStatus: order.paymentStatus,
      actorName: actor.name,
      notes: approved ? 'Bukti pembayaran disetujui' : `Ditolak: ${rejectedReason}`,
      createdAt: new Date().toISOString(),
    });

    if (approved) {
      this.state.orderStatusHistory.unshift({
        id: this.state.orderStatusHistory.length + 1,
        orderId: order.id,
        fromStatus: prevOrderStatus,
        toStatus: 'processing',
        actorName: actor.name,
        notes: 'Status pesanan berubah ke proses produksi setelah verifikasi pembayaran sukses',
        createdAt: new Date().toISOString(),
      });
    }

    this.save();
    return order;
  }

  public processFullRefund(orderId: number, actor: User, reason: string): Order {
    const order = this.getOrderById(orderId);
    if (!order) throw new Error('Pesanan tidak ditemukan');

    if (actor.role !== 'kaprog' || actor.departmentId !== order.departmentId) {
      throw new Error('Hanya kaprog jurusan terkait yang berwenang memproses refund');
    }

    if (order.paymentStatus === 'refunded') {
      throw new Error('Pesanan ini sudah pernah direfund sebelumnya');
    }

    if (order.paymentStatus !== 'verified') {
      throw new Error('Refund hanya dapat diproses untuk pembayaran yang telah terverifikasi');
    }

    if (!reason || !reason.trim()) {
      throw new Error('Alasan pengembalian dana penuh wajib diisi');
    }

    const prevPaymentStatus = order.paymentStatus;
    const prevOrderStatus = order.orderStatus;

    order.paymentStatus = 'refunded';
    order.orderStatus = 'cancelled';
    order.refundReason = reason.trim();
    order.refundedAt = new Date().toISOString();
    order.refundedBy = actor.name;
    order.updatedAt = new Date().toISOString();

    this.state.paymentStatusHistory.unshift({
      id: this.state.paymentStatusHistory.length + 1,
      orderId: order.id,
      fromStatus: prevPaymentStatus,
      toStatus: 'refunded',
      actorName: actor.name,
      notes: `Full Refund diproses: ${reason.trim()}`,
      createdAt: new Date().toISOString(),
    });

    this.state.orderStatusHistory.unshift({
      id: this.state.orderStatusHistory.length + 1,
      orderId: order.id,
      fromStatus: prevOrderStatus,
      toStatus: 'cancelled',
      actorName: actor.name,
      notes: 'Pesanan dibatalkan karena refund penuh',
      createdAt: new Date().toISOString(),
    });

    this.save();
    return order;
  }

  public updateOrderStatus(
    orderId: number,
    actor: User,
    newStatus: OrderStatus,
    notes?: string
  ): Order {
    const order = this.getOrderById(orderId);
    if (!order) throw new Error('Pesanan tidak ditemukan');

    if (actor.role !== 'kaprog' || actor.departmentId !== order.departmentId) {
      throw new Error('Hanya kaprog jurusan terkait yang dapat mengubah status pesanan');
    }

    // Rule: Order CANNOT be moved to processing without verified payment
    if (newStatus === 'processing' && order.paymentStatus !== 'verified') {
      throw new Error('Pesanan tidak boleh diproses sebelum pembayaran diverifikasi');
    }

    const prevStatus = order.orderStatus;
    order.orderStatus = newStatus;
    order.updatedAt = new Date().toISOString();

    this.state.orderStatusHistory.unshift({
      id: this.state.orderStatusHistory.length + 1,
      orderId: order.id,
      fromStatus: prevStatus,
      toStatus: newStatus,
      actorName: actor.name,
      notes: notes || `Perubahan status pesanan ke ${newStatus}`,
      createdAt: new Date().toISOString(),
    });

    this.save();
    return order;
  }

  // --- Student Omzet Calculator ---
  public getStudentValidOmzet(studentId: number): number {
    const studentOrders = this.state.orders.filter(
      (o) => o.studentId === studentId && o.paymentStatus === 'verified'
    );
    return studentOrders.reduce((sum, o) => sum + o.totalProductValue, 0);
  }

  public getDepartmentStatistics(departmentId: number) {
    const deptOrders = this.state.orders.filter((o) => o.departmentId === departmentId);
    const verifiedOrders = deptOrders.filter((o) => o.paymentStatus === 'verified');
    const refundedOrders = deptOrders.filter((o) => o.paymentStatus === 'refunded');
    const pendingVerification = deptOrders.filter((o) => o.paymentStatus === 'awaiting_verification');

    const totalValidOmzet = verifiedOrders.reduce((sum, o) => sum + o.totalProductValue, 0);
    const totalBludAllocation = verifiedOrders.reduce((sum, o) => sum + o.totalBludAllocation, 0);
    const totalStudentShare = totalValidOmzet - totalBludAllocation;
    const totalRefundAmount = refundedOrders.reduce((sum, o) => sum + o.totalProductValue, 0);

    const students = this.getStudentsByDepartment(departmentId);
    const activeStudents = students.filter((s) => s.isActive);

    let targetAchieversCount = 0;
    const studentPerformance = students.map((s) => {
      const omzet = this.getStudentValidOmzet(s.id);
      if (omzet >= 150000) targetAchieversCount++;
      return {
        id: s.id,
        name: s.name,
        email: s.email,
        nis: s.nis,
        className: s.className,
        isActive: s.isActive,
        validOmzet: omzet,
        target: 150000,
        percentage: Math.min(100, Math.round((omzet / 150000) * 100)),
        isAchieved: omzet >= 150000,
      };
    });

    // Orders by status count
    const statusCounts: Record<OrderStatus, number> = {
      awaiting_payment: 0,
      awaiting_confirmation: 0,
      processing: 0,
      ready_for_pickup: 0,
      in_delivery: 0,
      completed: 0,
      cancelled: 0,
    };

    deptOrders.forEach((o) => {
      statusCounts[o.orderStatus] = (statusCounts[o.orderStatus] || 0) + 1;
    });

    return {
      totalValidOmzet,
      totalBludAllocation,
      totalStudentShare,
      totalRefundAmount,
      totalOrdersCount: deptOrders.length,
      pendingVerificationCount: pendingVerification.length,
      activeStudentsCount: activeStudents.length,
      targetAchieversCount,
      statusCounts,
      studentPerformance,
    };
  }

  // --- Files Methods ---
  public createFileRecord(data: {
    originalName: string;
    mimeType: string;
    sizeBytes: number;
    storagePath: string;
    fileCategory: 'design' | 'payment_proof';
    uploaderIdentifier: string;
    orderId?: number;
  }): FileAttachment {
    const newId = Math.max(...this.state.fileAttachments.map((f) => f.id), 0) + 1;
    const file: FileAttachment = {
      id: newId,
      ...data,
      createdAt: new Date().toISOString(),
    };
    this.state.fileAttachments.push(file);
    this.save();
    return file;
  }

  public getFileById(id: number): FileAttachment | null {
    return this.state.fileAttachments.find((f) => f.id === id) || null;
  }

  public getStatusHistories(orderId: number) {
    return {
      orderHistory: this.state.orderStatusHistory.filter((h) => h.orderId === orderId),
      paymentHistory: this.state.paymentStatusHistory.filter((h) => h.orderId === orderId),
    };
  }
}

export const db = new Database();
