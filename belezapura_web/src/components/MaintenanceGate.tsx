import { useEffect, useState, useCallback, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Wrench, RefreshCw, Mail, ShieldCheck, LogOut, AlertTriangle } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { Button } from "@/components/ui";

interface MaintenanceStatus {
  maintenanceMode: boolean;
  maintenanceMessage: string;
  platformName: string;
  supportEmail: string;
  maintenanceUpdatedAt?: string | null;
}

const DEFAULT_MESSAGE =
  "Estamos realizando uma manutenção programada para melhorar sua experiência. Voltamos em breve!";

const EXEMPT_PREFIXES = [
  "/superadmin",
  "/login",
  "/termos",
  "/privacidade",
  "/politica-de-privacidade",
  "/cookies",
  "/politica-de-cookies",
  "/reembolso",
  "/politica-de-reembolso",
];

export function MaintenanceGate({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [status, setStatus] = useState<MaintenanceStatus | null>(null);
  const [checking, setChecking] = useState(false);

  const fetchStatus = useCallback(async (showSpinner = false) => {
    const apiBase = import.meta.env.VITE_API_URL || "http://localhost:3050";
    if (showSpinner) setChecking(true);
    try {
      const res = await fetch(`${apiBase}/api/public/maintenance-status`, {
        method: "GET",
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      setStatus({
        maintenanceMode: Boolean(data.maintenanceMode),
        maintenanceMessage: data.maintenanceMessage || DEFAULT_MESSAGE,
        platformName: data.platformName || "LotusControl",
        supportEmail: data.supportEmail || "geevheittecnology@gmail.com",
        maintenanceUpdatedAt: data.maintenanceUpdatedAt || null,
      });
    } catch {
      // Fail open if network/API is unreachable so existing offline/error states behave normally
    } finally {
      if (showSpinner) setChecking(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus(false);
    const onChanged = () => fetchStatus(false);
    window.addEventListener("lotus-maintenance-changed", onChanged);
    return () => window.removeEventListener("lotus-maintenance-changed", onChanged);
  }, [fetchStatus]);

  // Re-check periodically while maintenance is active (or every 60s when online)
  useEffect(() => {
    const intervalMs = status?.maintenanceMode ? 20000 : 60000;
    const id = window.setInterval(() => {
      fetchStatus(false);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [status?.maintenanceMode, fetchStatus]);

  const path = location.pathname.toLowerCase();
  const isSuperAdminRoute = path.startsWith("/superadmin");
  const isLoginRoute = path === "/login" || path.startsWith("/login/");
  const isExemptRoute = EXEMPT_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
  const isLoggedInSuperAdmin =
    Boolean(localStorage.getItem("token")) && localStorage.getItem("role") === "superadmin";

  if (!status?.maintenanceMode) {
    return <>{children}</>;
  }

  // On /login, keep login form usable so SuperAdmin can sign in, with a clear maintenance notice banner
  if (isLoginRoute) {
    return (
      <>
        <div className="bg-amber-500 text-white px-4 py-2.5 text-center text-xs sm:text-sm font-medium flex items-center justify-center gap-2 shadow-sm">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            <strong>Sistema em manutenção:</strong> {status.maintenanceMessage} (Acesso liberado apenas para SuperAdmin)
          </span>
        </div>
        {children}
      </>
    );
  }

  // SuperAdmin always retains full access everywhere (with a reminder ribbon outside /superadmin)
  if (isSuperAdminRoute || isLoggedInSuperAdmin) {
    return (
      <>
        {!isSuperAdminRoute && (
          <div className="bg-amber-500 text-white px-4 py-2 text-xs font-semibold flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 truncate">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              Modo Manutenção ativo — você está visualizando a plataforma como SuperAdmin.
            </span>
            <button
              type="button"
              onClick={() => navigate("/superadmin")}
              className="px-2.5 py-1 rounded-lg bg-white text-amber-800 hover:bg-amber-50 text-xs font-bold shrink-0 cursor-pointer"
            >
              Ir ao SuperAdmin
            </button>
          </div>
        )}
        {children}
      </>
    );
  }

  if (isExemptRoute) {
    return <>{children}</>;
  }

  const hasSession = Boolean(localStorage.getItem("token"));

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FFF8F9] via-background to-muted/40 flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-card border border-border rounded-3xl p-6 sm:p-10 shadow-xl text-center space-y-6">
        <div className="flex flex-col items-center gap-3">
          <BrandLogo className="w-14 h-14 rounded-2xl shadow-md" />
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            Manutenção em andamento
          </span>
        </div>

        <div className="space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
            <Wrench className="w-7 h-7" />
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-foreground">
            {status.platformName} está em manutenção
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Pausamos temporariamente o acesso para cuidar da plataforma com segurança.
          </p>
        </div>

        <div className="rounded-2xl bg-muted/40 border border-border p-4 sm:p-5 text-left space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Aviso da equipe
          </div>
          <p className="text-sm text-foreground leading-relaxed whitespace-pre-line">
            {status.maintenanceMessage}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
          <Button
            className="w-full sm:w-auto"
            onClick={() => fetchStatus(true)}
            disabled={checking}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${checking ? "animate-spin" : ""}`} />
            {checking ? "Verificando..." : "Verificar se já voltou"}
          </Button>
          {hasSession && (
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              onClick={() => {
                localStorage.removeItem("token");
                localStorage.removeItem("role");
                localStorage.removeItem("userName");
                localStorage.removeItem("salonSlug");
                navigate("/login", { replace: true });
              }}
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sair da conta
            </Button>
          )}
        </div>

        <div className="pt-4 border-t border-border/70 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
          <a
            href={`mailto:${status.supportEmail}`}
            className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors"
          >
            <Mail className="w-3.5 h-3.5" />
            {status.supportEmail}
          </a>
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="inline-flex items-center gap-1 text-muted-foreground/80 hover:text-primary transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Acesso administrativo
          </button>
        </div>
      </div>
    </div>
  );
}
