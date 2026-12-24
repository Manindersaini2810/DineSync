import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Overview } from "@/pages/Overview";
import { FraudDetection } from "@/pages/FraudDetection";
import { Showcase } from "@/pages/Showcase";
import { ComingSoon } from "@/pages/ComingSoon";
import { FlowWaveBackground } from "@/components/layout/FlowWaveBackground";

export function App() {
  return (
    <BrowserRouter>
      <FlowWaveBackground />
      <div className="relative z-10 min-h-screen">
        <Routes>
        <Route path="/" element={<Overview />} />
        <Route path="/showcase" element={<Showcase />} />
        <Route path="/orders" element={<ComingSoon title="Orders" description="Full order lifecycle management, filters, refunds, and kitchen dispatch." />} />
        <Route path="/tables" element={<ComingSoon title="Tables" description="Live floor plan editor, table reservations, and signed QR token rotation." />} />
        <Route path="/menu" element={<ComingSoon title="Menu Management" description="Categories, pricing, stock toggles, and QR menu publishing." />} />
        <Route path="/kitchen" element={<ComingSoon title="Kitchen Display" description="Real-time Socket.IO ticket board for prep and pass teams." />} />
        <Route path="/fraud" element={<FraudDetection />} />
        <Route path="/pos" element={<ComingSoon title="POS & Billing" description="Counter billing, split checks, GST invoices, and Razorpay settlement." />} />
        <Route path="/inventory" element={<ComingSoon title="Inventory" description="Ingredient stock tracking, vendor purchase orders, and wastage logs." />} />
        <Route path="/customers" element={<ComingSoon title="Customers" description="Guest directory, repeat frequency, and device trust scores." />} />
        <Route path="/analytics" element={<ComingSoon title="Analytics" description="Peak dining windows, dish margins, and branch comparisons." />} />
        <Route path="/settings" element={<ComingSoon title="Settings" description="Branch profile, staff roles, printers, and offline sync preferences." />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
