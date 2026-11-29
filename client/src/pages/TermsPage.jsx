// client/src/pages/TermsPage.jsx
import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';

export const TermsPage = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold text-cx-text tracking-tight">Terms of Service</h1>
        <p className="text-xs text-cx-text-muted">Effective Date: January 1, 2026</p>
      </div>

      <Card>
        <CardContent className="space-y-6 text-xs sm:text-sm text-cx-text-muted leading-relaxed p-6 sm:p-8">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-cx-text">1. University Eligibility</h2>
            <p>
              CampusX is restricted to enrolled university students, faculty, and affiliated staff. Student verification features require a valid university email address ending with approved domains (such as `@chitkara.edu.in`).
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-cx-text">2. Peer-to-Peer Marketplace Nature</h2>
            <p>
              CampusX provides a classifieds communication platform connecting campus buyers and sellers. CampusX is not a party to any direct transaction, does not hold custody of listed items, and does not process payments directly.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-cx-text">3. User Conduct & Honesty</h2>
            <p>
              Users agree to accurately represent the condition and price of items listed. Spamming, harassment, fraudulent claims, or listing prohibited items will result in permanent account termination.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-cx-text">4. Limitation of Liability</h2>
            <p>
              Users assume full responsibility for in-person meetings and physical merchandise transactions. We urge all participants to adhere to our Campus Safety Guidelines at all times.
            </p>
          </section>
        </CardContent>
      </Card>
    </div>
  );
};
