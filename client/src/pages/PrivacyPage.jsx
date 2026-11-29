// client/src/pages/PrivacyPage.jsx
import React from 'react';
import { Card, CardContent } from '../components/ui/Card';

export const PrivacyPage = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold text-cx-text tracking-tight">Privacy Policy</h1>
        <p className="text-xs text-cx-text-muted">Last Updated: January 1, 2026</p>
      </div>

      <Card>
        <CardContent className="space-y-6 text-xs sm:text-sm text-cx-text-muted leading-relaxed p-6 sm:p-8">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-cx-text">1. Information We Collect</h2>
            <p>
              We collect your name, email address, optional academic details (course, branch, year), and product listings you choose to post. When authenticating with Google, we verify your email address through official OAuth tokens.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-cx-text">2. How Information is Used</h2>
            <p>
              Your profile information powers your marketplace seller identity and verifies your university student badge. We never sell student data to third-party advertising networks.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-cx-text">3. Security & Token Protection</h2>
            <p>
              Authentication tokens are safeguarded using industry best practices: access tokens remain strictly in memory and refresh tokens are stored in secure httpOnly cookies with rotation and reuse detection.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-cx-text">4. Data Deletion</h2>
            <p>
              Students may request account deletion and removal of listed items at any time through account settings or by contacting campus administrators.
            </p>
          </section>
        </CardContent>
      </Card>
    </div>
  );
};
