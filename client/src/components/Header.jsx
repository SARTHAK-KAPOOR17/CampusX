// client/src/components/Header.jsx
import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Heart,
  Search,
  LayoutDashboard,
  User,
  Package,
  CheckCircle,
  LogOut,
  LogIn,
  UserPlus,
} from 'lucide-react';
import { useAuthStore, useWishlistStore } from '../store';
import { ThemeToggle } from './ThemeToggle';
import { NotificationBell } from './NotificationBell';
import { SearchBarAutocomplete } from './SearchBarAutocomplete';
import { Avatar } from './ui/Avatar';
import { Dropdown, DropdownItem } from './ui/Dropdown';
import { resolveAssetUrl } from '../services/api';

export const Header = () => {
  const { isAuthenticated, user, logout } = useAuthStore();
  const { items: wishlistItems } = useWishlistStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const currentUrlQuery = searchParams.get('q') || '';
  const wishlistCount = wishlistItems?.length || 0;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleNavbarSearch = (query) => {
    const clean = (query || '').trim();
    if (!clean) {
      navigate('/marketplace');
    } else {
      navigate(`/marketplace?q=${encodeURIComponent(clean)}`);
    }
    setMobileSearchOpen(false);
  };

  const handleNavbarCategory = (slug) => {
    navigate(`/marketplace?category=${encodeURIComponent(slug)}`);
    setMobileSearchOpen(false);
  };

  const avatarUrl = resolveAssetUrl(user?.profilePictureUrl);

  return (
    <header className="sticky top-0 z-40 h-16 bg-cx-surface border-b border-cx-border shadow-cx-sm transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between gap-3 sm:gap-6">
        {/* Left: Brand Logo */}
        <div className="flex items-center gap-3 shrink-0">
          <Link to="/" className="flex items-center space-x-2.5 focus:outline-none">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center shadow-cx-md text-white font-extrabold text-base tracking-tight">
              CX
            </div>
            <div className="flex flex-col">
              <span className="font-black text-xl tracking-tight text-cx-text leading-none">
                Campus<span className="text-cx-primary">X</span>
              </span>
              <span className="text-[10px] font-bold tracking-widest text-cx-text-muted uppercase hidden sm:block">
                Marketplace
              </span>
            </div>
          </Link>
        </div>

        {/* Center: Search Bar (Desktop) */}
        <div className="hidden md:block flex-1 max-w-xl mx-2">
          <SearchBarAutocomplete
            compact
            initialValue={currentUrlQuery}
            onSubmitSearch={handleNavbarSearch}
            onSelectCategory={handleNavbarCategory}
            placeholder="Search books, electronics, bicycles, hostel essentials..."
          />
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {/* Mobile Search Toggle */}
          <button
            type="button"
            onClick={() => setMobileSearchOpen((prev) => !prev)}
            aria-label="Toggle search bar"
            className="md:hidden p-2 rounded-xl text-cx-text-muted hover:text-cx-text bg-cx-surface hover:bg-cx-surface-raised border border-cx-border transition"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Theme Switcher */}
          <ThemeToggle compact />

          {/* Logged In Features */}
          {isAuthenticated ? (
            <>
              {/* Wishlist Link with Badge */}
              <Link
                to="/wishlist"
                aria-label={`View saved items (${wishlistCount})`}
                className="relative p-2 rounded-xl text-cx-text-muted hover:text-rose-500 bg-cx-surface hover:bg-cx-surface-raised border border-cx-border transition flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-cx-primary"
              >
                <Heart className="w-4 h-4" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[10px] font-bold rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center border-2 border-cx-surface shadow-cx-sm">
                    {wishlistCount > 9 ? '9+' : wishlistCount}
                  </span>
                )}
              </Link>

              {/* Notification Bell */}
              <NotificationBell />

              {/* Prominent Sell Button */}
              <Link
                to="/sell"
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-cx-primary hover:bg-cx-primary-hover text-white text-xs font-bold transition shadow-cx-sm hover:shadow-cx-md focus:outline-none focus:ring-2 focus:ring-cx-primary"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                <span>SELL</span>
              </Link>

              {/* User Avatar Menu Dropdown */}
              <Dropdown
                align="right"
                trigger={
                  <button
                    type="button"
                    aria-label="Open user menu"
                    className="flex items-center gap-2 p-1 rounded-xl hover:bg-cx-surface-raised border border-transparent hover:border-cx-border transition focus:outline-none focus:ring-2 focus:ring-cx-primary"
                  >
                    <Avatar
                      src={avatarUrl}
                      name={user?.name}
                      size="sm"
                    />
                  </button>
                }
              >
                {({ close }) => (
                  <div className="py-1">
                    <div className="px-3 py-2 border-b border-cx-border">
                      <p className="text-xs font-bold text-cx-text truncate">{user?.name}</p>
                      <p className="text-[11px] text-cx-text-muted truncate">{user?.email}</p>
                    </div>

                    <DropdownItem
                      icon={<LayoutDashboard className="w-3.5 h-3.5 text-cx-primary" />}
                      onClick={() => {
                        close();
                        navigate('/dashboard');
                      }}
                    >
                      Dashboard
                    </DropdownItem>

                    <DropdownItem
                      icon={<Package className="w-3.5 h-3.5 text-emerald-500" />}
                      onClick={() => {
                        close();
                        navigate('/my-listings');
                      }}
                    >
                      My Listings
                    </DropdownItem>

                    <DropdownItem
                      icon={<Heart className="w-3.5 h-3.5 text-rose-500" />}
                      onClick={() => {
                        close();
                        navigate('/wishlist');
                      }}
                    >
                      Wishlist ({wishlistCount})
                    </DropdownItem>

                    <DropdownItem
                      icon={<User className="w-3.5 h-3.5 text-indigo-500" />}
                      onClick={() => {
                        close();
                        navigate('/profile');
                      }}
                    >
                      Profile & Settings
                    </DropdownItem>

                    {!user?.isVerifiedStudent && (
                      <DropdownItem
                        icon={<CheckCircle className="w-3.5 h-3.5 text-amber-500" />}
                        onClick={() => {
                          close();
                          navigate('/verify');
                        }}
                      >
                        Verify Student
                      </DropdownItem>
                    )}

                    <div className="my-1 border-t border-cx-border" />

                    <DropdownItem
                      danger
                      icon={<LogOut className="w-3.5 h-3.5" />}
                      onClick={() => {
                        close();
                        handleLogout();
                      }}
                    >
                      Logout
                    </DropdownItem>
                  </div>
                )}
              </Dropdown>
            </>
          ) : (
            /* Logged Out View: Login & Signup Only */
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Link
                to="/login"
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-cx-text hover:text-cx-primary hover:bg-cx-surface-raised border border-cx-border transition flex items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Login</span>
              </Link>
              <Link
                to="/signup"
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-cx-primary hover:bg-cx-primary-hover transition shadow-cx-sm flex items-center gap-1.5"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Sign up</span>
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Search Expandable Bar */}
      {mobileSearchOpen && (
        <div className="md:hidden border-t border-cx-border bg-cx-surface p-3 shadow-cx-md">
          <SearchBarAutocomplete
            compact
            initialValue={currentUrlQuery}
            onSubmitSearch={handleNavbarSearch}
            onSelectCategory={handleNavbarCategory}
            placeholder="Search campus listings..."
          />
        </div>
      )}
    </header>
  );
};
