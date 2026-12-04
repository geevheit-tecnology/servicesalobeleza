import { useState, useEffect } from "react";
import { Sparkles, Plus, Trash2, Upload, Loader2 } from "lucide-react";
import { Button } from "@/components/ui";
import { optimizeImage, PRESETS } from "@/utils/imageOptimizer";
import { formatCurrency } from "@/utils/formatters";

interface ShopLookItem {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  serviceId: string;
  professionalId?: string | null;
  displayOrder: number;
  active: boolean;
}

export function ShopLookManager({
  services,
  professionals,
}: {
  services: any[];
  professionals: any[];
}) {
  const apiBase = import.meta.env.VITE_API_URL || "http://localhost:3050";
  const [items, setItems] = useState<ShopLookItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [professionalId, setProfessionalId] = useState("");

  const loadItems = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${apiBase}/api/salon/shop-look`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setItems(Array.isArray(data.items) ? data.items : []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, []);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const base64 = await optimizeImage(file, PRESETS.gallery);
      setImageUrl(base64);
    } catch {
      setError("Não foi possível processar a imagem.");
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!title.trim() || !imageUrl || !serviceId) {
      setError("Informe foto, título e serviço vinculado.");
      return;
    }
    setSaving(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${apiBase}/api/salon/shop-look`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          imageUrl,
          serviceId,
          professionalId: professionalId || null,
          displayOrder: items.length,
          active: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Erro ao adicionar look.");
      setTitle("");
      setDescription("");
      setImageUrl("");
      setServiceId("");
      setProfessionalId("");
      await loadItems();
    } catch (err: any) {
      setError(err.message || "Erro ao salvar item.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Remover esta foto da vitrine Shop the Look?")) return;
    const token = localStorage.getItem("token");
    const res = await fetch(`${apiBase}/api/salon/shop-look/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }
  };

  const findService = (id: string) => services.find((s: any) => s.id === id);

  return (
    <div className="pt-4 border-t border-border space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-primary" /> Shop the Look (Vitrine Agendável)
          </h4>
          <p className="text-[11px] text-muted-foreground">
            Vincule fotos reais a serviços do seu catálogo para a cliente agendar direto pela foto.
          </p>
        </div>
      </div>

      <form onSubmit={handleCreate} className="space-y-3 p-3.5 rounded-xl bg-muted/25 border border-border">
        {error && <p className="text-xs text-red-600">{error}</p>}

        <div className="flex items-center gap-3">
          {imageUrl ? (
            <img src={imageUrl} alt="Prévia" className="w-16 h-16 rounded-xl object-cover border border-border shrink-0" />
          ) : (
            <label className="w-16 h-16 rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center cursor-pointer hover:border-primary/60 text-muted-foreground shrink-0">
              <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
              <Upload className="w-4 h-4" />
              <span className="text-[9px] mt-0.5">Foto</span>
            </label>
          )}
          <div className="flex-1 space-y-2 min-w-0">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Nome do look (ex: Alongamento Baby Boomer)"
              maxLength={120}
              className="w-full h-9 rounded-lg border border-border px-3 text-xs bg-background outline-none focus:border-primary"
            />
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descrição curta (opcional)"
              maxLength={300}
              className="w-full h-9 rounded-lg border border-border px-3 text-xs bg-background outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <select
            value={serviceId}
            onChange={(e) => setServiceId(e.target.value)}
            className="h-9 rounded-lg border border-border px-2.5 text-xs bg-background outline-none focus:border-primary"
          >
            <option value="">Selecione o serviço vinculado *</option>
            {services.map((s: any) => (
              <option key={s.id} value={s.id}>
                {s.name} — {formatCurrency(s.price)}
              </option>
            ))}
          </select>

          <select
            value={professionalId}
            onChange={(e) => setProfessionalId(e.target.value)}
            className="h-9 rounded-lg border border-border px-2.5 text-xs bg-background outline-none focus:border-primary"
          >
            <option value="">Qualquer profissional (opcional)</option>
            {professionals.map((p: any) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between gap-2">
          {imageUrl && (
            <button
              type="button"
              onClick={() => setImageUrl("")}
              className="text-xs text-muted-foreground hover:text-foreground underline cursor-pointer"
            >
              Trocar foto
            </button>
          )}
          <Button type="submit" size="sm" disabled={saving} className="ml-auto text-xs">
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            Adicionar Look
          </Button>
        </div>
      </form>

      {loading ? (
        <p className="text-xs text-muted-foreground">Carregando vitrine...</p>
      ) : items.length === 0 ? (
        <p className="text-xs text-muted-foreground">Nenhum look cadastrado ainda.</p>
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          {items.map((item) => {
            const svc = findService(item.serviceId);
            return (
              <div key={item.id} className="rounded-xl border border-border overflow-hidden bg-background">
                <div className="aspect-square relative bg-muted">
                  <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    aria-label="Remover look"
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/65 text-white flex items-center justify-center hover:bg-red-600 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="p-2">
                  <div className="text-xs font-semibold truncate text-foreground">{item.title}</div>
                  {svc && (
                    <div className="text-[11px] text-primary font-medium truncate">
                      {svc.name} · {formatCurrency(svc.price)}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
