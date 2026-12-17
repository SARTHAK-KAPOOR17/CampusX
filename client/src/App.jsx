// client/src/App.jsx
import React, { useEffect, Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { LazyMotion, domAnimation, MotionConfig, AnimatePresence, m } from 'framer-motion';
import { ThemeProvider } from './context/ThemeContext';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { RoleRoute } from './components/RoleRoute';
import { ToastProvider } from './components/ui/Toast';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { DashboardPage } from './pages/DashboardPage';
import { VerificationPage } from './pages/VerificationPage';
import { ProfilePage } from './pages/ProfilePage';
import { PublicProfilePage } from './pages/PublicProfilePage';
import { MarketplacePage } from './pages/MarketplacePage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { SellPage } from './pages/SellPage';
import { MyListingsPage } from './pages/MyListingsPage';
import { useAuthStore, useWishlistStore, useNotificationStore, useChatStore } from './store';

const WishlistPageLazy = lazy(() => import('./pages/WishlistPage'));
const NotificationsPageLazy = lazy(() => import('./pages/NotificationsPage'));

function AnimatedAppContent() {
  const location = useLocation();
  const userId = useAuthStore((state) => state.user?.id);
  const isVerified = useAuthStore((state) => Boolean(state.user?.isVerifiedStudent));

  // Load account data on login, wipe it on logout.
  useEffect(() => {
    if (!userId) {
      useWishlistStore.getState().clear();
      useNotificationStore.getState().clear();
      return undefined;
    }
    useWishlistStore.getState().load();
    useNotificationStore.getState().load();
    return useNotificationStore.getState().startPolling();
  }, [userId]);

  // Chat is for verified students only (the server enforces it too); stop on logout or when unverified.
  useEffect(() => {
    if (!userId || !isVerified) return undefined;
    useChatStore.getState().startRealtime();
    return () => useChatStore.getState().stopRealtime();
  }, [userId, isVerified]);

  return (
    <ToastProvider>
      <div className="min-h-screen bg-gradient-to-b from-cx-surface via-cx-surface to-cx-bg text-cx-text flex flex-col justify-between">
        <div>
          <Navbar />
          <main id="main-content">
            <AnimatePresence mode="wait">
              <m.div
                key={location.pathname}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: [0.25, 0.1, 0.25, 1] }}
              >
                <Routes location={location}>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/marketplace" element={<MarketplacePage />} />
                  <Route path="/products/:id" element={<ProductDetailPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/signup" element={<SignupPage />} />
                  <Route path="/users/:id" element={<PublicProfilePage />} />
                  <Route
                    path="/dashboard"
                    element={
                      <ProtectedRoute>
                        <DashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/verify"
                    element={
                      <ProtectedRoute>
                        <VerificationPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/profile"
                    element={
                      <ProtectedRoute>
                        <ProfilePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/wishlist"
                    element={
                      <ProtectedRoute>
                        <Suspense fallback={<div className="min-h-[60vh] flex items-center justify-center"><div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" /></div>}>
                          <WishlistPageLazy />
                        </Suspense>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/notifications"
                    element={
                      <ProtectedRoute>
                        <Suspense fallback={<div className="min-h-[60vh] flex items-center justify-center"><div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" /></div>}>
                          <NotificationsPageLazy />
                        </Suspense>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/sell"
                    element={
                      <ProtectedRoute>
                        <SellPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/sell/:id/edit"
                    element={
                      <ProtectedRoute>
                        <SellPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/my-listings"
                    element={
                      <ProtectedRoute>
                        <MyListingsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin"
                    element={
                      <RoleRoute allowedRoles={['ADMIN', 'MODERATOR']}>
                        <DashboardPage />
                      </RoleRoute>
                    }
                  />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </m.div>
            </AnimatePresence>
          </main>
        </div>

        <footer className="border-t border-cx-border/80 py-6 text-center text-xs text-cx-text-muted">
          <p>CampusX Engineering Team • MERN + PostgreSQL + Prisma + FastAPI • 20-Day Campus Marketplace Sprint</p>
        </footer>
      </div>
    </ToastProvider>
  );
}

function App() {
  const silentRefresh = useAuthStore((state) => state.silentRefresh);

  // Attempt silent session restore via httpOnly refresh cookie on app load
  useEffect(() => {
    silentRefresh();
  }, [silentRefresh]);

  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <LazyMotion features={domAnimation}>
          <BrowserRouter>
            <AnimatedAppContent />
          </BrowserRouter>
        </LazyMotion>
      </MotionConfig>
    </ThemeProvider>
  );
}

export default App;