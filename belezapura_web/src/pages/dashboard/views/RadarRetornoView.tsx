import { useState, useEffect } from "react";
import { RotateCcw, Send, MessageCircle, Copy, Check, Loader2, Users } from "lucide-react";
import { Button, Badge } from "@/components/ui";
import { formatCurrency } from "@/utils/formatters";

export function RadarRetornoView() {
  const apiBase = import.meta.env.VITE_API_URL || "http://localhost:3050";
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [defaultDays, setDefaultDays] = useState(30);
  const [messageTemplate, setMessageTemplate] = useState("");
  const [autoSend, setAutoSend] = useState(false);
  const [returnLink, setReturnLink] = useState("");
  const [whatsappEnabled, setWhatsappEnabled] = useState(false);
  const [eligible, setEligible] = useState<any[]>([]);
  const [dispatches, setDispatches] = useState<any[]>([]);

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${apiBase}/api/salon/return-radar`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Erro ao carregar Radar de Retorno.");
      if (data.config) {
        setDefaultDays(Number(data.config.defaultDays || 30));
        setMessageTemplate(data.config.messageTemplate || "");
        setAutoSend(Boolean(data.config.autoSend));
      }
      setReturnLink(data.returnLink || "");
      setWhatsappEnabled(Boolean(data.whatsappEnabled));
      setEligible(Array.isArray(data.eligible) ? data.eligible : []);
      setDispatches(Array.isArray(data.dispatches) ? data.dispatches : []);
    } catch (err: any) {
      setError(err.message || "Falha ao carregar dados.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${apiBase}/api/salon/return-radar/config`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ defaultDays, messageTemplate, autoSend }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Erro ao salvar configuração.");
      setSuccess("Configuração do Radar de Retorno salva!");
      await loadData();
    } catch (err: any) {
      setError(err.message || "Erro ao salvar.");
    } finally {
      setSaving(false);
    }
  };

  const handleDispatch = async (client: any, channel: "auto" | "manual") => {
    setSendingId(client.id);
    setError("");
    setSuccess("");
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${apiBase}/api/salon/return-radar/dispatch`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          clientId: client.id,
          channel,
          message: client.suggestedMessage,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Erro ao enviar lembrete de retorno.");

      if (channel === "manual" && data.whatsappUrl) {
        window.open(data.whatsappUrl, "_blank", "noopener,noreferrer");
      }
      setSuccess(`Lembrete registrado para ${client.name}!`);
      await loadData();
    } catch (err: any) {
      setError(err.message || "Erro ao processar disparo.");
    } finally {
      setSendingId(null);
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center text-muted-foreground gap-2">
        <Loader2 className="w-5 h-5 animate-spin" /> Carregando Radar de Retorno...
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold text-foreground flex items-center gap-2">
            <RotateCcw className="w-6 h-6 text-primary" /> Radar de Retorno
          </h2>
          <p className="text-sm text-muted-foreground">
            Recupere clientes que atingiram o intervalo ideal de retorno e ainda não reagendaram.
          </p>
        </div>
        {returnLink && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              navigator.clipboard?.writeText(returnLink);
              setCopiedLink(true);
              setTimeout(() => setCopiedLink(false), 2000);
            }}
          >
            {copiedLink ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            {copiedLink ? "Link copiado!" : "Copiar link de retorno"}
          </Button>
        )}
      </div>

      {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}
      {success && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">{success}</div>}

      <div className="grid lg:grid-cols-12 gap-6">
        <form onSubmit={handleSaveConfig} className="lg:col-span-5 bg-card border border-border rounded-2xl p-5 space-y-4 h-fit">
          <h3 className="font-semibold text-base text-foreground">Configuração de Recorrência</h3>
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1">
              Dias após última visita para acionar
            </label>
            <input
              type="number"
              min={7}
              max={365}
              value={defaultDays}
              onChange={(e) => setDefaultDays(Math.max(7, Number(e.target.value) || 30))}
              className="w-full h-10 rounded-xl border border-border px-3 text-sm bg-background outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1">
              Mensagem de retorno (use {"{{cliente}}"}, {"{{salao}}"}, {"{{dias}}"}, {"{{link}}"})
            </label>
            <textarea
              rows={4}
              value={messageTemplate}
              onChange={(e) => setMessageTemplate(e.target.value)}
              maxLength={800}
              className="w-full rounded-xl border border-border p-3 text-xs bg-background outline-none focus:border-primary"
            />
          </div>

          <label className="flex items-center justify-between text-xs p-3 rounded-xl bg-muted/30 border border-border cursor-pointer">
            <span>Preferir disparo automático via WhatsApp (quando ativo)</span>
            <input
              type="checkbox"
              checked={autoSend}
              onChange={(e) => setAutoSend(e.target.checked)}
              className="w-4 h-4"
            />
          </label>

          <Button type="submit" className="w-full" disabled={saving}>
            {saving ? "Salvando..." : "Salvar Configuração"}
          </Button>
        </form>

        <div className="lg:col-span-7 space-y-4">
          <div className="bg-card border border-border rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-base text-foreground flex items-center gap-2">
                <Users className="w-4 h-4 text-primary" /> Clientes Elegíveis ({eligible.length})
              </h3>
              <Badge variant={whatsappEnabled ? "success" : "outline"}>
                {whatsappEnabled ? "WhatsApp API ativo" : "Modo 1-clique WhatsApp"}
              </Badge>
            </div>

            {eligible.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">
                Nenhuma cliente elegível no momento para o ciclo de {defaultDays} dias.
              </p>
            ) : (
              <div className="space-y-3">
                {eligible.map((cl) => (
                  <div key={cl.id} className="p-3.5 rounded-xl border border-border bg-background flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-foreground">{cl.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {cl.daysSinceVisit} dias sem retorno · {cl.visits} visitas · {formatCurrency(cl.totalSpent)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {whatsappEnabled && (
                        <Button
                          size="sm"
                          disabled={sendingId === cl.id}
                          onClick={() => handleDispatch(cl, "auto")}
                        >
                          <Send className="w-3.5 h-3.5 mr-1" /> Enviar API
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={sendingId === cl.id || !cl.whatsappUrl}
                        onClick={() => handleDispatch(cl, "manual")}
                      >
                        <MessageCircle className="w-3.5 h-3.5 mr-1" /> WhatsApp
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {dispatches.length > 0 && (
            <div className="bg-card border border-border rounded-2xl p-5">
              <h4 className="font-semibold text-sm text-foreground mb-3">Últimos Disparos ({dispatches.length})</h4>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {dispatches.map((d) => (
                  <div key={d.id} className="text-xs p-2.5 rounded-lg bg-muted/25 border border-border flex items-center justify-between gap-2">
                    <span className="truncate text-muted-foreground">{d.message}</span>
                    <Badge variant={d.status === "sent" || d.status === "manual" ? "success" : "danger"} className="shrink-0">
                      {d.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
