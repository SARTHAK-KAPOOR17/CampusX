// client/src/components/MobileBottomNav.jsx
import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, Search, Plus, Heart, User } from 'lucide-react';
import { useAuthStore, useWishlistStore } from '../store';

export const MobileBottomNav = () => {
  const location = useLocation();
  const { isAuthenticated } = useAuthStore();
  const { items: wishlistItems } = useWishlistStore();
  const wishlistCount = wishlistItems?.length || 0;

  // Hide on auth pages
  const isAuthPage = location.pathname === '/login' || location.pathname === '/signup';
  if (isAuthPage) return null;

  const navItems = [
    { label: 'Home', to: '/marketplace', icon: Home },
    { label: 'Search', to: '/marketplace?focus=search', icon: Search },
    { label: 'Sell', to: '/sell', icon: Plus, isAction: true },
    { label: 'Wishlist', to: isAuthenticated ? '/wishlist' : '/login', icon: Heart, badge: isAuthenticated && wishlistCount > 0 ? wishlistCount : null },
    { label: 'Profile', to: isAuthenticated ? '/dashboard' : '/login', icon: User },
  ];

  return (
    <nav
      aria-label="Mobile Navigation Bar"
      className="md:hidden fixed bottom-0 inset-x-0 bg-cx-surface border-t border-cx-border shadow-cx-lg z-40 pb-[env(safe-area-inset-bottom)] transition-colors"
    >
      <div className="flex items-center justify-around h-14 px-2">
        {navItems.map((item) => {
          const Icon = item.icon;

          if (item.isAction) {
            return (
              <NavLink
                key={item.label}
                to={item.to}
                className="relative -top-3 w-12 h-12 rounded-full bg-cx-primary hover:bg-cx-primary-hover text-white flex items-center justify-center shadow-cx-md transition transform active:scale-95"
                aria-label="Sell an item"
              >
                <Plus className="w-6 h-6 stroke-[3]" />
              </NavLink>
            );
          }

          return (
            <NavLink
              key={item.label}
              to={item.to}
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center w-12 py-1 text-[10px] font-semibold transition ${
                  isActive
                    ? 'text-cx-primary'
                    : 'text-cx-text-muted hover:text-cx-text'
                }`
              }
            >
              <div className="relative">
                <Icon className="w-4 h-4" />
                {item.badge && (
                  <span className="absolute -top-1 -right-2 bg-rose-500 text-white rounded-full text-[9px] font-bold h-3.5 min-w-[14px] px-0.5 flex items-center justify-center">
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                )}
              </div>
              <span className="mt-1">{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};
