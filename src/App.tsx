/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { ShopProvider, useShop } from './context/ShopContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { HomeView } from './components/HomeView';
import { ShopView } from './components/ShopView';
import { ProductDetailView } from './components/ProductDetailView';
import { CartView } from './components/CartView';
import { CheckoutView } from './components/CheckoutView';
import { SearchModal } from './components/SearchModal';
import { MemberPortalModal } from './components/MemberPortalModal';
import { ToastContainer } from './components/Toast';
import { AdminDashboard } from './components/AdminDashboard';
import DatabaseTest from './components/DatabaseTest';

// Helper to detect development routes (/db-test, /admin)
const isDbTestPath = () => {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.replace(/\/+$/, '');
  const params = new URLSearchParams(window.location.search);
  const hash = window.location.hash;
  return (
    path === '/db-test' ||
    path === '/database-test' ||
    hash === '#db-test' ||
    hash === '#database-test' ||
    params.get('route') === 'db-test' ||
    params.get('view') === 'db-test' ||
    params.get('test') === 'db'
  );
};

const isAdminRoute = () => {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.replace(/\/+$/, '');
  const params = new URLSearchParams(window.location.search);
  const hash = window.location.hash;
  return (
    path === '/admin' ||
    path === '/admin-dashboard' ||
    hash === '#admin' ||
    params.get('route') === 'admin' ||
    params.get('view') === 'admin'
  );
};

const AppContent: React.FC = () => {
  const { currentView, setCurrentView, isAdmin, isAuthLoading } = useShop();
  const [isDbTest, setIsDbTest] = useState<boolean>(isDbTestPath);
  const prevViewRef = useRef(currentView);

  useEffect(() => {
    const handleLocationChange = () => {
      setIsDbTest(isDbTestPath());
      if (isAdminRoute() && currentView !== 'admin') {
        setCurrentView('admin');
      }
    };

    if (isAdminRoute() && currentView !== 'admin') {
      setCurrentView('admin');
    }

    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, [currentView, setCurrentView]);

  // Return to normal store view if user navigates using header/footer menus
  useEffect(() => {
    if (prevViewRef.current !== currentView) {
      prevViewRef.current = currentView;
      if (isDbTest) {
        window.history.pushState({}, '', '/');
        setIsDbTest(false);
      }
    }
  }, [currentView, isDbTest]);

  const navigateTo = (path: string) => {
    window.history.pushState({}, '', path);
    setIsDbTest(isDbTestPath());
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F6F8] font-jakarta text-[#222222]">
      {/* Sticky Header with navigation & search */}
      <Header />

      {/* Main Content Area based on current view or temporary DB test route */}
      <main className="flex-1">
        {isDbTest ? (
          <div className="max-w-4xl mx-auto px-4 py-8">
            <div className="mb-6 flex items-center justify-between pb-4 border-b border-neutral-200">
              <button
                onClick={() => navigateTo('/')}
                className="text-xs font-mono uppercase tracking-wider text-neutral-600 hover:text-black flex items-center gap-1.5 cursor-pointer"
              >
                &larr; Back to Store
              </button>
              <span className="text-[11px] font-mono uppercase bg-amber-100 text-amber-800 px-2.5 py-1 rounded font-medium">
                Temporary Dev Route: /db-test
              </span>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-sm border border-neutral-200">
              <DatabaseTest />
            </div>
          </div>
        ) : (
          <>
            {currentView === 'home' && <HomeView />}
            {currentView === 'shop' && <ShopView />}
            {currentView === 'product' && <ProductDetailView />}
            {currentView === 'cart' && <CartView />}
            {currentView === 'checkout' && <CheckoutView />}
            {currentView === 'admin' && (isAuthLoading ? (
              <div className="min-h-[50vh] flex items-center justify-center text-sm text-neutral-500">Checking admin access…</div>
            ) : isAdmin ? (
              <AdminDashboard />
            ) : (
              <div className="min-h-[50vh] flex flex-col items-center justify-center px-6 text-center">
                <h1 className="font-syne font-bold text-2xl text-neutral-900">Admin access required</h1>
                <p className="mt-2 text-sm text-neutral-600">Sign in with an approved SK Store admin account to open the operations portal.</p>
                <button onClick={() => setCurrentView('home')} className="mt-5 rounded-full bg-black px-5 py-2 text-sm font-semibold text-white">Return to store</button>
              </div>
            ))}
          </>
        )}
      </main>

      {/* High-Contrast Brand Footer */}
      <Footer />

      {/* Interactive Overlays */}
      <SearchModal />
      <MemberPortalModal />
      <ToastContainer />

      {/* Temporary development floating shortcut */}
      {import.meta.env.DEV && (
        <aside
          aria-label="Development Database Test Navigation"
          className="fixed bottom-4 right-4 z-50"
        >
          <button
            onClick={() => navigateTo(isDbTest ? '/' : '/db-test')}
            className="bg-black/90 hover:bg-black text-white text-xs font-mono px-3.5 py-2 rounded-full shadow-lg border border-neutral-700 flex items-center gap-2 cursor-pointer transition-transform hover:scale-105"
            title="Toggle Database Test Route"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isDbTest ? 'bg-amber-400' : 'bg-emerald-400'
              } animate-pulse`}
            />
            {isDbTest ? 'Exit DB Test' : 'Dev: DB Test (/db-test)'}
          </button>
        </aside>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ShopProvider>
      <AppContent />
    </ShopProvider>
  );
}
