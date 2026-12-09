import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Search, MapPin, Navigation, Star, Sparkles, Loader2, ArrowRight, ArrowLeft } from "lucide-react";
import { Button, Badge } from "@/components/ui";
import { BrandLogo } from "@/components/BrandLogo";
import { formatCurrency } from "@/utils/formatters";

interface SalonCardItem {
  id: string;
  slug: string;
  name: string;
  logo?: string | null;
  cover?: string | null;
  mainColor?: string | null;
  city: string;
  district: string;
  state: string;
  addressLine: string;
  distanceKm?: number | null;
  minPrice: number;
  servicesCount: number;
  topServices: { id: string; name: string; price: number; duration: number; category: string }[];
  rating: number;
  reviewsCount: number;
}

const CATEGORIES = [
  { id: "todos", label: "Todos" },
  { id: "estética", label: "Estética" },
  { id: "unha", label: "Unhas & Gel" },
  { id: "bronze", label: "Bronzeamento" },
  { id: "cílio", label: "Cílios & Sobrancelha" },
  { id: "cabelo", label: "Cabelos" },
  { id: "massag", label: "Massoterapia & SPA" },
];

export default function Marketplace() {
  const navigate = useNavigate();
  const apiBase = import.meta.env.VITE_API_URL || "http://localhost:3050";

  const [query, setQuery] = useState("");
  const [city, setCity] = useState("");
  const [category, setCategory] = useState("todos");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState("");

  const [salons, setSalons] = useState<SalonCardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchSalons = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (city.trim()) params.set("city", city.trim());
      if (category && category !== "todos") params.set("category", category);
      if (coords) {
        params.set("lat", String(coords.lat));
        params.set("lng", String(coords.lng));
      }
      const res = await fetch(`${apiBase}/api/public/marketplace?${params.toString()}`);
      if (!res.ok) throw new Error("Não foi possível carregar os estabelecimentos.");
      const data = await res.json();
      setSalons(Array.isArray(data.salons) ? data.salons : []);
    } catch (err: any) {
      setError(err.message || "Erro ao buscar estabelecimentos.");
    } finally {
      setLoading(false);
    }
  }, [apiBase, query, city, category, coords]);

  useEffect(() => {
    const t = setTimeout(fetchSalons, 220);
    return () => clearTimeout(t);
  }, [fetchSalons]);

  const handleUseLocation = () => {
    setGeoError("");
    if (!navigator.geolocation) {
      setGeoError("Seu navegador não suporta geolocalização.");
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGeoLoading(false);
      },
      () => {
        setGeoError("Não foi possível obter sua localização. Você pode filtrar por cidade.");
        setGeoLoading(false);
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  return (
    <div className="min-h-screen bg-[#FDFBF9] text-[#1F1A1C] flex flex-col">
      <header className="sticky top-0 z-30 bg-[#FDFBF9]/90 backdrop-blur-xl border-b border-[#EFE4E6]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="flex items-center gap-2.5 text-left cursor-pointer group"
            title="Voltar para o site LotusControl"
          >
            <BrandLogo className="w-9 h-9 rounded-xl group-hover:scale-105 transition-transform" />
            <div>
              <div className="font-serif text-lg font-bold tracking-tight leading-tight group-hover:text-[#9F4356] transition-colors">LotusControl</div>
              <div className="text-[10px] uppercase tracking-wider text-[#8C7A7F] font-medium">
                Encontre e agende perto de você
              </div>
            </div>
          </button>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => navigate("/")}
              className="rounded-xl text-xs font-semibold text-[#5E5054] hover:text-[#9F4356] hover:bg-rose-50/70"
            >
              <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
              <span className="hidden sm:inline">Voltar ao site</span>
              <span className="sm:hidden">Voltar</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleUseLocation}
              disabled={geoLoading}
              className="rounded-xl border-[#EFE4E6] bg-white text-xs font-semibold"
            >
              {geoLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
              ) : (
                <Navigation className="w-3.5 h-3.5 text-[#C86D7D] mr-1.5" />
              )}
              {coords ? "Localização ativa" : "Perto de mim"}
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 w-full space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <Badge className="bg-rose-50 text-[#9F4356] border border-rose-200/70 font-semibold text-xs">
            <Sparkles className="w-3.5 h-3.5 mr-1 text-[#C86D7D]" /> Agendamento Online 24h
          </Badge>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold tracking-tight">
            Encontre espaços de beleza e bem-estar
          </h1>
          <p className="text-sm sm:text-base text-[#6E6266]">
            Busque por procedimento, nome do espaço ou cidade e reserve seu horário online em segundos.
          </p>
        </div>

        <div className="bg-white border border-[#EFE4E6] rounded-3xl p-3 sm:p-4 shadow-sm space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-7 relative">
              <Search className="w-4 h-4 text-[#8C7A7F] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar salão, procedimento (ex: alongamento, drenagem)..."
                className="w-full h-11 rounded-2xl border border-[#EFE4E6] bg-[#FDFBF9] pl-10 pr-3 text-sm outline-none focus:border-[#C86D7D]"
              />
            </div>
            <div className="sm:col-span-5 relative">
              <MapPin className="w-4 h-4 text-[#8C7A7F] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Filtrar por cidade (ex: São Paulo)"
                className="w-full h-11 rounded-2xl border border-[#EFE4E6] bg-[#FDFBF9] pl-10 pr-3 text-sm outline-none focus:border-[#C86D7D]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  category === cat.id
                    ? "bg-gradient-to-r from-[#C86D7D] to-[#B55969] text-white shadow-xs"
                    : "bg-[#FAF3F4] text-[#5E5054] hover:bg-rose-100/70"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {geoError && <p className="text-xs text-amber-700 px-1">{geoError}</p>}
        </div>

        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-sm text-[#6E6266]">
            <Loader2 className="w-5 h-5 animate-spin text-[#C86D7D]" /> Buscando estabelecimentos...
          </div>
        ) : error ? (
          <div className="p-6 rounded-2xl bg-red-50 border border-red-200 text-center text-sm text-red-700">
            {error}
          </div>
        ) : salons.length === 0 ? (
          <div className="py-16 px-6 rounded-3xl border border-[#EFE4E6] bg-white text-center space-y-2">
            <p className="font-serif text-lg font-semibold text-[#1F1A1C]">
              Nenhum estabelecimento encontrado para este filtro
            </p>
            <p className="text-xs text-[#6E6266]">
              Tente limpar a busca ou escolher outra categoria/cidade.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {salons.map((salon) => (
              <article
                key={salon.id}
                className="rounded-3xl overflow-hidden bg-white border border-[#EFE4E6] shadow-xs hover:shadow-xl hover:border-[#D98A98] transition-all duration-300 flex flex-col"
              >
                <div className="h-40 relative bg-gradient-to-br from-[#F9E8EC] to-[#EBCAD1] overflow-hidden">
                  {salon.cover ? (
                    <img src={salon.cover} alt={salon.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center opacity-40">
                      <BrandLogo className="w-16 h-16 rounded-2xl" />
                    </div>
                  )}
                  {typeof salon.distanceKm === "number" && (
                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/70 text-white text-[11px] font-bold backdrop-blur-sm flex items-center gap-1">
                      <Navigation className="w-3 h-3" /> {salon.distanceKm} km
                    </span>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-3">
                      {salon.logo ? (
                        <img
                          src={salon.logo}
                          alt={salon.name}
                          className="w-11 h-11 rounded-xl object-cover border border-[#EFE4E6] shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-xl bg-rose-50 text-[#9F4356] font-serif font-bold text-lg flex items-center justify-center shrink-0">
                          {salon.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h2 className="font-serif text-lg font-bold text-[#1F1A1C] truncate">{salon.name}</h2>
                        <div className="text-xs text-[#6E6266] flex items-center gap-1 truncate">
                          <MapPin className="w-3.5 h-3.5 text-[#C86D7D] shrink-0" />
                          <span className="truncate">{salon.addressLine || "Atendimento com hora marcada"}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1">
                      {salon.reviewsCount > 0 ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                          {salon.rating} ({salon.reviewsCount})
                        </span>
                      ) : (
                        <span className="text-[#8C7A7F]">Espaço verificado</span>
                      )}
                      {salon.minPrice > 0 && (
                        <span className="font-bold text-[#9F4356]">
                          A partir de {formatCurrency(salon.minPrice)}
                        </span>
                      )}
                    </div>

                    {salon.topServices.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {salon.topServices.slice(0, 3).map((svc) => (
                          <span
                            key={svc.id}
                            className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#FAF3F4] text-[#5E5054] border border-[#EFE4E6] truncate max-w-full"
                          >
                            {svc.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <Button
                    onClick={() => navigate(`/s/${salon.slug}`)}
                    className="w-full rounded-xl bg-gradient-to-r from-[#C86D7D] to-[#B55969] text-white border-0 font-bold"
                  >
                    Agendar agora <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      <footer className="border-t border-[#EFE4E6] py-6 text-center text-xs text-[#8C7A7F] space-y-2">
        <div>
          <button
            type="button"
            onClick={() => navigate("/")}
            className="text-[#9F4356] hover:underline font-medium cursor-pointer"
          >
            ← Voltar para a página inicial do LotusControl
          </button>
        </div>
        <div>© 2026 LotusControl · Agendamento Online Inteligente</div>
      </footer>
    </div>
  );
}
