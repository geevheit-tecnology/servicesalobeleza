import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Bot,
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  Send,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { Button, Badge, Input } from "@/components/ui";
import { BrandLogo } from "@/components/BrandLogo";
import { ProviderFooter } from "@/components/ProviderFooter";

type AddonType = "extra_user" | "whatsapp_ai";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3050";

export default function Orcamento() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialType: AddonType =
    searchParams.get("tipo") === "whatsapp_ai" ? "whatsapp_ai" : "extra_user";
  const initialQty = Math.max(
    1,
    Math.min(100, parseInt(searchParams.get("quantidade") || "1", 10) || 1)
  );

  const [addonType, setAddonType] = useState<AddonType>(initialType);
  const [quantity, setQuantity] = useState<number>(initialQty);
  const [extraUserPrice, setExtraUserPrice] = useState<number>(29.9);

  const [clientName, setClientName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [contact, setContact] = useState("");
  const [currentPlan, setCurrentPlan] = useState("");
  const [notes, setNotes] = useState("");

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedRequest, setSubmittedRequest] = useState<any>(null);

  useEffect(() => {
    const t = searchParams.get("tipo");
    if (t === "whatsapp_ai" || t === "extra_user") {
      setAddonType(t);
    }
    const q = parseInt(searchParams.get("quantidade") || "", 10);
    if (!Number.isNaN(q) && q >= 1 && q <= 100) {
      setQuantity(q);
    }
  }, [searchParams]);

  useEffect(() => {
    fetch(`${API_BASE}/api/public/addons/config`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Number(d.extraUserPrice) > 0) {
          setExtraUserPrice(Number(d.extraUserPrice));
        }
      })
      .catch(() => {});

    const token = localStorage.getItem("token");
    const savedUserName = localStorage.getItem("userName");
    if (savedUserName) {
      setClientName((prev) => prev || savedUserName.split(" (")[0]);
    }
    if (!token) return;

    fetch(`${API_BASE}/api/salon/details`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d || d.error) return;
        setIsAuthenticated(true);
        if (d.name) setCompanyName((prev) => prev || d.name);
        if (d.phone) setContact((prev) => prev || d.phone);
        if (Number(d.extraUserPrice) > 0) {
          setExtraUserPrice(Number(d.extraUserPrice));
        }
        if (Array.isArray(d.subscriptions) && d.subscriptions.length > 0) {
          const sub =
            d.subscriptions.find(
              (s: any) => s.status === "ACTIVE" || s.status === "TRIAL"
            ) || d.subscriptions[0];
          if (sub?.plan?.name) {
            setCurrentPlan(sub.plan.name);
          }
        }
      })
      .catch(() => {});
  }, []);

  const handleSelectType = (type: AddonType) => {
    setAddonType(type);
    const next = new URLSearchParams(searchParams);
    next.set("tipo", type);
    setSearchParams(next, { replace: true });
  };

  const estimatedTotal = addonType === "extra_user" ? quantity * extraUserPrice : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError("");
    setSubmitting(true);

    try {
      const token = localStorage.getItem("token");
      const endpoint =
        isAuthenticated && token
          ? `${API_BASE}/api/salon/addon-requests`
          : `${API_BASE}/api/public/addon-requests`;

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (isAuthenticated && token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const res = await fetch(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify({
          clientName: clientName.trim(),
          companyName: companyName.trim(),
          contact: contact.trim(),
          addonType,
          quantity: addonType === "extra_user" ? quantity : 1,
          currentPlan: currentPlan.trim(),
          notes: notes.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Não foi possível enviar sua solicitação.");
      }

      setSubmittedRequest(data.request || data);
    } catch (err: any) {
      setError(err.message || "Falha ao enviar solicitação. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#FDFBF9] dark:bg-background text-foreground flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 w-full border-b border-border bg-background/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => (isAuthenticated ? navigate("/admin") : navigate("/"))}
              className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{isAuthenticated ? "Voltar ao Painel" : "Voltar ao Início"}</span>
            </button>
            <span className="text-border hidden sm:inline">|</span>
            <div className="hidden sm:flex items-center gap-2">
              <BrandLogo className="w-7 h-7 rounded-lg" />
              <span className="font-serif text-base font-bold">LotusControl</span>
            </div>
          </div>

          <Badge className="bg-primary/10 text-primary border-primary/20 text-xs shrink-0">
            Orçamento de Adicionais
          </Badge>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10 space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-rose-50 dark:bg-primary/10 border border-rose-200/70 dark:border-primary/25 text-[#9F4356] dark:text-primary text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" /> Expanda seu LotusControl sob medida
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight">
            Solicitar Adicionais Avulsos
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Contrate usuários extras mantendo seu plano atual ou solicite a ativação do{" "}
            <strong className="text-foreground">WhatsApp com IA</strong> para o seu salão.
          </p>
        </div>

        {submittedRequest ? (
          <div className="max-w-xl mx-auto bg-card border border-border rounded-3xl p-6 sm:p-8 text-center space-y-5 shadow-sm">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h2 className="font-serif text-2xl font-bold">Solicitação enviada com sucesso!</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Nossa equipe administrativa já foi notificada automaticamente sobre o seu pedido de{" "}
                <strong className="text-foreground">
                  {addonType === "extra_user"
                    ? `${quantity} usuário(s) extra(s) avulso(s)`
                    : "WhatsApp com IA"}
                </strong>
                . Entraremos em contato pelo canal informado (<strong>{contact}</strong>) em breve.
              </p>
            </div>

            {addonType === "extra_user" && (
              <div className="p-4 rounded-2xl bg-primary/5 border border-primary/20 text-xs text-left space-y-1">
                <div className="font-semibold text-foreground">Resumo do adicional solicitado</div>
                <div className="text-muted-foreground">
                  Quantidade: <strong className="text-foreground">{quantity} usuário(s) extra(s)</strong>
                </div>
                <div className="text-muted-foreground">
                  Valor adicional mensal:{" "}
                  <strong className="text-primary">
                    R$ {estimatedTotal.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/mês
                  </strong>
                </div>
                <div className="text-muted-foreground">
                  Assim que a equipe concluir a liberação, seu limite de profissionais será atualizado automaticamente.
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  setSubmittedRequest(null);
                  setNotes("");
                }}
              >
                Fazer outra solicitação
              </Button>
              <Button onClick={() => navigate(isAuthenticated ? "/admin" : "/")}>
                {isAuthenticated ? "Voltar ao meu painel" : "Voltar à página inicial"}
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Seletor de Adicional + Resumo */}
            <div className="lg:col-span-5 space-y-4 min-w-0">
              <div className="space-y-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block">
                  1. Escolha o adicional desejado
                </span>

                <button
                  type="button"
                  onClick={() => handleSelectType("extra_user")}
                  className={`w-full text-left p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3.5 ${
                    addonType === "extra_user"
                      ? "border-primary bg-primary/5 shadow-sm"
                      : "border-border bg-card hover:border-primary/40"
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      addonType === "extra_user"
                        ? "bg-primary text-white"
                        : "bg-secondary text-primary"
                    }`}
                  >
                    <UserPlus className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif font-bold text-base">Novo Usuário (Extra)</span>
                      <Badge variant="outline" className="text-[10px] shrink-0">
                        R$ {extraUserPrice.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}/mês
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Adicione mais profissionais ao seu plano Essencial ou atual sem precisar fazer upgrade de plano.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectType("whatsapp_ai")}
                  className={`w-full text-left p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3.5 ${
                    addonType === "whatsapp_ai"
                      ? "border-primary bg-primary/5 shadow-sm"
                      : "border-border bg-card hover:border-primary/40"
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      addonType === "whatsapp_ai"
                        ? "bg-primary text-white"
                        : "bg-secondary text-primary"
                    }`}
                  >
                    <Bot className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif font-bold text-base">WhatsApp com IA</span>
                      <Badge variant="purple" className="text-[10px] shrink-0">
                        Sob orçamento
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Atendimento automatizado 24h, lembretes inteligentes e confirmações via WhatsApp integrados à sua agenda.
                    </p>
                  </div>
                </button>
              </div>

              {/* Card de Resumo Dinâmico */}
              <div className="p-5 rounded-2xl border border-border bg-card space-y-3 shadow-xs">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Resumo da Solicitação
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Item selecionado:</span>
                  <span className="font-semibold">
                    {addonType === "extra_user" ? "Novo Usuário (Extra)" : "WhatsApp com IA"}
                  </span>
                </div>
                {currentPlan && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Plano atual:</span>
                    <span className="font-semibold">{currentPlan}</span>
                  </div>
                )}
                {addonType === "extra_user" ? (
                  <>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Quantidade:</span>
                      <span className="font-semibold">
                        {quantity} {quantity === 1 ? "usuário extra" : "usuários extras"}
                      </span>
                    </div>
                    <div className="pt-3 border-t border-border flex items-baseline justify-between">
                      <span className="text-xs font-medium text-muted-foreground">
                        Valor adicional mensal
                      </span>
                      <span className="font-serif text-2xl font-bold text-primary">
                        R$ {estimatedTotal.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        <span className="text-xs font-sans font-normal text-muted-foreground">/mês</span>
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="pt-3 border-t border-border text-xs text-muted-foreground leading-relaxed">
                    Nossa equipe técnica entrará em contato para apresentar a proposta comercial, validar o número e ativar o WhatsApp com IA no seu espaço.
                  </div>
                )}
              </div>
            </div>

            {/* Formulário de Orçamento */}
            <div className="lg:col-span-7 min-w-0">
              <form
                onSubmit={handleSubmit}
                className="bg-card border border-border rounded-3xl p-5 sm:p-8 space-y-4 shadow-sm"
              >
                <div>
                  <h2 className="font-serif text-xl font-bold">2. Seus dados para contato</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Preencha os campos abaixo. Nossa equipe será avisada automaticamente.
                  </p>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs"
                  >
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-foreground block mb-1.5">
                      Nome *
                    </label>
                    <Input
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Seu nome completo"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-foreground block mb-1.5">
                      Empresa / Salão *
                    </label>
                    <Input
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Nome do seu espaço"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-foreground block mb-1.5">
                      Contato (WhatsApp ou E-mail) *
                    </label>
                    <Input
                      required
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                      placeholder="(11) 99999-9999 ou seu@email.com"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-foreground block mb-1.5">
                      Tipo de adicional *
                    </label>
                    <select
                      aria-label="Tipo de adicional"
                      value={addonType}
                      onChange={(e) => handleSelectType(e.target.value as AddonType)}
                      className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                    >
                      <option value="extra_user">Novo usuário (extra)</option>
                      <option value="whatsapp_ai">WhatsApp com IA</option>
                    </select>
                  </div>
                </div>

                {addonType === "extra_user" && (
                  <div>
                    <label className="text-xs font-semibold text-foreground block mb-1.5">
                      Quantidade de usuários extras *
                    </label>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="inline-flex items-center gap-2 border border-border rounded-xl p-1 bg-background">
                        <button
                          type="button"
                          aria-label="Diminuir quantidade"
                          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                          className="w-8 h-8 rounded-lg bg-secondary hover:bg-muted flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          required
                          value={quantity}
                          onChange={(e) => {
                            const v = parseInt(e.target.value, 10);
                            setQuantity(Number.isNaN(v) ? 1 : Math.max(1, Math.min(100, v)));
                          }}
                          className="w-16 text-center font-bold text-sm bg-transparent outline-none"
                        />
                        <button
                          type="button"
                          aria-label="Aumentar quantidade"
                          onClick={() => setQuantity((q) => Math.min(100, q + 1))}
                          className="w-8 h-8 rounded-lg bg-secondary hover:bg-muted flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        Valor adicional:{" "}
                        <strong className="text-primary">
                          R$ {estimatedTotal.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/mês
                        </strong>
                      </span>
                    </div>
                  </div>
                )}

                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1.5">
                    Observações
                  </label>
                  <textarea
                    rows={4}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={
                      addonType === "extra_user"
                        ? "Ex.: Preciso liberar mais 2 profissionais ainda esta semana..."
                        : "Ex.: Volume médio de atendimentos mensais, dúvidas sobre a integração do WhatsApp com IA..."
                    }
                    className="w-full rounded-xl border border-border bg-background p-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 resize-none placeholder:text-muted-foreground"
                  />
                </div>

                <Button
                  type="submit"
                  size="lg"
                  disabled={submitting}
                  className="w-full min-h-12 font-bold bg-gradient-to-r from-[#C86D7D] to-[#B55969] hover:opacity-95 text-white border-0 shadow-md"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Enviando solicitação...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" /> Enviar solicitação de orçamento
                    </>
                  )}
                </Button>
              </form>
            </div>
          </div>
        )}
      </main>

      <ProviderFooter />
    </div>
  );
}
