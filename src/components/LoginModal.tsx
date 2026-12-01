import React, { useState, useRef, useEffect } from 'react';
import { X, Lock, Mail, AlertCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { User } from '../shared/types';
import { mapAuthErrorToNotification } from '../shared/authNotifications';
import { ApiError } from '../services/api';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: User) => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const { login } = useAuth();
  const { showNotification } = useNotification();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [inlineError, setInlineError] = useState('');

  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setInlineError('');
      setTimeout(() => emailInputRef.current?.focus(), 30);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    setIsLoading(true);
    setInlineError('');

    try {
      const loggedInUser = await login(email, password);
      setEmail('');
      setPassword('');
      onClose();
      onSuccess(loggedInUser);
    } catch (err: any) {
      const errInput =
        err instanceof ApiError
          ? {
              status: err.status,
              code: err.code,
              message: err.message,
              retryAfterSeconds: err.retryAfterSeconds,
              isNetworkError: err.isNetworkError,
            }
          : {
              status: 0,
              isNetworkError: true,
              message: err?.message,
            };

      const payload = mapAuthErrorToNotification(errInput);

      // Keep email intact; only clear password when flagged for security
      if (payload.clearPassword) {
        setPassword('');
      }
      setInlineError(payload.message);

      const refocusField = () => {
        setTimeout(() => {
          if (payload.focusTarget === 'email') {
            emailInputRef.current?.focus();
          } else {
            passwordInputRef.current?.focus();
          }
        }, 30);
      };

      showNotification(payload, {
        onAction: refocusField,
        onClose: refocusField,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
    >
      <div className="bg-white max-w-md w-full border border-neutral-300 shadow-2xl p-6 sm:p-8 relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-neutral-400 hover:text-[#191919] transition-colors cursor-pointer"
          aria-label="Tutup modal login"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-6">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#244BFF] mb-1">
            Portal Internal BLUD
          </div>
          <h2 id="login-modal-title" className="text-2xl font-bold text-[#191919] tracking-tight">
            Autentikasi Pengguna
          </h2>
          <p className="text-xs text-neutral-500 mt-1">
            Khusus Kaprog dan Siswa SMKN 46. Pembeli tidak perlu login untuk memesan produk.
          </p>
        </div>

        {inlineError && (
          <div
            role="alert"
            className="mb-4 p-3 bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{inlineError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold text-neutral-700 mb-1">
              Email Resmi
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
              <input
                ref={emailInputRef}
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (inlineError) setInlineError('');
                }}
                placeholder="nama@smkn46.sch.id atau @belajar.id"
                className="w-full pl-9 pr-3 py-2 text-sm border border-neutral-300 focus:border-[#244BFF] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-semibold text-neutral-700 mb-1">
              Kata Sandi
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
              <input
                ref={passwordInputRef}
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (inlineError) setInlineError('');
                }}
                placeholder="Masukkan kata sandi..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-neutral-300 focus:border-[#244BFF] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 bg-[#244BFF] hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
          >
            {isLoading ? 'Memverifikasi...' : 'Masuk Sekarang'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
