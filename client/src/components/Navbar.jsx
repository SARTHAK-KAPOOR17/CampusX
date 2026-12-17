// client/src/components/Navbar.jsx
import React from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  LogOut,
  LogIn,
  UserPlus,
  LayoutDashboard,
  UserCircle,
  Store,
  PlusCircle,
  Package,
  Heart,
  Bell,
  MessageSquare,
} from 'lucide-react';
import { useAuthStore, useChatStore } from '../store';
import { VerifiedBadge } from './VerifiedBadge';
import { SearchBarAutocomplete } from './SearchBarAutocomplete';
import { NotificationBell } from './NotificationBell';

export const Navbar = () => {
  const { isAuthenticated, user, logout } = useAuthStore();
  const chatUnread = useChatStore((state) => state.unreadCount);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const currentUrlQuery = searchParams.get('q') || '';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleNavbarSearch = (query) => {
    const clean = (query || '').trim();
    if (!clean) {
      navigate('/marketplace');
      return;
    }
    navigate(`/marketplace?q=${encodeURIComponent(clean)}`);
  };

  const handleNavbarCategory = (slug) => {
    navigate(`/marketplace?category=${encodeURIComponent(slug)}`);
  };

  return (
    <nav className="border-b border-cx-border bg-cx-surface/80 backdrop-blur sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 sm:gap-5 shrink-0">
          <Link to="/" className="flex items-center space-x-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20 text-white font-bold text-lg">
              CX
            </div>
            <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-cx-text via-cx-text to-cx-text-muted bg-clip-text text-transparent">
              CampusX
            </span>
          </Link>

          <div className="flex items-center gap-1">
            <Link
              to="/marketplace"
              className="text-xs sm:text-sm text-cx-text hover:text-cx-text hover:bg-cx-surface-raised px-2.5 py-1.5 rounded-lg transition flex items-center gap-1.5"
            >
              <Store className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span className="hidden sm:inline">Marketplace</span>
            </Link>

            <Link
              to="/sell"
              className="text-xs sm:text-sm text-cx-text hover:text-cx-text hover:bg-cx-surface-raised px-2.5 py-1.5 rounded-lg transition flex items-center gap-1.5"
            >
              <PlusCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span className="hidden sm:inline">Sell</span>
            </Link>

            {isAuthenticated && (
              <>
                <Link
                  to="/my-listings"
                  className="text-xs sm:text-sm text-cx-text hover:text-cx-text hover:bg-cx-surface-raised px-2.5 py-1.5 rounded-lg transition flex items-center gap-1.5"
                >
                  <Package className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span className="hidden lg:inline">My Listings</span>
                </Link>
                <Link
                  to="/wishlist"
                  className="text-xs sm:text-sm text-cx-text hover:text-cx-text hover:bg-cx-surface-raised px-2.5 py-1.5 rounded-lg transition flex items-center gap-1.5"
                >
                  <Heart className="w-4 h-4 text-rose-600 dark:text-rose-400 fill-rose-500" />
                  <span className="hidden lg:inline">Wishlist</span>
                </Link>
                <Link
                  to="/dashboard?tab=messages"
                  className="relative text-xs sm:text-sm text-cx-text hover:text-cx-text hover:bg-cx-surface-raised px-2.5 py-1.5 rounded-lg transition flex items-center gap-1.5"
                >
                  <MessageSquare className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  <span className="hidden lg:inline">Messages</span>
                  {chatUnread > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center" aria-label={`${chatUnread} unread messages`}>
                      {chatUnread > 9 ? '9+' : chatUnread}
                    </span>
                  )}
                </Link>
                <Link
                  to="/notifications"
                  className="text-xs sm:text-sm text-cx-text hover:text-cx-text hover:bg-cx-surface-raised px-2.5 py-1.5 rounded-lg transition flex items-center gap-1.5"
                >
                  <Bell className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span className="hidden lg:inline">Notifications</span>
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Center Search Bar */}
        <div className="hidden md:block flex-1 max-w-md mx-2">
          <SearchBarAutocomplete
            compact
            initialValue={currentUrlQuery}
            onSubmitSearch={handleNavbarSearch}
            onSelectCategory={handleNavbarCategory}
            placeholder="Search listings..."
          />
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <NotificationBell />
          {isAuthenticated ? (
            <>
              <Link
                to="/dashboard"
                className="text-xs sm:text-sm text-cx-text hover:text-cx-text bg-cx-surface-raised hover:bg-cx-border px-2.5 py-1.5 rounded-lg border border-cx-border transition flex items-center gap-1.5"
              >
                <LayoutDashboard className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span className="hidden xl:inline">Dashboard</span>
              </Link>
              <Link
                to="/profile"
                className="text-xs sm:text-sm text-cx-text hover:text-cx-text bg-cx-surface-raised hover:bg-cx-border px-2.5 py-1.5 rounded-lg border border-cx-border transition flex items-center gap-1.5"
              >
                <UserCircle className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span className="hidden xl:inline">Profile</span>
              </Link>
              {user?.isVerifiedStudent && <VerifiedBadge compact className="hidden xl:inline-flex" />}
              <button
                onClick={handleLogout}
                className="text-xs sm:text-sm text-rose-700 dark:text-rose-300 hover:text-white bg-rose-500/10 hover:bg-rose-600 px-2.5 py-1.5 rounded-lg border border-rose-500/30 transition flex items-center gap-1.5"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-xs sm:text-sm text-cx-text hover:text-cx-text bg-cx-surface-raised hover:bg-cx-border px-3 py-1.5 rounded-lg border border-cx-border transition flex items-center gap-1.5"
              >
                <LogIn className="w-4 h-4" />
                <span>Login</span>
              </Link>
              <Link
                to="/signup"
                className="text-xs sm:text-sm text-white bg-blue-600 hover:bg-blue-500 px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 shadow-sm shadow-blue-600/30"
              >
                <UserPlus className="w-4 h-4" />
                <span>Signup</span>
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};
