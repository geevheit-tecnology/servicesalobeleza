import { useState } from "react";
import { Sparkles, Upload, Check, Loader2, Palette } from "lucide-react";
import { Button } from "@/components/ui";
import { optimizeImage, PRESETS } from "@/utils/imageOptimizer";
import { formatCurrency } from "@/utils/formatters";

export function InstagramAIManager({
  initialInstagram,
  onApplied,
}: {
  initialInstagram?: string;
  onApplied: () => void;
}) {
  const apiBase = import.meta.env.VITE_API_URL || "http://localhost:3050";
  const [instagramHandle, setInstagramHandle] = useState(initialInstagram || "");
  const [bioText, setBioText] = useState("");
  const [priceListText, setPriceListText] = useState("");
  const [images, setImages] = useState<string[]>([]);

  const [generating, setGenerating] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [suggestion, setSuggestion] = useState<any>(null);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    try {
      const converted = await Promise.all(files.slice(0, 6 - images.length).map((f) => optimizeImage(f, PRESETS.gallery)));
      setImages((prev) => [...prev, ...converted].slice(0, 6));
    } catch {
      setError("Erro ao processar uma das imagens.");
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setError("");
    setSuccess("");
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${apiBase}/api/salon/instagram-ai/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ instagramHandle, bioText, priceListText }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Não foi possível gerar sugestões.");
      setSuggestion(data);
    } catch (err: any) {
      setError(err.message || "Erro ao gerar sugestão.");
    } finally {
      setGenerating(false);
    }
  };

  const handleApply = async () => {
    if (!suggestion) return;
    setApplying(true);
    setError("");
    setSuccess("");
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${apiBase}/api/salon/instagram-ai/apply`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          instagramHandle,
          mainColor: suggestion.suggestedColor,
          galleryImages: images,
          services: suggestion.services || [],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Erro ao aplicar alterações.");
      setSuccess(`Identidade aplicada! ${data.createdServices || 0} serviço(s) importado(s) para o catálogo.`);
      onApplied();
    } catch (err: any) {
      setError(err.message || "Erro ao aplicar.");
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="pt-4 border-t border-border space-y-4">
      <div>
        <h4 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-primary" /> Modo Instagram com IA
        </h4>
        <p className="text-[11px] text-muted-foreground">
          Cole sua bio e tabela de preços do Instagram + fotos para gerar serviços, cor da marca e galeria automaticamente.
        </p>
      </div>

      {error && <p className="text-xs text-red-600">{error}</p>}
      {success && <p className="text-xs text-emerald-600 font-medium">{success}</p>}

      <div className="space-y-3 p-3.5 rounded-xl bg-muted/25 border border-border">
        <input
          value={instagramHandle}
          onChange={(e) => setInstagramHandle(e.target.value)}
          placeholder="@seuinstagram"
          className="w-full h-9 rounded-lg border border-border px-3 text-xs bg-background"
        />
        <textarea
          rows={2}
          value={bioText}
          onChange={(e) => setBioText(e.target.value)}
          placeholder="Cole aqui a bio ou descrição do seu Instagram..."
          className="w-full rounded-lg border border-border p-2.5 text-xs bg-background"
        />
        <textarea
          rows={3}
          value={priceListText}
          onChange={(e) => setPriceListText(e.target.value)}
          placeholder={"Cole sua tabela de preços (1 por linha):\nCorte Feminino - R$ 80,00 (60 min)\nAlongamento em Gel - R$ 180,00"}
          className="w-full rounded-lg border border-border p-2.5 text-xs bg-background"
        />

        <div className="flex flex-wrap items-center gap-2">
          {images.map((img, idx) => (
            <img key={idx} src={img} alt={`Foto ${idx + 1}`} className="w-12 h-12 rounded-lg object-cover border border-border" />
          ))}
          {images.length < 6 && (
            <label className="px-3 py-1.5 rounded-lg border border-dashed border-border text-xs text-muted-foreground hover:border-primary cursor-pointer flex items-center gap-1.5">
              <input type="file" accept="image/*" multiple className="hidden" onChange={handleImageUpload} />
              <Upload className="w-3.5 h-3.5" /> Fotos ({images.length}/6)
            </label>
          )}
        </div>

        <Button type="button" size="sm" onClick={handleGenerate} disabled={generating} className="w-full text-xs">
          {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" /> : <Sparkles className="w-3.5 h-3.5 mr-1" />}
          Gerar Sugestão com IA
        </Button>
      </div>

      {suggestion && (
        <div className="p-3.5 rounded-xl border border-primary/30 bg-primary/5 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-foreground">{suggestion.headline}</span>
            <span className="inline-flex items-center gap-1 text-[11px]">
              <Palette className="w-3.5 h-3.5" />
              <span className="w-3.5 h-3.5 rounded-full inline-block border" style={{ background: suggestion.suggestedColor }} />
            </span>
          </div>
          <p className="text-muted-foreground">{suggestion.bio}</p>
          {Array.isArray(suggestion.services) && suggestion.services.length > 0 && (
            <div className="space-y-1">
              <div className="font-semibold text-foreground">Serviços identificados ({suggestion.services.length}):</div>
              {suggestion.services.map((s: any, idx: number) => (
                <div key={idx} className="flex justify-between text-[11px] text-muted-foreground">
                  <span>{s.name} ({s.duration} min)</span>
                  <span className="font-semibold text-foreground">{formatCurrency(s.price)}</span>
                </div>
              ))}
            </div>
          )}
          <Button type="button" size="sm" onClick={handleApply} disabled={applying} className="w-full text-xs">
            <Check className="w-3.5 h-3.5 mr-1" /> {applying ? "Aplicando..." : "Aplicar na Minha Página"}
          </Button>
        </div>
      )}
    </div>
  );
}
