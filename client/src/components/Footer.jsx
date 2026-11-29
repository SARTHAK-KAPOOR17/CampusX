// client/src/components/Footer.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Heart } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';

export const Footer = () => {
  return (
    <footer className="bg-cx-surface border-t border-cx-border mt-auto transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-10">
          {/* Col 1: About */}
          <div className="space-y-3 col-span-2 sm:col-span-1">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-cx-primary flex items-center justify-center text-white font-extrabold text-xs">
                CX
              </div>
              <span className="font-extrabold text-base tracking-tight text-cx-text">CampusX</span>
            </div>
            <p className="text-xs text-cx-text-muted leading-relaxed">
              The trusted peer-to-peer university marketplace. Buy, sell, and trade textbooks, electronics, and hostel essentials with verified students.
            </p>
            <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-medium pt-1">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Chitkara University Verified Network</span>
            </div>
          </div>

          {/* Col 2: Marketplace */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-cx-text">Marketplace</h4>
            <ul className="space-y-2 text-xs text-cx-text-muted">
              <li>
                <Link to="/marketplace?category=books" className="hover:text-cx-primary transition">
                  Textbooks & Study Notes
                </Link>
              </li>
              <li>
                <Link to="/marketplace?category=electronics" className="hover:text-cx-primary transition">
                  Electronics & Gadgets
                </Link>
              </li>
              <li>
                <Link to="/marketplace?category=cycles" className="hover:text-cx-primary transition">
                  Campus Bicycles
                </Link>
              </li>
              <li>
                <Link to="/marketplace?category=hostel-essentials" className="hover:text-cx-primary transition">
                  Hostel & Dorm Essentials
                </Link>
              </li>
              <li>
                <Link to="/sell" className="hover:text-cx-primary transition font-semibold text-cx-primary">
                  + Create a Listing
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Help & Safety */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-cx-text">Help & Safety</h4>
            <ul className="space-y-2 text-xs text-cx-text-muted">
              <li>
                <Link to="/safety" className="hover:text-cx-primary transition">
                  Campus Safety Tips
                </Link>
              </li>
              <li>
                <Link to="/verify" className="hover:text-cx-primary transition">
                  Student Verification Guide
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-cx-primary transition">
                  How CampusX Works
                </Link>
              </li>
              <li>
                <Link to="/safety#meetups" className="hover:text-cx-primary transition">
                  Recommended Meetup Spots
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Legal & Policies */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-cx-text">Legal</h4>
            <ul className="space-y-2 text-xs text-cx-text-muted">
              <li>
                <Link to="/terms" className="hover:text-cx-primary transition">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-cx-primary transition">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/about#honor-code" className="hover:text-cx-primary transition">
                  Campus Honor Code
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-cx-border flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-cx-text-muted">
            © 2026 CampusX. All rights reserved.
          </p>

          <div className="flex items-center gap-4">
            <span className="text-xs text-cx-text-muted flex items-center gap-1">
              Built with <Heart className="w-3 h-3 text-rose-500 fill-rose-500" /> for university students
            </span>
            <ThemeToggle compact />
          </div>
        </div>
      </div>
    </footer>
  );
};
