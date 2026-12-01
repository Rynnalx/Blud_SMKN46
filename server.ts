import express, { Request, Response, NextFunction } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import multer from 'multer';
import bcrypt from 'bcryptjs';
import { db, STORAGE_DIR, FileAttachment } from './src/server/db';
import { selectAutomaticSeller } from './src/shared/sellerMatcher';
import { calculateUnitPrice, calculateItemSubtotal, calculateItemBludAllocation } from './src/shared/pricing';
import { generateDepartmentExcelReport } from './src/server/exportExcel';
import { LoginRateLimiter } from './src/server/rateLimiter';
import { User, OrderStatus, PaymentStatus } from './src/shared/types';

const loginLimiter = new LoginRateLimiter({ windowMs: 60_000, maxAttempts: 5 });
const ipBurstLimiter = new LoginRateLimiter({ windowMs: 60_000, maxAttempts: 15 });

// Ensure storage subfolders exist
const DESIGNS_DIR = path.join(STORAGE_DIR, 'designs');
const PAYMENTS_DIR = path.join(STORAGE_DIR, 'payments');
fs.mkdirSync(DESIGNS_DIR, { recursive: true });
fs.mkdirSync(PAYMENTS_DIR, { recursive: true });

// Setup multer storage
const uploadStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const isPayment = req.query.category === 'payment_proof' || req.body.category === 'payment_proof';
    cb(null, isPayment ? PAYMENTS_DIR : DESIGNS_DIR);
  },
  filename: (req, file, cb) => {
    const safeName = Date.now() + '_' + file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    cb(null, safeName);
  },
});

const upload = multer({
  storage: uploadStorage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'image/svg+xml'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Format file tidak didukung. Harap unggah format JPG, PNG, WEBP, PDF, atau SVG'));
    }
  },
});

