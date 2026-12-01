import { useNavigate } from "react-router-dom";
import { Sparkles } from "lucide-react";

export function ProviderFooter() {
  const navigate = useNavigate();

  const reopenCookiePreferences = () => {
    window.dispatchEvent(new CustomEvent("belezapura:open-cookie-settings"));
  };

  return (
    <footer className="border-t border-border bg-card py-10 mt-12 text-xs text-muted-foreground">
      <div className="max-w-5xl mx-auto px-5 space-y-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-primary flex items-center justify-center shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-serif text-base font-semibold text-foreground">BelezaPura</span>
          </div>

          <nav className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-medium">
            <button onClick={() => navigate("/termos")} className="hover:text-foreground transition-colors cursor-pointer">
              Termos de Uso
            </button>
            <button onClick={() => navigate("/privacidade")} className="hover:text-foreground transition-colors cursor-pointer">
              Privacidade (LGPD)
            </button>
            <button onClick={() => navigate("/cookies")} className="hover:text-foreground transition-colors cursor-pointer">
              Política de Cookies
            </button>
            <button onClick={() => navigate("/reembolso")} className="hover:text-foreground transition-colors cursor-pointer">
              Política de Reembolso
            </button>
            <button onClick={() => navigate("/contato")} className="hover:text-foreground transition-colors cursor-pointer">
              Contato & DPO
            </button>
            <button onClick={reopenCookiePreferences} className="hover:text-foreground underline transition-colors cursor-pointer">
              Preferências de Cookies
            </button>
          </nav>
        </div>

        <div className="border-t border-border/70 pt-4 text-center md:text-left flex flex-col md:flex-row items-center justify-between gap-2 leading-relaxed">
          <div>
            <strong className="text-foreground">Fornecedor:</strong> [RAZÃO SOCIAL] •{" "}
            <strong className="text-foreground">CNPJ:</strong> [CNPJ] •{" "}
            <strong className="text-foreground">E-mail:</strong> [E-MAIL] •{" "}
            <strong className="text-foreground">Endereço:</strong> [ENDEREÇO COMPLETO]
          </div>
          <div>© 2026 BelezaPura. Todos os direitos reservados.</div>
        </div>
      </div>
    </footer>
  );
}
