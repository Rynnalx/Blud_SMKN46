import React from 'react';
import { ShoppingBag, User as UserIcon, LogOut, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

interface NavbarProps {
  currentView: string;
  onNavigate: (view: string) => void;
  onOpenLogin: () => void;
  onLogout?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentView, onNavigate, onOpenLogin, onLogout }) => {
  const { user, logout } = useAuth();
  const { items, setIsOpen } = useCart();

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-neutral-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-8">
        
        {/* Zone 1: Single Wordmark */}
        <button
          onClick={() => onNavigate('catalog')}
          className="text-left cursor-pointer group flex items-center gap-3 shrink-0"
          aria-label="Kembali ke Beranda BLUD SMKN 46"
        >
          <div className="w-9 h-9 flex items-center justify-center shrink-0">
            <img
              src="/assets/aistudio/46_4e75dc7c.jpg"
              alt="Logo SMK Negeri 46 Jakarta"
              className="w-full h-full object-contain"
            />
          </div>
          <span className="font-bold text-lg tracking-tight text-[#191919] group-hover:text-[#244BFF] transition-colors whitespace-nowrap">
            BLUD SMKN 46
          </span>
        </button>

        {/* Zone 2: Navigation Links (Single line, text with subtle hover) */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-neutral-600">
          <button
            onClick={() => onNavigate('catalog')}
            className={`cursor-pointer transition-colors whitespace-nowrap ${
              currentView === 'catalog' ? 'text-[#244BFF] font-semibold' : 'hover:text-[#191919]'
            }`}
          >
            Katalog Produk
          </button>
          <button
            onClick={() => onNavigate('tracking')}
            className={`cursor-pointer transition-colors whitespace-nowrap ${
              currentView === 'tracking' ? 'text-[#244BFF] font-semibold' : 'hover:text-[#191919]'
            }`}
          >
            Lacak Pesanan
          </button>
          <button
            onClick={() => onNavigate('blud-info')}
            className={`cursor-pointer transition-colors whitespace-nowrap ${
              currentView === 'blud-info' ? 'text-[#244BFF] font-semibold' : 'hover:text-[#191919]'
            }`}
          >
            Alokasi & Ketentuan BLUD
          </button>

          {user && !user.mustChangePassword && (
            <button
              onClick={() => onNavigate(user.role === 'kaprog' ? 'kaprog-dashboard' : 'siswa-dashboard')}
              className={`cursor-pointer transition-colors whitespace-nowrap font-medium text-[#244BFF] flex items-center gap-1.5`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Dashboard {user.role === 'kaprog' ? `Kaprog ${user.departmentCode}` : 'Siswa'}</span>
            </button>
          )}
        </nav>

        {/* Zone 3: Primary Action & Cart Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Cart Button */}
          <button
            onClick={() => setIsOpen(true)}
            className="relative p-2.5 text-neutral-700 hover:text-[#244BFF] border border-neutral-200 hover:border-neutral-300 transition-colors cursor-pointer"
            aria-label={`Keranjang belanja dengan ${totalItems} produk`}
          >
            <ShoppingBag className="w-5 h-5" />
            {totalItems > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-[#244BFF] text-white text-[11px] font-bold w-5 h-5 flex items-center justify-center rounded-full tabular-nums">
                {totalItems}
              </span>
            )}
          </button>

          {/* User Account / Login */}
          {user ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => onNavigate(user.role === 'kaprog' ? 'kaprog-dashboard' : 'siswa-dashboard')}
                className="hidden sm:flex items-center gap-2 px-3 py-2 text-xs font-semibold text-[#191919] bg-neutral-100 hover:bg-neutral-200 transition-colors"
              >
                <UserIcon className="w-4 h-4 text-neutral-600" />
                <span className="max-w-[140px] truncate">{user.name.split(',')[0]}</span>
              </button>
              <button
                onClick={onLogout || logout}
                className="p-2 text-neutral-500 hover:text-red-600 border border-neutral-200 hover:border-red-200 transition-colors cursor-pointer"
                title="Keluar"
                aria-label="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenLogin}
              className="px-4 py-2 text-xs font-bold uppercase tracking-wider text-white bg-[#244BFF] hover:bg-blue-700 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <span>Login Portal</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
