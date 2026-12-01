import { useEffect, useState } from "react";
import { Cookie, Settings2, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui";

const STORAGE_KEY = "belezapura_cookie_consent_v1";
const CONSENT_VERSION = "2026-11";

export interface CookiePreferences {
  essential: true;
  performance: boolean;
  advertising: boolean;
  updatedAt: string;
  version: string;
}

export function CookieBanner() {
  const [visible, setVisible] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [performance, setPerformance] = useState(false);
  const [advertising, setAdvertising] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) {
        setVisible(true);
      } else {
        const parsed = JSON.parse(saved) as CookiePreferences;
        setPerformance(Boolean(parsed.performance));
        setAdvertising(Boolean(parsed.advertising));
      }
    } catch {
      setVisible(true);
    }

    const handleOpen = () => {
      setShowPrefs(true);
      setVisible(true);
    };
    window.addEventListener("belezapura:open-cookie-settings", handleOpen);
    return () => window.removeEventListener("belezapura:open-cookie-settings", handleOpen);
  }, []);

  const persistConsent = async (perf: boolean, adv: boolean) => {
    const prefs: CookiePreferences = {
      essential: true,
      performance: perf,
      advertising: adv,
      updatedAt: new Date().toISOString(),
      version: CONSENT_VERSION,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore storage errors
    }
    setPerformance(perf);
    setAdvertising(adv);
    setVisible(false);
    setShowPrefs(false);

    const api = import.meta.env.VITE_API_URL || "http://localhost:3050";
    fetch(`${api}/api/public/consent`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        consentType: "cookies",
        version: CONSENT_VERSION,
        granted: true,
        metadata: { essential: true, performance: perf, advertising: adv },
      }),
    }).catch(() => {});
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Preferências de Cookies"
      className="fixed bottom-4 left-4 right-4 z-50 max-w-3xl mx-auto bg-card border border-border rounded-3xl shadow-2xl p-5 sm:p-6 animate-fade-up"
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Cookie className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-serif text-base sm:text-lg font-semibold text-foreground">
              Privacidade e Cookies (LGPD)
            </h2>
            <p className="text-xs text-muted-foreground">
              Você controla quais categorias de cookies deseja autorizar.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => persistConsent(false, false)}
          aria-label="Fechar e manter apenas essenciais"
          className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed mb-4">
        Utilizamos cookies e armazenamento local <strong>essenciais</strong> para manter sua sessão autenticada e preferências de agendamento. Categorias opcionais de desempenho e publicidade só são ativadas com seu consentimento explícito. Consulte nossa{" "}
        <a href="/cookies" className="text-primary underline font-medium">
          Política de Cookies
        </a>
        .
      </p>

      {showPrefs && (
        <div className="space-y-2.5 mb-4 p-3.5 rounded-2xl bg-muted/40 border border-border">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Essenciais (Sempre ativos)
              </div>
              <p className="text-[11px] text-muted-foreground">
                Autenticação, segurança contra CSRF/abuso e funcionamento do agendamento.
              </p>
            </div>
            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
              Obrigatório
            </span>
          </div>

          <label className="flex items-center justify-between gap-3 pt-2 border-t border-border/60 cursor-pointer">
            <div>
              <div className="text-xs font-semibold text-foreground">Desempenho e Métricas</div>
              <p className="text-[11px] text-muted-foreground">
                Ajuda a medir estabilidade e velocidade das páginas sem identificar você pessoalmente.
              </p>
            </div>
            <input
              type="checkbox"
              checked={performance}
              onChange={(e) => setPerformance(e.target.checked)}
              className="h-4 w-4 accent-primary rounded"
            />
          </label>

          <label className="flex items-center justify-between gap-3 pt-2 border-t border-border/60 cursor-pointer">
            <div>
              <div className="text-xs font-semibold text-foreground">Publicidade e Mensuração</div>
              <p className="text-[11px] text-muted-foreground">
                Permite avaliar campanhas institucionais caso sejam ativadas futuramente.
              </p>
            </div>
            <input
              type="checkbox"
              checked={advertising}
              onChange={(e) => setAdvertising(e.target.checked)}
              className="h-4 w-4 accent-primary rounded"
            />
          </label>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setShowPrefs((v) => !v)}
          className="text-xs"
        >
          <Settings2 className="w-3.5 h-3.5 mr-1" />
          {showPrefs ? "Ocultar opções" : "Configurar"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => persistConsent(false, false)}
          className="text-xs"
        >
          Recusar não essenciais
        </Button>
        {showPrefs ? (
          <Button
            type="button"
            size="sm"
            onClick={() => persistConsent(performance, advertising)}
            className="text-xs"
          >
            Salvar preferências
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            onClick={() => persistConsent(true, true)}
            className="text-xs"
          >
            Aceitar todos
          </Button>
        )}
      </div>
    </div>
  );
}
