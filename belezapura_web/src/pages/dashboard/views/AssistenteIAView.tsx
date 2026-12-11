import { useEffect, useState } from "react";
import {
  Sparkles,
  Copy,
  Check,
  Loader2,
  MessageCircle,
  Scissors,
  Megaphone,
  UserCheck,
  ExternalLink,
} from "lucide-react";
import { Button, Badge, Card } from "@/components/ui";
import { api } from "@/lib/api";

type AITask = "bio" | "service_desc" | "whatsapp_reminder" | "promo";
type AITone = "acolhedor" | "elegante" | "direto";

const TASKS: { id: AITask; label: string; desc: string; placeholder: string; icon: any }[] = [
  {
    id: "bio",
    label: "Bio da Página & Instagram",
    desc: "Texto de apresentação pronto para sua bio e página do salão.",
    placeholder: "Ex.: Alongamento em gel, esmaltação e spa dos pés",
    icon: UserCheck,
  },
  {
    id: "service_desc",
    label: "Descrição de Serviço",
    desc: "Texto atrativo para destacar um procedimento no seu catálogo.",
    placeholder: "Ex.: Bronzeamento com fita (1h30) com hidratação pós-sol",
    icon: Scissors,
  },
  {
    id: "whatsapp_reminder",
    label: "Lembrete no WhatsApp",
    desc: "Mensagem educada para confirmar presença e evitar faltas.",
    placeholder: "Ex.: Alongamento em gel amanhã às 14h",
    icon: MessageCircle,
  },
  {
    id: "promo",
    label: "Campanha / Promoção",
    desc: "Texto curto para reativar clientes ou divulgar vagas abertas.",
    placeholder: "Ex.: 15% OFF em drenagem linfática de terça a quinta",
    icon: Megaphone,
  },
];

export function AssistenteIAView() {
  const [task, setTask] = useState<AITask>("bio");
  const [tone, setTone] = useState<AITone>("acolhedor");
  const [topic, setTopic] = useState("");
  const [result, setResult] = useState("");
  const [source, setSource] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [usage, setUsage] = useState<{
    limit: number;
    used: number;
    remaining: number;
    month: string;
    plan: string;
    providerMode: string;
  } | null>(null);

  useEffect(() => {
    api<any>("/salon/ai-assistant/usage")
      .then(setUsage)
      .catch(() => {});
  }, []);

  const currentTask = TASKS.find((t) => t.id === task) || TASKS[0];

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");
    setCopied(false);

    try {
      const data = await api<any>("/salon/ai-assistant/generate", {
        method: "POST",
        body: JSON.stringify({ task, topic: topic.trim(), tone }),
      });
      setResult(data.text || "");
      setSource(data.source || "local");
      if (data.usage) setUsage(data.usage);
    } catch (err: any) {
      setError(err.message || "Não foi possível gerar o texto agora.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!result) return;
    navigator.clipboard?.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="w-full max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-foreground">
              Assistente IA Básico
            </h1>
            <Badge className="bg-primary/10 text-primary border-primary/20 text-xs">
              Incluso em todos os planos
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Crie textos prontos para bio, descrição de serviços, lembretes e campanhas de WhatsApp em segundos.
          </p>
        </div>

        {usage && (
          <div className="px-3.5 py-2 rounded-xl bg-secondary border border-border text-xs shrink-0">
            <div className="text-muted-foreground">Franquia do mês ({usage.month})</div>
            <div className="font-bold text-foreground">
              {usage.remaining} de {usage.limit} gerações restantes
            </div>
          </div>
        )}
      </div>

      {/* Seletor de Tarefas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {TASKS.map((item) => {
          const Icon = item.icon;
          const active = task === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTask(item.id)}
              className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col gap-2 ${
                active
                  ? "border-primary bg-primary/5 shadow-xs"
                  : "border-border bg-card hover:border-primary/40"
              }`}
            >
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                  active ? "bg-primary text-white" : "bg-secondary text-primary"
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="font-semibold text-sm text-foreground">{item.label}</div>
              <div className="text-[11px] text-muted-foreground leading-relaxed">{item.desc}</div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Formulário */}
        <Card className="lg:col-span-6 p-5 space-y-4">
          <form onSubmit={handleGenerate} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-foreground block mb-1.5">
                Sobre o que você quer escrever?
              </label>
              <textarea
                rows={3}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder={currentTask.placeholder}
                maxLength={300}
                className="w-full rounded-xl border border-border bg-background p-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 resize-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground block mb-1.5">
                Tom de voz
              </label>
              <div className="grid grid-cols-3 gap-2">
                {([
                  ["acolhedor", "Acolhedor"],
                  ["elegante", "Elegante"],
                  ["direto", "Direto"],
                ] as const).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTone(key)}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                      tone === key
                        ? "bg-primary text-white border-primary"
                        : "bg-background text-muted-foreground border-border hover:text-foreground"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                {error}
              </div>
            )}

            <Button
              type="submit"
              disabled={loading || (usage !== null && usage.remaining <= 0)}
              className="w-full min-h-11 font-bold gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Gerando texto...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" /> Gerar com Assistente IA
                </>
              )}
            </Button>
          </form>
        </Card>

        {/* Resultado */}
        <Card className="lg:col-span-6 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Texto Gerado
            </span>
            {source && (
              <Badge variant="outline" className="text-[10px]">
                {source === "gemini"
                  ? "IA Gemini"
                  : source === "groq"
                  ? "IA Groq"
                  : "Assistente Rápido"}
              </Badge>
            )}
          </div>

          {result ? (
            <>
              <div className="p-4 rounded-2xl bg-muted/30 border border-border text-sm text-foreground whitespace-pre-line leading-relaxed min-h-[140px]">
                {result}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" onClick={handleCopy} className="flex-1 gap-1.5">
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? "Copiado!" : "Copiar texto"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(result)}`, "_blank")}
                  className="flex-1 gap-1.5"
                >
                  <ExternalLink className="w-4 h-4" /> Enviar no WhatsApp
                </Button>
              </div>
            </>
          ) : (
            <div className="p-8 rounded-2xl border border-dashed border-border text-center text-xs text-muted-foreground space-y-2 min-h-[160px] flex flex-col items-center justify-center">
              <Sparkles className="w-6 h-6 text-primary/60" />
              <p>Escolha um tipo de texto ao lado e clique em <strong>Gerar com Assistente IA</strong>.</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
