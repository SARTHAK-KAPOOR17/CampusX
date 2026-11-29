// client/src/components/ui/Breadcrumbs.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

export const Breadcrumbs = ({ items = [], className = '' }) => {
  return (
    <nav aria-label="Breadcrumb" className={`flex items-center text-xs text-cx-text-muted ${className}`}>
      <ol className="flex items-center gap-1.5 flex-wrap">
        <li>
          <Link
            to="/marketplace"
            className="hover:text-cx-text flex items-center gap-1 transition"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Marketplace</span>
          </Link>
        </li>
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={idx} className="flex items-center gap-1.5">
              <ChevronRight className="w-3.5 h-3.5 text-cx-text-muted/60" />
              {isLast || !item.href ? (
                <span className="font-semibold text-cx-text truncate max-w-[150px] sm:max-w-[250px]" aria-current="page">
                  {item.label}
                </span>
              ) : (
                <Link to={item.href} className="hover:text-cx-text transition truncate max-w-[120px]">
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};
