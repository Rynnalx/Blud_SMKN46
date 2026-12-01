import React, { useState, useRef, useEffect, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { NotificationProvider, useNotification } from './context/NotificationContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { LoginModal } from './components/LoginModal';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { AuthNotification } from './components/AuthNotification';
import { CartDrawer } from './components/CartDrawer';
import { CatalogPage } from './pages/CatalogPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { TrackingPage } from './pages/TrackingPage';
import { KaprogDashboard } from './pages/KaprogDashboard';
import { SiswaDashboard } from './pages/SiswaDashboard';
import { BludInfoPage } from './pages/BludInfoPage';
import { User } from './shared/types';
import { mapLoginSuccessNotification, getDashboardLabelForRole } from './shared/authNotifications';

function AppContent() {
  const { logout } = useAuth();
  const { showNotification, dismissNotification } = useNotification();
  const [currentView, setCurrentView] = useState<string>('catalog');
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [trackingToken, setTrackingToken] = useState<string>('');
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);

  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearRedirectTimer = useCallback(() => {
    if (redirectTimerRef.current) {
      clearTimeout(redirectTimerRef.current);
      redirectTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearRedirectTimer();
  }, [clearRedirectTimer]);

  const navigateToRoleDashboard = useCallback(
    (role: User['role']) => {
      clearRedirectTimer();
      dismissNotification();
      const targetView = role === 'kaprog' ? 'kaprog-dashboard' : 'siswa-dashboard';
      setCurrentView(targetView);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [clearRedirectTimer, dismissNotification]
  );

  const handleLoginSuccess = (loggedInUser: User) => {
    clearRedirectTimer();
    const payload = mapLoginSuccessNotification(loggedInUser);

    if (loggedInUser.mustChangePassword) {
      // Do NOT redirect to dashboard until initial password is changed
      showNotification(payload);
      return;
    }

    showNotification(payload, {
      onAction: () => navigateToRoleDashboard(loggedInUser.role),
      onClose: () => navigateToRoleDashboard(loggedInUser.role),
    });

    redirectTimerRef.current = setTimeout(() => {
      navigateToRoleDashboard(loggedInUser.role);
    }, 1500);
  };

  const handlePasswordChanged = (updatedUser: User) => {
    clearRedirectTimer();
    const dashboardLabel = getDashboardLabelForRole(updatedUser.role);

    showNotification(
      {
        id: `pw_changed_${Date.now()}`,
        type: 'success',
        variant: 'modal',
        title: 'Kata Sandi Diperbarui',
        message: `Kata sandi permanen Anda telah disimpan. Selamat datang kembali, ${updatedUser.name}.`,
        subtext: `Anda akan diarahkan ke ${dashboardLabel}...`,
        actionLabel: `Buka ${dashboardLabel}`,
        durationMs: 0,
      },
      {
        onAction: () => navigateToRoleDashboard(updatedUser.role),
        onClose: () => navigateToRoleDashboard(updatedUser.role),
      }
    );

    redirectTimerRef.current = setTimeout(() => {
      navigateToRoleDashboard(updatedUser.role);
    }, 1500);
  };

  const handleLogout = async () => {
    clearRedirectTimer();
    await logout();
    if (currentView === 'kaprog-dashboard' || currentView === 'siswa-dashboard') {
      setCurrentView('catalog');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    showNotification({
      id: `logout_${Date.now()}`,
      type: 'info',
      variant: 'toast',
      title: 'Berhasil Keluar',
      message: 'Sesi Anda di sistem BLUD SMK Negeri 46 telah berakhir dengan aman.',
      durationMs: 4000,
    });
  };

  const handleSelectProduct = (productId: number) => {
    setSelectedProductId(productId);
    setCurrentView('product-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOrderCreated = (token: string) => {
    setTrackingToken(token);
    setCurrentView('tracking');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (view: string) => {
    clearRedirectTimer();
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#191919]">
      <Navbar
        currentView={currentView}
        onNavigate={handleNavigate}
        onOpenLogin={() => setIsLoginModalOpen(true)}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        {currentView === 'catalog' && (
          <CatalogPage
            onSelectProduct={handleSelectProduct}
            onNavigateTracking={() => handleNavigate('tracking')}
          />
        )}

        {currentView === 'product-detail' && selectedProductId && (
          <ProductDetailPage
            productId={selectedProductId}
            onBack={() => handleNavigate('catalog')}
            onGoToCart={() => {}}
          />
        )}

        {currentView === 'tracking' && (
          <TrackingPage
            initialToken={trackingToken}
            onClearInitialToken={() => setTrackingToken('')}
          />
        )}

        {currentView === 'blud-info' && (
          <BludInfoPage onBackToCatalog={() => handleNavigate('catalog')} />
        )}

        {currentView === 'kaprog-dashboard' && <KaprogDashboard />}

        {currentView === 'siswa-dashboard' && <SiswaDashboard />}
      </main>

      <Footer onNavigate={handleNavigate} />

      {/* Overlays and Modals */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onSuccess={handleLoginSuccess}
      />

      <ChangePasswordModal onPasswordChanged={handlePasswordChanged} onLogout={handleLogout} />

      <CartDrawer onOrderCreated={handleOrderCreated} />

      <AuthNotification />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <CartProvider>
          <AppContent />
        </CartProvider>
      </NotificationProvider>
    </AuthProvider>
  );
}
