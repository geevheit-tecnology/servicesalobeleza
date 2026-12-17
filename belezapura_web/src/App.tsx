import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { CookieBanner } from "@/components/CookieBanner";
import { MaintenanceGate } from "@/components/MaintenanceGate";

// Lazy load all pages for instant initial load and fast navigation
const Marketing = lazy(() => import("@/pages/Marketing"));
const ClientView = lazy(() => import("@/pages/ClientView"));
const SalonDashboard = lazy(() => import("@/pages/SalonDashboard"));
const SuperAdmin = lazy(() => import("@/pages/SuperAdmin"));
const Onboarding = lazy(() => import("@/pages/Onboarding"));
const Login = lazy(() => import("@/pages/Login"));
const Terms = lazy(() => import("@/pages/Terms"));
const Privacy = lazy(() => import("@/pages/Privacy"));
const Cookies = lazy(() => import("@/pages/Cookies"));
const RefundPolicy = lazy(() => import("@/pages/RefundPolicy"));
const ResetPassword = lazy(() => import("@/pages/ResetPassword"));
const AccountPrivacy = lazy(() => import("@/pages/AccountPrivacy"));
const Contact = lazy(() => import("@/pages/Contact"));
const Orcamento = lazy(() => import("@/pages/Orcamento"));
const Marketplace = lazy(() => import("@/pages/Marketplace"));
const NotFound = lazy(() => import("@/pages/NotFound"));

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <span className="text-xs font-medium text-muted-foreground">Carregando LotusControl...</span>
      </div>
    </div>
  );
}

export default function App() {
  // Verificação inicial de conectividade da API
  useEffect(() => {
    const api = import.meta.env.VITE_API_URL || "http://localhost:3050";
    try {
      fetch(`${api}/api/public/plans`, { method: "GET" }).catch(() => {});
    } catch (e) {
      // ignore
    }
  }, []);

  return (
    <BrowserRouter>
      <MaintenanceGate>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Marketing />} />
            <Route path="/termos" element={<Terms />} />
            <Route path="/termos-de-uso" element={<Terms />} />
            <Route path="/privacidade" element={<Privacy />} />
            <Route path="/politica-de-privacidade" element={<Privacy />} />
            <Route path="/cookies" element={<Cookies />} />
            <Route path="/politica-de-cookies" element={<Cookies />} />
            <Route path="/reembolso" element={<RefundPolicy />} />
            <Route path="/politica-de-reembolso" element={<RefundPolicy />} />
            <Route path="/recuperar-senha" element={<ResetPassword />} />
            <Route path="/minha-conta/privacidade" element={<AccountPrivacy />} />
            <Route path="/contato" element={<Contact />} />
            <Route path="/orcamento" element={<Orcamento />} />
            <Route path="/login" element={<Login />} />
            <Route path="/admin" element={<SalonDashboard />} />
            <Route path="/superadmin" element={<SuperAdmin />} />
            <Route path="/onboarding" element={<Onboarding onFinish={() => {}} />} />
            <Route path="/agendar/:slug" element={<ClientView />} />
            <Route path="/s/:slug" element={<ClientView />} />
            <Route path="/buscar" element={<Marketplace />} />
            <Route path="/app" element={<ClientView />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </MaintenanceGate>
      <CookieBanner />
    </BrowserRouter>
  );
}
