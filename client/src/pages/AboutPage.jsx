// client/src/pages/AboutPage.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Users, Sparkles, BookOpen, ArrowRight } from 'lucide-react';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';

export const AboutPage = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="text-center space-y-3">
        <span className="text-xs font-bold uppercase tracking-wider text-cx-primary bg-cx-primary/10 px-3 py-1 rounded-full border border-cx-primary/20">
          About CampusX
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-cx-text tracking-tight">
          Reimagining Campus Commerce for Students
        </h1>
        <p className="text-sm sm:text-base text-cx-text-muted max-w-2xl mx-auto leading-relaxed">
          CampusX is designed specifically for university students to safely buy, sell, and exchange course books, electronics, hostel supplies, and gear with peers on campus.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
        <Card>
          <CardContent className="space-y-3 p-6 text-center">
            <div className="w-12 h-12 rounded-xl bg-cx-primary/10 text-cx-primary flex items-center justify-center mx-auto">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h2 className="text-base font-bold text-cx-text">Verified Student Trust</h2>
            <p className="text-xs text-cx-text-muted leading-relaxed">
              Every seller confirms their official university email (`@chitkara.edu.in`), ensuring transparent student-to-student transactions.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 p-6 text-center">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto">
              <Users className="w-6 h-6" />
            </div>
            <h2 className="text-base font-bold text-cx-text">Zero Middleman Fees</h2>
            <p className="text-xs text-cx-text-muted leading-relaxed">
              Listing items is 100% free. Keep all the cash from selling your past-semester textbooks, lab equipment, or campus cycle.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 p-6 text-center">
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto">
              <Sparkles className="w-6 h-6" />
            </div>
            <h2 className="text-base font-bold text-cx-text">Campus-First Safety</h2>
            <p className="text-xs text-cx-text-muted leading-relaxed">
              Meet on campus at designated study centers, food courts, or hostel lobbies. Inspect items in person before paying.
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="p-8 rounded-2xl bg-cx-surface-raised border border-cx-border text-center space-y-4">
        <h2 className="text-xl font-bold text-cx-text">Ready to trade on campus?</h2>
        <p className="text-xs text-cx-text-muted max-w-md mx-auto">
          Explore listings from your classmates or post your textbooks in under 2 minutes.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link to="/marketplace">
            <Button variant="primary">Browse Marketplace</Button>
          </Link>
          <Link to="/sell">
            <Button variant="outline">+ Create Listing</Button>
          </Link>
        </div>
      </div>
    </div>
  );
};
