import React, { useState } from 'react';
import { Lock, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { User } from '../shared/types';
import { mapAuthErrorToNotification } from '../shared/authNotifications';
import { ApiError } from '../services/api';

interface ChangePasswordModalProps {
  onPasswordChanged?: (user: User) => void;
  onLogout?: () => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ onPasswordChanged, onLogout }) => {
  const { user, changePassword, logout } = useAuth();
  const { showNotification } = useNotification();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!user || !user.mustChangePassword) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (newPassword.length < 6) {
      const msg = 'Kata sandi baru minimal harus 6 karakter.';
      setErrorMsg(msg);
      showNotification({
        id: `cp_val_${Date.now()}`,
        type: 'warning',
        variant: 'toast',
        title: 'Kata Sandi Terlalu Pendek',
        message: msg,
        durationMs: 4500,
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      const msg = 'Konfirmasi kata sandi tidak cocok.';
      setErrorMsg(msg);
      showNotification({
        id: `cp_match_${Date.now()}`,
        type: 'warning',
        variant: 'toast',
        title: 'Konfirmasi Tidak Cocok',
        message: msg,
        durationMs: 4500,
      });
      return;
    }

    setIsLoading(true);
    try {
      await changePassword(newPassword, confirmPassword);
      setNewPassword('');
      setConfirmPassword('');
      if (onPasswordChanged) {
        onPasswordChanged({ ...user, mustChangePassword: false });
      }
    } catch (err: any) {
      const payload = mapAuthErrorToNotification(
        err instanceof ApiError
          ? {
              status: err.status,
              code: err.code,
              message: err.message,
              isNetworkError: err.isNetworkError,
            }
          : { status: 500, message: err?.message }
      );
      setErrorMsg(payload.message);
      showNotification({
        ...payload,
        variant: 'toast',
        durationMs: 5000,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-password-title"
    >
      <div className="bg-white max-w-md w-full border border-neutral-300 shadow-2xl p-6 sm:p-8">
        <div className="flex items-center gap-2 text-amber-600 mb-2">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <span className="text-xs font-bold uppercase tracking-wider">Perlindungan Akun Wajib</span>
        </div>

        <h2 id="change-password-title" className="text-xl font-bold text-[#191919] tracking-tight mb-2">
          Ganti Kata Sandi Sementara
        </h2>

        <p className="text-xs text-neutral-600 mb-6 leading-relaxed">
          Akun Anda saat ini menggunakan kredensial sementara default (NIS / password inisial). Demi keamanan data sekolah dan transaksi BLUD, Anda wajib memperbarui kata sandi sebelum melanjutkan ke dashboard.
        </p>

        {errorMsg && (
          <div role="alert" className="mb-4 p-3 bg-red-50 border border-red-200 text-xs text-red-700">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="new-password" className="block text-xs font-semibold text-neutral-700 mb-1">
              Kata Sandi Baru
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
              <input
                id="new-password"
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimal 6 karakter..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-neutral-300 focus:border-[#244BFF] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="confirm-password" className="block text-xs font-semibold text-neutral-700 mb-1">
              Ulangi Kata Sandi Baru
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
              <input
                id="confirm-password"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ketik ulang password baru..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-neutral-300 focus:border-[#244BFF] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 bg-[#244BFF] hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider cursor-pointer transition-colors disabled:opacity-50"
          >
            {isLoading ? 'Menyimpan...' : 'Simpan Kata Sandi Permanen'}
          </button>

          <button
            type="button"
            onClick={() => (onLogout ? onLogout() : logout())}
            disabled={isLoading}
            className="w-full py-2 text-xs font-semibold text-neutral-500 hover:text-[#191919] transition-colors cursor-pointer"
          >
            Keluar / Gunakan Akun Lain
          </button>
        </form>
      </div>
    </div>
  );
};
