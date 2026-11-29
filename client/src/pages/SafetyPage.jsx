// client/src/pages/SafetyPage.jsx
import React from 'react';
import { ShieldAlert, MapPin, Eye, CreditCard, AlertTriangle } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';

export const SafetyPage = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="text-center space-y-3">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
          Trust & Safety
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-cx-text tracking-tight">
          Campus Safety Guidelines
        </h1>
        <p className="text-sm sm:text-base text-cx-text-muted max-w-2xl mx-auto leading-relaxed">
          CampusX is built on verified student trust. Follow these recommended practices to ensure every exchange is smooth and secure.
        </p>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <MapPin className="w-5 h-5 text-cx-primary" />
              <CardTitle>1. Meet in Designated Public Campus Spots</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 text-xs sm:text-sm text-cx-text-muted leading-relaxed">
            <p>
              Always schedule exchanges in well-lit, public campus areas with student foot traffic. Recommended meetup locations:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-cx-text">
              <li>Central Library study commons or entrance lobby</li>
              <li>University Student Center / Cafeteria</li>
              <li>Academic block courtyards during daytime hours</li>
              <li>Campus administration and security checkposts</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <Eye className="w-5 h-5 text-amber-500" />
              <CardTitle>2. Inspect Items Thoroughly Before Payment</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 text-xs sm:text-sm text-cx-text-muted leading-relaxed">
            <p>
              Take your time to inspect the item in person before completing the transaction:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-cx-text">
              <li>For books: Check for missing pages, heavy water damage, or highlighted sections.</li>
              <li>For electronics: Power on devices, test ports, chargers, and battery health.</li>
              <li>For cycles: Check tire pressure, brakes, gear shifts, and frame integrity.</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <CreditCard className="w-5 h-5 text-emerald-500" />
              <CardTitle>3. No Advance Payments</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 text-xs sm:text-sm text-cx-text-muted leading-relaxed">
            <p>
              Never transfer funds in advance via UPI or bank transfer before seeing the product in person.
              Complete payment on the spot using direct UPI (Google Pay, PhonePe, Paytm) or cash only after you are fully satisfied with the condition.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 text-rose-500" />
              <CardTitle>4. Prohibited Items</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 text-xs sm:text-sm text-cx-text-muted leading-relaxed">
            <p>
              CampusX strictly prohibits weapons, alcohol, drugs, unauthorized examination materials, counterfeit goods, or hazardous substances. Violators face immediate account suspension and referral to university administration.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
