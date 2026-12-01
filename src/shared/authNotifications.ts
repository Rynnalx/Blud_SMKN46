import { User } from './types';

export type AuthNotificationType = 'success' | 'error' | 'warning' | 'info';
export type AuthNotificationVariant = 'modal' | 'toast';

export interface AuthNotificationPayload {
  id: string;
  type: AuthNotificationType;
  variant: AuthNotificationVariant;
  title: string;
  message: string;
  subtext?: string;
  actionLabel?: string;
  durationMs: number; // 0 = requires manual close or external timer
  clearPassword?: boolean;
  focusTarget?: 'email' | 'password';
}

export interface AuthErrorInput {
  status?: number;
  code?: string;
  message?: string;
  retryAfterSeconds?: number;
  isNetworkError?: boolean;
}

const INTERNAL_LEAK_PATTERNS = [
  /select\s+.*\s+from/i,
  /insert\s+into/i,
  /update\s+.*\s+set/i,
  /delete\s+from/i,
  /stack/i,
  /at\s+[\w.]+\s+\(/i,
  /ECONNREFUSED/i,
  /postgres/i,
  /prisma/i,
  /eloquent/i,
  /syntaxerror/i,
  /typeerror/i,
];

export function sanitizePublicErrorMessage(rawMessage?: string): string {
  if (!rawMessage || typeof rawMessage !== 'string') {
    return 'Terjadi kesalahan saat memproses permintaan Anda. Silakan coba lagi.';
  }
  const trimmed = rawMessage.trim();
  if (!trimmed) {
    return 'Terjadi kesalahan saat memproses permintaan Anda. Silakan coba lagi.';
  }
  for (const pattern of INTERNAL_LEAK_PATTERNS) {
    if (pattern.test(trimmed)) {
      return 'Terjadi gangguan pada server. Silakan coba beberapa saat lagi.';
    }
  }
  return trimmed;
}

export function getDashboardLabelForRole(role: User['role']): string {
  return role === 'kaprog' ? 'Dashboard Kaprog' : 'Dashboard Siswa';
}

export function mapLoginSuccessNotification(
  user: Pick<User, 'name' | 'role' | 'mustChangePassword'>
): AuthNotificationPayload {
  const id = `auth_success_${Date.now()}`;

  if (user.mustChangePassword) {
    return {
      id,
      type: 'info',
      variant: 'toast',
      title: 'Wajib Ganti Kata Sandi Awal',
      message: `Selamat datang, ${user.name}. Kata sandi awal harus diganti sebelum Anda dapat menggunakan fitur sistem BLUD SMK Negeri 46.`,
      durationMs: 6500,
    };
  }

  const dashboardLabel = getDashboardLabelForRole(user.role);

  return {
    id,
    type: 'success',
    variant: 'modal',
    title: 'Login Berhasil!',
    message: `Selamat datang kembali, ${user.name}. Anda berhasil masuk ke sistem BLUD SMK Negeri 46.`,
    subtext: `Anda akan diarahkan secara otomatis ke ${dashboardLabel}...`,
    actionLabel: `Buka ${dashboardLabel}`,
    durationMs: 0,
  };
}

export function mapAuthErrorToNotification(
  err: AuthErrorInput
): AuthNotificationPayload {
  const id = `auth_err_${Date.now()}`;
  const status = err.status ?? 0;

  // Network / Offline / Gateway unreachable
  if (err.isNetworkError || status === 0 || status === 502 || status === 503 || status === 504) {
    return {
      id,
      type: 'error',
      variant: 'modal',
      title: 'Gagal Terhubung ke Server',
      message: 'Terjadi gangguan saat menghubungkan ke server. Silakan coba beberapa saat lagi.',
      actionLabel: 'Coba Lagi',
      durationMs: 0,
      clearPassword: false,
      focusTarget: 'password',
    };
  }

  // Rate limiting (HTTP 429)
  if (status === 429) {
    const waitInfo = err.retryAfterSeconds
      ? `Silakan tunggu ${err.retryAfterSeconds} detik sebelum mencoba kembali.`
      : 'Silakan tunggu beberapa saat sebelum mencoba kembali.';
    return {
      id,
      type: 'warning',
      variant: 'modal',
      title: 'Terlalu Banyak Percobaan Login',
      message: `Percobaan login melebihi batas keamanan. ${waitInfo}`,
      actionLabel: 'Mengerti',
      durationMs: 0,
      clearPassword: true,
      focusTarget: 'password',
    };
  }

  // Validation error (HTTP 422 / 400)
  if (status === 422 || status === 400) {
    return {
      id,
      type: 'warning',
      variant: 'modal',
      title: 'Data Login Tidak Valid',
      message: sanitizePublicErrorMessage(
        err.message || 'Pastikan format email benar dan kata sandi telah diisi.'
      ),
      actionLabel: 'Perbaiki Input',
      durationMs: 0,
      clearPassword: false,
      focusTarget: 'email',
    };
  }

  // Account disabled or forbidden (HTTP 403)
  if (status === 403) {
    return {
      id,
      type: 'error',
      variant: 'modal',
      title: 'Akses Akun Dinonaktifkan',
      message: sanitizePublicErrorMessage(
        err.message || 'Akun ini sedang dinonaktifkan atau tidak memiliki akses. Hubungi Kaprog jurusan Anda.'
      ),
      actionLabel: 'Tutup',
      durationMs: 0,
      clearPassword: true,
      focusTarget: 'email',
    };
  }

  // Invalid credentials (HTTP 401)
  if (status === 401) {
    if (err.code === 'WRONG_PASSWORD') {
      return {
        id,
        type: 'warning',
        variant: 'modal',
        title: 'Password Salah',
        message: 'Password yang Anda masukkan tidak sesuai. Silakan periksa kembali dan coba lagi.',
        actionLabel: 'Coba Lagi',
        durationMs: 0,
        clearPassword: true,
        focusTarget: 'password',
      };
    }

    // Generic message for unknown email / invalid credentials to prevent account enumeration
    return {
      id,
      type: 'error',
      variant: 'modal',
      title: 'Login Gagal',
      message: 'Email atau password tidak valid. Silakan periksa kembali informasi login Anda.',
      actionLabel: 'Coba Lagi',
      durationMs: 0,
      clearPassword: true,
      focusTarget: 'email',
    };
  }

  // Internal server error (HTTP 500+)
  if (status >= 500) {
    return {
      id,
      type: 'error',
      variant: 'modal',
      title: 'Gangguan Server',
      message: 'Terjadi gangguan pada server saat memproses autentikasi. Silakan coba beberapa saat lagi.',
      actionLabel: 'Coba Lagi',
      durationMs: 0,
      clearPassword: false,
      focusTarget: 'password',
    };
  }

  return {
    id,
    type: 'error',
    variant: 'modal',
    title: 'Autentikasi Gagal',
    message: sanitizePublicErrorMessage(err.message),
    actionLabel: 'Coba Lagi',
    durationMs: 0,
    clearPassword: false,
    focusTarget: 'password',
  };
}
