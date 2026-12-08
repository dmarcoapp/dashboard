import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { PublicRoute } from "@/components/PublicRoute";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { MockModeIndicator } from "@/components/MockModeIndicator";

// Auth pages
import LoginPage from "@/pages/auth/LoginPage";
import TwoFactorPage from "@/pages/auth/TwoFactorPage";

// Dashboard pages
import DashboardPage from "@/pages/DashboardPage";
import ReportsPage from "@/pages/ReportsPage";
import ReportDetailPage from "@/pages/ReportDetailPage";
import TlsReportsPage from "@/pages/TlsReportsPage";
import TlsReportDetailPage from "@/pages/TlsReportDetailPage";
import FailureReportsPage from "@/pages/FailureReportsPage";
import FailureReportDetailPage from "@/pages/FailureReportDetailPage";
import DomainsPage from "@/pages/DomainsPage";
import DomainDetailPage from "@/pages/DomainDetailPage";
import BlocklistPage from "@/pages/BlocklistPage";
import ProfilePage from "@/pages/ProfilePage";
import NotificationsPage from "@/pages/NotificationsPage";
import PlatformPage from "@/pages/PlatformPage";
import OAuthAuthorizePage from "@/pages/OAuthAuthorizePage";

import NotFound from "@/pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <Toaster />
        <Sonner />
        <MockModeIndicator />
        <BrowserRouter>
          <Routes>
            {/* Redirect root to dashboard */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            
            {/* Auth routes - redirect to dashboard if logged in */}
            <Route path="/auth/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
            <Route path="/auth/two-factor" element={<PublicRoute><TwoFactorPage /></PublicRoute>} />
            
            {/* Protected dashboard routes */}
            {/* Where an app connecting with OAuth sends the operator to allow it. */}
            <Route path="/oauth/authorize" element={<ProtectedRoute><OAuthAuthorizePage /></ProtectedRoute>} />

            <Route path="/" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="reports/:id" element={<ReportDetailPage />} />
              <Route path="tls-reports" element={<TlsReportsPage />} />
              <Route path="tls-reports/:id" element={<TlsReportDetailPage />} />
              <Route path="failure-reports" element={<FailureReportsPage />} />
              <Route path="failure-reports/:id" element={<FailureReportDetailPage />} />
              <Route path="domains" element={<DomainsPage />} />
              <Route path="domains/:domain" element={<DomainDetailPage />} />
              <Route path="blocklist" element={<BlocklistPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="platform" element={<PlatformPage />} />
            </Route>
            
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
