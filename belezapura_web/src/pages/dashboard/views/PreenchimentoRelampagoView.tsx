import { useState, useEffect } from "react";
import { Zap, Users, Plus, Trash2, Copy, Check, Loader2, ExternalLink } from "lucide-react";
import { Button, Badge } from "@/components/ui";

export function PreenchimentoRelampagoView() {
  const apiBase = import.meta.env.VITE_API_URL || "http://localhost:3050";
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const [cancelledSlots, setCancelledSlots] = useState<any[]>([]);
  const [waitlist, setWaitlist] = useState<any[]>([]);
  const [offers, setOffers] = useState<any[]>([]);
  const [bookingBaseUrl, setBookingBaseUrl] = useState("");
  const [notifyLinks, setNotifyLinks] = useState<any[]>([]);

  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [preferredPeriod, setPreferredPeriod] = useState("qualquer");
  const [discountPercent, setDiscountPercent] = useState(15);

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${apiBase}/api/salon/flash-fill`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Erro ao carregar Preenchimento Relâmpago.");
      setCancelledSlots(Array.isArray(data.cancelledSlots) ? data.cancelledSlots : []);
      setWaitlist(Array.isArray(data.waitlist) ? data.waitlist : []);
      setOffers(Array.isArray(data.offers) ? data.offers : []);
      setBookingBaseUrl(data.bookingBaseUrl || "");
    } catch (err: any) {
      setError(err.message || "Falha ao carregar dados.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddWaitlist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim() || !clientPhone.trim()) return;
    setError("");
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${apiBase}/api/salon/flash-fill/waitlist`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          clientName: clientName.trim(),
          clientPhone: clientPhone.trim(),
          preferredPeriod,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Erro ao adicionar na lista.");
      setClientName("");
      setClientPhone("");
      await loadData();
    } catch (err: any) {
      setError(err.message || "Erro ao adicionar.");
    }
  };

  const handleDeleteWaitlist = async (id: string) => {
    const token = localStorage.getItem("token");
    const res = await fetch(`${apiBase}/api/salon/flash-fill/waitlist/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) setWaitlist((prev) => prev.filter((w) => w.id !== id));
  };

  const handleLaunchOffer = async (appt: any) => {
    setCreating(true);
    setError("");
    setSuccess("");
    setNotifyLinks([]);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${apiBase}/api/salon/flash-fill/offers`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          appointmentId: appt.id,
          serviceId: appt.serviceId,
          professionalId: appt.professionalId,
          slotDate: appt.date,
          discountPercent,
          expiresHours: 6,
          notifyWaitlist: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Erro ao publicar vaga relâmpago.");
      setSuccess("Campanha relâmpago criada! Compartilhe o link ou notifique a lista de espera.");
      setNotifyLinks(Array.isArray(data.notifications) ? data.notifications : []);
      await loadData();
    } catch (err: any) {
      setError(err.message || "Erro ao criar oferta.");
    } finally {
      setCreating(false);
    }
  };

  const handleCancelOffer = async (id: string) => {
    const token = localStorage.getItem("token");
    const res = await fetch(`${apiBase}/api/salon/flash-fill/offers/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) await loadData();
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center text-muted-foreground gap-2">
        <Loader2 className="w-5 h-5 animate-spin" /> Carregando Preenchimento Relâmpago...
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold text-foreground flex items-center gap-2">
            <Zap className="w-6 h-6 text-amber-500" /> Preenchimento Relâmpago
          </h2>
          <p className="text-sm text-muted-foreground">
            Transforme horários cancelados em campanhas rápidas para sua lista de espera sem duplicidade.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-muted-foreground">Desconto padrão:</span>
          <input
            type="number"
            min={0}
            max={70}
            value={discountPercent}
            onChange={(e) => setDiscountPercent(Math.min(70, Math.max(0, Number(e.target.value) || 0)))}
            className="w-16 h-9 rounded-lg border border-border px-2 text-center bg-background"
          />
          <span className="text-muted-foreground">%</span>
        </div>
      </div>

      {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}
      {success && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">{success}</div>}

      {notifyLinks.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-2">
          <div className="text-xs font-semibold text-amber-900">Disparos para Lista de Espera</div>
          <div className="flex flex-wrap gap-2">
            {notifyLinks.map((n, i) => (
              <div key={i} className="text-xs bg-white border border-amber-200 rounded-xl px-3 py-1.5 flex items-center gap-2">
                <span>{n.clientName}</span>
                {n.sentAuto ? (
                  <Badge variant="success">Enviado API</Badge>
                ) : n.whatsappUrl ? (
                  <a href={n.whatsappUrl} target="_blank" rel="noopener noreferrer" className="text-primary font-semibold underline flex items-center gap-1">
                    Enviar WhatsApp <ExternalLink className="w-3 h-3" />
                  </a>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
            <h3 className="font-semibold text-base text-foreground">Horários Cancelados Recuperáveis ({cancelledSlots.length})</h3>
            {cancelledSlots.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4">Nenhum horário cancelado futuro disponível no momento.</p>
            ) : (
              cancelledSlots.map((appt) => (
                <div key={appt.id} className="p-3.5 rounded-xl border border-border bg-background flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-foreground truncate">
                      {appt.service?.name || "Serviço"} · {appt.professional?.name || "Profissional"}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(appt.date).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
                    </div>
                  </div>
                  <Button size="sm" disabled={creating} onClick={() => handleLaunchOffer(appt)}>
                    <Zap className="w-3.5 h-3.5 mr-1" /> Lançar Vaga
                  </Button>
                </div>
              ))
            )}
          </div>

          <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
            <h3 className="font-semibold text-base text-foreground">Campanhas Ativas & Histórico ({offers.length})</h3>
            {offers.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4">Nenhuma campanha relâmpago criada.</p>
            ) : (
              offers.map((o) => {
                const claimUrl = `${bookingBaseUrl}?flash=${o.token}`;
                return (
                  <div key={o.id} className="p-3 rounded-xl border border-border bg-background flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-foreground">
                        {new Date(o.slotDate).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
                        {o.discountPercent > 0 ? ` · ${o.discountPercent}% OFF` : ""}
                      </div>
                      <div className="text-[11px] text-muted-foreground">Status: {o.status}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {(o.status === "open" || o.status === "held") && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              navigator.clipboard?.writeText(claimUrl);
                              setCopiedToken(o.token);
                              setTimeout(() => setCopiedToken(null), 2000);
                            }}
                          >
                            {copiedToken === o.token ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => handleCancelOffer(o.id)}>
                            <Trash2 className="w-3.5 h-3.5 text-red-500" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-6 bg-card border border-border rounded-2xl p-5 space-y-4 h-fit">
          <h3 className="font-semibold text-base text-foreground flex items-center gap-2">
            <Users className="w-4 h-4 text-primary" /> Lista de Espera ({waitlist.length})
          </h3>

          <form onSubmit={handleAddWaitlist} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="Nome da cliente"
              required
              className="h-9 rounded-lg border border-border px-2.5 text-xs bg-background"
            />
            <input
              value={clientPhone}
              onChange={(e) => setClientPhone(e.target.value)}
              placeholder="WhatsApp"
              required
              className="h-9 rounded-lg border border-border px-2.5 text-xs bg-background"
            />
            <div className="flex gap-1.5">
              <select
                value={preferredPeriod}
                onChange={(e) => setPreferredPeriod(e.target.value)}
                className="flex-1 h-9 rounded-lg border border-border px-2 text-xs bg-background"
              >
                <option value="qualquer">Qualquer horário</option>
                <option value="manha">Manhã</option>
                <option value="tarde">Tarde</option>
                <option value="noite">Noite</option>
              </select>
              <Button type="submit" size="sm">
                <Plus className="w-3.5 h-3.5" />
              </Button>
            </div>
          </form>

          <div className="space-y-2 max-h-80 overflow-y-auto">
            {waitlist.map((w) => (
              <div key={w.id} className="p-3 rounded-xl border border-border bg-background flex items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-semibold text-foreground">{w.clientName}</div>
                  <div className="text-muted-foreground">{w.clientPhone} · Período: {w.preferredPeriod} · {w.status}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteWaitlist(w.id)}
                  className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
