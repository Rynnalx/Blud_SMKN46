import React, { useEffect, useRef } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X, ArrowRight } from 'lucide-react';
import { useNotification } from '../context/NotificationContext';
import { AuthNotificationType } from '../shared/authNotifications';

function getVisualStyle(type: AuthNotificationType) {
  switch (type) {
    case 'success':
      return {
        Icon: CheckCircle2,
        iconBoxClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        labelClass: 'text-emerald-700',
        labelText: 'Autentikasi Berhasil',
        buttonClass: 'bg-[#244BFF] hover:bg-blue-700 text-white',
      };
    case 'warning':
      return {
        Icon: AlertTriangle,
        iconBoxClass: 'bg-amber-50 text-amber-700 border-amber-200',
        labelClass: 'text-amber-700',
        labelText: 'Perhatian Autentikasi',
        buttonClass: 'bg-[#191919] hover:bg-neutral-800 text-white',
      };
    case 'error':
      return {
        Icon: XCircle,
        iconBoxClass: 'bg-red-50 text-red-700 border-red-200',
        labelClass: 'text-red-700',
        labelText: 'Autentikasi Gagal',
        buttonClass: 'bg-[#191919] hover:bg-neutral-800 text-white',
      };
    case 'info':
    default:
      return {
        Icon: Info,
        iconBoxClass: 'bg-blue-50 text-[#244BFF] border-blue-200',
        labelClass: 'text-[#244BFF]',
        labelText: 'Informasi Sistem',
        buttonClass: 'bg-[#244BFF] hover:bg-blue-700 text-white',
      };
  }
}

export const AuthNotification: React.FC = () => {
  const { notification, dismissNotification, triggerAction } = useNotification();
  const primaryBtnRef = useRef<HTMLButtonElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!notification) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        dismissNotification();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    // Move focus to modal action button for keyboard accessibility
    if (notification.variant === 'modal') {
      const target = primaryBtnRef.current || closeBtnRef.current;
      if (target) {
        setTimeout(() => target.focus(), 20);
      }
    }

    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [notification, dismissNotification]);

  if (!notification) {
    return null;
  }

  const style = getVisualStyle(notification.type);
  const { Icon } = style;
  const isUrgent = notification.type === 'error' || notification.type === 'warning';

  if (notification.variant === 'modal') {
    return (
      <div
        key={notification.id}
        className="auth-fade-in fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/55"
        role="alertdialog"
        aria-modal="true"
        aria-live={isUrgent ? 'assertive' : 'polite'}
        aria-labelledby="auth-notif-title"
        aria-describedby="auth-notif-desc"
      >
        <div
          className="auth-pop-in bg-white max-w-sm w-full border border-neutral-300 shadow-2xl p-6 relative"
        >
          <button
            ref={closeBtnRef}
            type="button"
            onClick={dismissNotification}
            className="absolute top-3.5 right-3.5 p-1.5 text-neutral-400 hover:text-[#191919] transition-colors cursor-pointer"
            aria-label="Tutup notifikasi"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-start gap-3.5">
            <div
              className={`w-10 h-10 border flex items-center justify-center shrink-0 ${style.iconBoxClass}`}
            >
              <Icon className="w-5 h-5" />
            </div>

            <div className="flex-1 min-w-0 pr-4">
              <div className={`text-[10px] font-bold uppercase tracking-wider mb-0.5 ${style.labelClass}`}>
                {style.labelText}
              </div>
              <h3
                id="auth-notif-title"
                className="text-base font-bold text-[#191919] tracking-tight leading-snug"
              >
                {notification.title}
              </h3>
            </div>
          </div>

          <div id="auth-notif-desc" className="mt-3.5 space-y-1.5">
            <p className="text-xs text-neutral-700 leading-relaxed">
              {notification.message}
            </p>
            {notification.subtext && (
              <p className="text-[11px] font-medium text-[#244BFF] leading-relaxed">
                {notification.subtext}
              </p>
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-neutral-200 flex items-center justify-end gap-2">
            {notification.actionLabel ? (
              <button
                ref={primaryBtnRef}
                type="button"
                onClick={triggerAction}
                className={`px-4 py-2 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors ${style.buttonClass}`}
              >
                <span>{notification.actionLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                ref={primaryBtnRef}
                type="button"
                onClick={dismissNotification}
                className={`px-4 py-2 text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors ${style.buttonClass}`}
              >
                Tutup
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      key={notification.id}
      className="auth-pop-in fixed top-5 right-5 z-[70] max-w-sm w-[calc(100vw-2.5rem)] bg-white border border-neutral-300 shadow-xl p-4"
      role="status"
      aria-live={isUrgent ? 'assertive' : 'polite'}
    >
      <div className="flex items-start gap-3">
        <div
          className={`w-8 h-8 border flex items-center justify-center shrink-0 ${style.iconBoxClass}`}
        >
          <Icon className="w-4 h-4" />
        </div>

        <div className="flex-1 min-w-0">
          <div className={`text-[10px] font-bold uppercase tracking-wider ${style.labelClass}`}>
            {style.labelText}
          </div>
          <h4 className="text-xs font-bold text-[#191919] mt-0.5">
            {notification.title}
          </h4>
          <p className="text-[11px] text-neutral-600 mt-1 leading-relaxed">
            {notification.message}
          </p>
        </div>

        <button
          type="button"
          onClick={dismissNotification}
          className="p-1 text-neutral-400 hover:text-[#191919] transition-colors cursor-pointer shrink-0"
          aria-label="Tutup notifikasi"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