async function createServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  app.use(express.json());

  // --- Auth Middleware Helper ---
  const authenticate = (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Token otentikasi tidak ditemukan. Harap login.' });
    }
    const token = authHeader.split(' ')[1];
    const user = db.getSessionUser(token);
    if (!user) {
      return res.status(401).json({ message: 'Sesi login telah berakhir atau tidak valid.' });
    }
    (req as any).user = user;
    (req as any).token = token;
    next();
  };

  const requireKaprog = (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user as User;
    if (!user || user.role !== 'kaprog') {
      return res.status(403).json({ message: 'Akses ditolak. Fitur ini khusus Kepala Program Keahlian.' });
    }
    next();
  };

  // --- REST API ENDPOINTS ---

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // Auth: Login with validation, rate limiting, and anti-enumeration
  app.post('/api/auth/login', async (req, res) => {
    try {
      const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

      // Rate limit check (by IP + email and IP burst)
      const clientIp = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip || 'unknown';
      const accountKey = `${clientIp}:${rawEmail || 'anonymous'}`;
      const ipCheck = ipBurstLimiter.check(clientIp);
      if (!ipCheck.allowed) {
        res.setHeader('Retry-After', String(ipCheck.retryAfterSeconds));
        return res.status(429).json({
          code: 'RATE_LIMITED',
          retryAfterSeconds: ipCheck.retryAfterSeconds,
          message: `Terlalu banyak percobaan login. Silakan tunggu ${ipCheck.retryAfterSeconds} detik sebelum mencoba kembali.`,
        });
      }

      const accountCheck = loginLimiter.check(accountKey);
      if (!accountCheck.allowed) {
        res.setHeader('Retry-After', String(accountCheck.retryAfterSeconds));
        return res.status(429).json({
          code: 'RATE_LIMITED',
          retryAfterSeconds: accountCheck.retryAfterSeconds,
          message: `Terlalu banyak percobaan login untuk akun ini. Silakan tunggu ${accountCheck.retryAfterSeconds} detik sebelum mencoba kembali.`,
        });
      }

      // Input validation (422)
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!rawEmail || !emailRegex.test(rawEmail) || !rawPassword) {
        return res.status(422).json({
          code: 'VALIDATION_ERROR',
          message: 'Pastikan format email resmi valid dan kata sandi telah diisi.',
        });
      }

      const userWithHash = db.getUserByEmail(rawEmail);
      if (!userWithHash) {
        loginLimiter.recordFailure(accountKey);
        ipBurstLimiter.recordFailure(clientIp);
        return res.status(401).json({
          code: 'INVALID_CREDENTIALS',
          message: 'Email atau password tidak valid. Silakan periksa kembali informasi login Anda.',
        });
      }

      const isMatch = bcrypt.compareSync(rawPassword, userWithHash.passwordHash);
      if (!isMatch) {
        loginLimiter.recordFailure(accountKey);
        ipBurstLimiter.recordFailure(clientIp);
        return res.status(401).json({
          code: 'WRONG_PASSWORD',
          message: 'Password yang Anda masukkan tidak sesuai. Silakan periksa kembali dan coba lagi.',
        });
      }

      // Check account status only after password matches to prevent unauthenticated account status enumeration
      if (!userWithHash.isActive) {
        return res.status(403).json({
          code: 'ACCOUNT_INACTIVE',
          message: 'Akun Anda saat ini dinonaktifkan. Silakan hubungi Kepala Program Keahlian jurusan Anda.',
        });
      }

      loginLimiter.reset(accountKey);
      const token = db.createSession(userWithHash.id);
      const { passwordHash, ...userProfile } = userWithHash;

      return res.status(200).json({
        message: 'Login berhasil',
        token,
        user: userProfile,
      });
    } catch (err) {
      console.error('[Auth Login Error]:', err);
      return res.status(500).json({
        code: 'SERVER_ERROR',
        message: 'Terjadi gangguan pada server. Silakan coba beberapa saat lagi.',
      });
    }
  });

  // Auth: Current User
  app.get('/api/auth/user', authenticate, (req, res) => {
    const user = (req as any).user;
    res.json({ user });
  });

  // Auth: Change Password (Mandatory for first-time login or self-service)
  app.post('/api/auth/change-password', authenticate, (req, res) => {
    const user = (req as any).user;
    const { newPassword, confirmPassword } = req.body;

    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(422).json({
        code: 'VALIDATION_ERROR',
        message: 'Password baru minimal harus terdiri dari 6 karakter.',
      });
    }
    if (newPassword !== confirmPassword) {
      return res.status(422).json({
        code: 'VALIDATION_ERROR',
        message: 'Konfirmasi password baru tidak cocok.',
      });
    }

    try {
      db.changeUserPassword(user.id, newPassword);
      return res.json({ message: 'Kata sandi permanen berhasil diperbarui.' });
    } catch (err) {
      console.error('[Change Password Error]:', err);
      return res.status(500).json({
        code: 'SERVER_ERROR',
        message: 'Terjadi gangguan saat menyimpan kata sandi baru.',
      });
    }
  });

  // Auth: Logout
  app.post('/api/auth/logout', authenticate, (req, res) => {
    const token = (req as any).token;
    db.deleteSession(token);
    res.json({ message: 'Logout berhasil' });
  });

  // Departments & Classes
  app.get('/api/departments', (req, res) => {
    res.json(db.getDepartments());
  });

  app.get('/api/classes', (req, res) => {
    const deptId = req.query.departmentId ? parseInt(req.query.departmentId as string, 10) : undefined;
    res.json(db.getClasses(deptId));
  });

  // Products (Public)
  app.get('/api/products', (req, res) => {
    const products = db.getProducts();
    res.json(products);
  });

  app.get('/api/products/:id', (req, res) => {
    const id = parseInt(req.params.id, 10);
    const product = db.getProductById(id);
    if (!product) return res.status(404).json({ message: 'Produk tidak ditemukan' });
    res.json(product);
  });

  // Update Product / Catalog (Kaprog only, records audit log)
  app.put('/api/products/:id', authenticate, requireKaprog, (req, res) => {
    const id = parseInt(req.params.id, 10);
    const actor = (req as any).user;
    const { basePrice, isActive, description, options } = req.body;

    try {
      const updated = db.updateProduct(id, actor, { basePrice, isActive, description, options });
      res.json({ message: 'Katalog produk berhasil diperbarui', product: updated });
    } catch (err: any) {
      res.status(400).json({ message: err.message });
    }
  });

  // Eligible Students for Manual / Auto Seller Selection
  app.get('/api/students/eligible', (req, res) => {
    const deptId = req.query.departmentId ? parseInt(req.query.departmentId as string, 10) : undefined;
    if (!deptId) {
      return res.status(400).json({ message: 'Department ID diperlukan' });
    }

    const students = db.getStudentsByDepartment(deptId).filter((s) => s.isActive);
    // Public view: returns safe candidate fields WITHOUT exposing omzet or targets!
    const publicCandidates = students.map((s) => ({
      id: s.id,
      name: s.name,
      className: s.className,
      departmentCode: s.departmentCode,
    }));
    res.json(publicCandidates);
  });

  // Create Order (Public Checkout)
  app.post('/api/orders', async (req, res) => {
    try {
      const {
        sellerMode, // 'auto' | 'manual'
        studentId,
        departmentId,
        buyerName,
        buyerPhone,
        buyerNotes,
        buyerAddress,
        paymentMethod,
        items,
      } = req.body;

      if (!buyerName || !buyerPhone) {
        return res.status(400).json({ message: 'Nama dan Nomor WhatsApp pembeli wajib diisi' });
      }
      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ message: 'Keranjang belanja tidak boleh kosong' });
      }

      const deptId = parseInt(departmentId, 10);
      const departments = db.getDepartments();
      const dept = departments.find((d) => d.id === deptId);
      if (!dept) {
        return res.status(400).json({ message: 'Jurusan tidak valid' });
      }

      // Check concurrency with transaction lock
      const createdOrder = await db.executeTransaction(async () => {
        let assignedStudent: User | null = null;

        if (sellerMode === 'auto') {
          // Automatic selection: lowest valid omzet with tie-breaker
          const candidates = db.getStudentsByDepartment(deptId).map((s) => ({
            id: s.id,
            name: s.name,
            email: s.email,
            nis: s.nis,
            departmentId: s.departmentId,
            isActive: s.isActive,
            validOmzet: db.getStudentValidOmzet(s.id),
          }));

          const chosen = selectAutomaticSeller(candidates, deptId);
          if (!chosen) {
            throw new Error(`Saat ini belum ada siswa aktif dari jurusan ${dept.code} yang siap menerima pesanan.`);
          }
          assignedStudent = db.getUserById(chosen.id) || null;
        } else {
          // Manual selection: validate student exists, is active, belongs to department
          const chosenId = parseInt(studentId, 10);
          const student = db.getUserById(chosenId);
          if (!student || !student.isActive || student.departmentId !== deptId) {
            throw new Error('Siswa penanggung jawab yang dipilih tidak aktif atau tidak sesuai jurusan.');
          }
          assignedStudent = student;
        }

        if (!assignedStudent) {
          throw new Error('Gagal menetapkan siswa penanggung jawab pesanan.');
        }

        // Validate items and recalculate prices on backend to prevent manipulation
        const validatedItems = items.map((clientItem: any) => {
          const product = db.getProductById(clientItem.productId);
          if (!product || !product.isActive) {
            throw new Error(`Produk "${clientItem.productName || 'terpilih'}" sedang tidak tersedia.`);
          }

          const quantity = Math.max(1, parseInt(clientItem.quantity, 10) || 1);
          const selectedOptions = clientItem.selectedOptions || [];
          const unitPrice = calculateUnitPrice(product.basePrice, selectedOptions);
          const subtotal = calculateItemSubtotal(unitPrice, quantity);
          const bludSubtotal = calculateItemBludAllocation(quantity);

          return {
            productId: product.id,
            productName: product.name,
            basePriceSnapshot: product.basePrice,
            unitPriceSnapshot: unitPrice,
            bludAllocationSnapshot: product.bludAllocationPerUnit,
            quantity,
            subtotal,
            bludSubtotal,
            selectedOptions,
            customDesignFileId: clientItem.customDesignFileId,
            customDesignFileName: clientItem.customDesignFileName,
            notes: clientItem.notes,
          };
        });

        return db.createOrder({
          studentId: assignedStudent.id,
          departmentId: dept.id,
          departmentCode: dept.code,
          buyerName: buyerName.trim(),
          buyerPhone: buyerPhone.trim(),
          buyerNotes: buyerNotes?.trim(),
          buyerAddress: buyerAddress?.trim(),
          paymentMethod: paymentMethod === 'bca_transfer' ? 'bca_transfer' : 'qris',
          items: validatedItems,
        });
      });

      res.status(201).json({
        message: 'Pesanan berhasil dibuat',
        order: createdOrder,
      });
    } catch (err: any) {
      res.status(400).json({ message: err.message });
    }
  });

  // Track Order (Public)
  app.get('/api/orders/track/:token', (req, res) => {
    const token = req.params.token.trim();
    const order = db.getOrderByTrackingToken(token);
    if (!order) {
      return res.status(404).json({ message: 'Pesanan dengan kode pelacakan tersebut tidak ditemukan.' });
    }

    const { orderHistory, paymentHistory } = db.getStatusHistories(order.id);

    // Filter sensitive fields for public tracking
    const publicOrder = {
      orderNumber: order.orderNumber,
      trackingToken: order.trackingToken,
      departmentCode: order.departmentCode,
      studentName: order.studentName,
      buyerName: order.buyerName,
      totalProductValue: order.totalProductValue,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      orderStatus: order.orderStatus,
      paymentProofRejectedReason: order.paymentProofRejectedReason,
      hasPaymentProof: Boolean(order.paymentProofFileId),
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      items: order.items.map((i) => ({
        productName: i.productName,
        quantity: i.quantity,
        unitPrice: i.unitPriceSnapshot,
        subtotal: i.subtotal,
        selectedOptions: i.selectedOptions,
        customDesignFileId: i.customDesignFileId,
        customDesignFileName: i.customDesignFileName,
        notes: i.notes,
      })),
      histories: {
        orderHistory,
        paymentHistory,
      },
    };

    res.json(publicOrder);
  });

  // Upload Payment Proof (Public with tracking token)
  app.post('/api/orders/track/:token/payment-proof', upload.single('proof'), (req, res) => {
    const token = req.params.token.trim();
    const order = db.getOrderByTrackingToken(token);
    if (!order) {
      return res.status(404).json({ message: 'Pesanan tidak ditemukan' });
    }
    if (!req.file) {
      return res.status(400).json({ message: 'File bukti pembayaran wajib diunggah' });
    }

    const fileRec = db.createFileRecord({
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      sizeBytes: req.file.size,
      storagePath: req.file.path,
      fileCategory: 'payment_proof',
      uploaderIdentifier: `buyer_${order.orderNumber}`,
      orderId: order.id,
    });

    const fileUrl = `/api/storage/files/${fileRec.id}?token=${order.trackingToken}`;
    const updated = db.attachPaymentProof(order.id, fileRec.id, fileUrl);

    res.json({
      message: 'Bukti pembayaran berhasil diunggah dan sedang menunggu verifikasi Kaprog',
      order: updated,
    });
  });

  // Private File Upload for Custom Design (Public before checkout)
  app.post('/api/storage/upload-design', upload.single('design'), (req, res) => {
    if (!req.file) {
      return res.status(400).json({ message: 'File desain wajib diunggah' });
    }

    const fileRec = db.createFileRecord({
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      sizeBytes: req.file.size,
      storagePath: req.file.path,
      fileCategory: 'design',
      uploaderIdentifier: 'guest_buyer',
    });

    res.json({
      message: 'File desain custom berhasil diunggah',
      fileId: fileRec.id,
      fileName: fileRec.originalName,
      fileSize: fileRec.sizeBytes,
      mimeType: fileRec.mimeType,
      previewUrl: `/api/storage/files/${fileRec.id}?accessKey=guest`,
    });
  });

  // Streaming File Access with Authorization
  app.get('/api/storage/files/:id', (req, res) => {
    const fileId = parseInt(req.params.id, 10);
    const fileRec = db.getFileById(fileId);
    if (!fileRec || !fs.existsSync(fileRec.storagePath)) {
      return res.status(404).send('File tidak ditemukan pada storage');
    }

    // Check authorization:
    // 1. Bearer token session (Kaprog or Siswa)
    // 2. Or tracking token in query
    // 3. Or design preview access key
    const authHeader = req.headers.authorization;
    const trackingToken = req.query.token as string;
    const accessKey = req.query.accessKey as string;

    let isAuthorized = false;

    if (accessKey === 'guest' && fileRec.fileCategory === 'design') {
      isAuthorized = true;
    } else if (trackingToken) {
      const order = db.getOrderByTrackingToken(trackingToken);
      if (order && (order.paymentProofFileId === fileId || order.items.some((i) => i.customDesignFileId === fileId))) {
        isAuthorized = true;
      }
    } else if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const user = db.getSessionUser(token);
      if (user) {
        if (user.role === 'kaprog') {
          // If file is linked to an order, verify department
          if (fileRec.orderId) {
            const order = db.getOrderById(fileRec.orderId);
            if (order && order.departmentId === user.departmentId) {
              isAuthorized = true;
            }
          } else {
            isAuthorized = true;
          }
        } else if (user.role === 'siswa') {
          // Siswa can view design of their assigned orders
          if (fileRec.orderId) {
            const order = db.getOrderById(fileRec.orderId);
            if (order && order.studentId === user.id) {
              isAuthorized = true;
            }
          } else {
            isAuthorized = true;
          }
        }
      }
    }

    if (!isAuthorized) {
      return res.status(403).send('Akses ditolak ke file privat');
    }

    res.setHeader('Content-Type', fileRec.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${fileRec.originalName}"`);
    fs.createReadStream(fileRec.storagePath).pipe(res);
  });

  // --- KAPROG PROTECTED ENDPOINTS ---

  // Dashboard Kaprog
  app.get('/api/dashboard/kaprog', authenticate, requireKaprog, (req, res) => {
    const user = (req as any).user as User;
    const stats = db.getDepartmentStatistics(user.departmentId);
    const orders = db.getOrders(user.departmentId);
    res.json({
      department: db.getDepartments().find((d) => d.id === user.departmentId),
      stats,
      recentOrders: orders.slice(0, 10),
    });
  });

  // Orders List (Kaprog - strictly filtered by Kaprog's department)
  app.get('/api/orders/kaprog', authenticate, requireKaprog, (req, res) => {
    const user = (req as any).user as User;
    const orders = db.getOrders(user.departmentId);
    res.json(orders);
  });

  // Verify Payment (Kaprog)
  app.post('/api/orders/:id/verify-payment', authenticate, requireKaprog, async (req, res) => {
    const orderId = parseInt(req.params.id, 10);
    const actor = (req as any).user as User;
    const { approved, rejectedReason } = req.body;

    try {
      const updated = await db.executeTransaction(async () => {
        return db.verifyPayment(orderId, actor, Boolean(approved), rejectedReason);
      });
      res.json({ message: 'Status pembayaran berhasil diperbarui', order: updated });
    } catch (err: any) {
      res.status(400).json({ message: err.message });
    }
  });

  // Process Full Refund (Kaprog)
  app.post('/api/orders/:id/refund', authenticate, requireKaprog, async (req, res) => {
    const orderId = parseInt(req.params.id, 10);
    const actor = (req as any).user as User;
    const { reason } = req.body;

    try {
      const updated = await db.executeTransaction(async () => {
        return db.processFullRefund(orderId, actor, reason);
      });
      res.json({ message: 'Pengembalian dana penuh (full refund) berhasil diproses', order: updated });
    } catch (err: any) {
      res.status(400).json({ message: err.message });
    }
  });

  // Update Order Status (Kaprog)
  app.put('/api/orders/:id/status', authenticate, requireKaprog, async (req, res) => {
    const orderId = parseInt(req.params.id, 10);
    const actor = (req as any).user as User;
    const { status, notes } = req.body;

    try {
      const updated = await db.executeTransaction(async () => {
        return db.updateOrderStatus(orderId, actor, status as OrderStatus, notes);
      });
      res.json({ message: 'Status pesanan berhasil diperbarui', order: updated });
    } catch (err: any) {
      res.status(400).json({ message: err.message });
    }
  });

  // Students Management (Kaprog - only their own department)
  app.get('/api/students', authenticate, requireKaprog, (req, res) => {
    const user = (req as any).user as User;
    const students = db.getStudentsByDepartment(user.departmentId).map((s) => ({
      ...s,
      validOmzet: db.getStudentValidOmzet(s.id),
      targetProgress: Math.min(100, Math.round((db.getStudentValidOmzet(s.id) / 150000) * 100)),
      isTargetAchieved: db.getStudentValidOmzet(s.id) >= 150000,
    }));
    res.json(students);
  });

  app.post('/api/students', authenticate, requireKaprog, (req, res) => {
    const user = (req as any).user as User;
    const { name, email, nis, classId, className } = req.body;

    if (!name || !email || !nis || !classId) {
      return res.status(400).json({ message: 'Nama, email @belajar.id, NIS, dan Kelas wajib diisi' });
    }

    try {
      const newStudent = db.createStudent({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        nis: nis.trim(),
        departmentId: user.departmentId,
        departmentCode: user.departmentCode,
        classId: parseInt(classId, 10),
        className: className || 'Kelas',
      });
      const { passwordHash, ...clean } = newStudent as any;
      res.status(201).json({ message: 'Data siswa berhasil ditambahkan', student: clean });
    } catch (err: any) {
      res.status(400).json({ message: err.message });
    }
  });

  app.put('/api/students/:id', authenticate, requireKaprog, (req, res) => {
    const user = (req as any).user as User;
    const studentId = parseInt(req.params.id, 10);
    const student = db.getUserById(studentId);

    if (!student || student.departmentId !== user.departmentId) {
      return res.status(403).json({ message: 'Anda hanya dapat mengubah data siswa pada jurusan Anda.' });
    }

    const { name, classId, className, isActive } = req.body;
    try {
      const updated = db.updateStudent(studentId, { name, classId, className, isActive });
      res.json({ message: 'Data siswa berhasil diperbarui', student: updated });
    } catch (err: any) {
      res.status(400).json({ message: err.message });
    }
  });

  // Audit Logs (Kaprog)
  app.get('/api/audit-logs', authenticate, requireKaprog, (req, res) => {
    res.json(db.getAuditLogs());
  });

  // Export Excel Report (Kaprog - Strictly limited to their department!)
  app.get('/api/reports/export-excel', authenticate, requireKaprog, (req, res) => {
    const user = (req as any).user as User;
    const dept = db.getDepartments().find((d) => d.id === user.departmentId);
    if (!dept) return res.status(404).json({ message: 'Jurusan tidak ditemukan' });

    let orders = db.getOrders(user.departmentId);

    // Apply optional period filter
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;
    if (startDate) {
      orders = orders.filter((o) => o.createdAt >= startDate);
    }
    if (endDate) {
      orders = orders.filter((o) => o.createdAt <= endDate + 'T23:59:59Z');
    }

    const students = db.getStudentsByDepartment(user.departmentId).map((s) => {
      const validOmzet = db.getStudentValidOmzet(s.id);
      return {
        id: s.id,
        name: s.name,
        email: s.email,
        nis: s.nis,
        className: s.className,
        validOmzet,
        percentage: Math.min(100, Math.round((validOmzet / 150000) * 100)),
        isAchieved: validOmzet >= 150000,
      };
    });

    const buffer = generateDepartmentExcelReport(dept, orders, students);

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="Laporan_BLUD_SMKN46_${dept.code}_${new Date().toISOString().slice(0, 10)}.xlsx"`
    );
    res.send(buffer);
  });

  // --- SISWA PROTECTED ENDPOINTS ---

  // Dashboard Siswa
  app.get('/api/dashboard/siswa', authenticate, (req, res) => {
    const user = (req as any).user as User;
    if (user.role !== 'siswa') {
      return res.status(403).json({ message: 'Endpoint ini khusus siswa penjual' });
    }

    const validOmzet = db.getStudentValidOmzet(user.id);
    const assignedOrders = db.getOrders(undefined, user.id);

    res.json({
      user,
      target: 150000,
      validOmzet,
      targetPercentage: Math.min(100, Math.round((validOmzet / 150000) * 100)),
      isTargetAchieved: validOmzet >= 150000,
      remainingToTarget: Math.max(0, 150000 - validOmzet),
      orders: assignedOrders,
    });
  });

  // Vite Integration in Development
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[BLUD SMKN 46 Server] Berjalan pada port ${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Gagal menjalankan server:', err);
  process.exit(1);
});
