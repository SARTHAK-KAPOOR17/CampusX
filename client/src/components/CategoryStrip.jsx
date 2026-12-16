// client/src/components/CategoryStrip.jsx
import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import {
  BookOpen,
  Laptop,
  Bike,
  Home,
  Armchair,
  Shirt,
  PenTool,
  Trophy,
  Music,
  Sparkles,
  Layers,
} from 'lucide-react';
import { categoriesApi } from '../services/api';

const CATEGORY_ICONS = {
  books: BookOpen,
  electronics: Laptop,
  cycles: Bike,
  'hostel-essentials': Home,
  furniture: Armchair,
  clothing: Shirt,
  stationery: PenTool,
  sports: Trophy,
  'musical-instruments': Music,
  others: Sparkles,
};

export const CategoryStrip = () => {
  const [categories, setCategories] = useState([]);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();

  // Hide category strip on auth pages and error/static pages if needed
  const isAuthPage = location.pathname === '/login' || location.pathname === '/signup';

  const activeCategory = searchParams.get('category') || '';

  useEffect(() => {
    let mounted = true;
    categoriesApi
      .list()
      .then((res) => {
        if (mounted && Array.isArray(res?.data?.categories)) {
          setCategories(res.data.categories);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  if (isAuthPage) return null; // after all hooks: hook order must not change between renders

  const handleSelect = (slug) => {
    if (activeCategory === slug) {
      navigate('/marketplace');
    } else {
      navigate(`/marketplace?category=${encodeURIComponent(slug)}`);
    }
  };

  return (
    <div className="border-b border-cx-border bg-cx-surface sticky top-16 z-30 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 py-2.5 overflow-x-auto no-scrollbar scroll-smooth">
          <button
            type="button"
            onClick={() => navigate('/marketplace')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition border ${
              !activeCategory
                ? 'bg-cx-primary text-white border-cx-primary shadow-cx-sm'
                : 'bg-cx-surface text-cx-text-muted hover:text-cx-text border-cx-border hover:bg-cx-surface-raised'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>All Items</span>
          </button>

          {categories.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.slug] || Sparkles;
            const isSelected = activeCategory === cat.slug;

            return (
              <button
                key={cat.id || cat.slug}
                type="button"
                onClick={() => handleSelect(cat.slug)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition border ${
                  isSelected
                    ? 'bg-cx-primary text-white border-cx-primary shadow-cx-sm'
                    : 'bg-cx-surface text-cx-text-muted hover:text-cx-text border-cx-border hover:bg-cx-surface-raised'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
