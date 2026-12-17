import { api } from "@/lib/api";
import { useState, useEffect } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import {
  LayoutDashboard, Store, Building2, CreditCard, Package, Users,
  Settings, TrendingUp, ArrowUpRight, ArrowDownRight, MoreHorizontal,
  CheckCircle, AlertCircle, XCircle, Clock, Sparkles, Plus, Search, LogOut,
  X, Moon, Sun, Megaphone, Shield, Download, Menu, Trash2, Wrench, Power, AlertTriangle
} from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";
import { Button, Badge, Avatar } from "@/components/ui";
import { BrandLogo } from "@/components/BrandLogo";
import { NotificationBell, type AppNotification } from "@/components/NotificationBell";

const NAV = [
  { id: "overview", label: "Visão geral", icon: LayoutDashboard },
  { id: "saloes", label: "Salões", icon: Store },
  { id: "assinaturas", label: "Assinaturas", icon: CreditCard },
  { id: "solicitacoes", label: "Solicitações Avulsas", icon: Sparkles },
  { id: "planos", label: "Planos", icon: Package },
  { id: "pagamentos", label: "Pagamentos", icon: CreditCard },
  { id: "usuarios", label: "Usuários & Permissões", icon: Users },
  { id: "auditoria", label: "Auditoria", icon: Shield },
  { id: "configuracoes", label: "Configurações", icon: Settings },
];

const tickets: any[] = [];

function StatCard({ label, value, sub, icon: Icon, trend, color = "primary" }: {
  label: string; value: string; sub?: string; icon: any; trend?: number; color?: string;
}) {
  const colors: Record<string, string> = {
    primary: "bg-primary/10 text-primary",
    purple: "bg-violet-100 text-violet-600",
    emerald: "bg-emerald-100 text-emerald-600",
    amber: "bg-amber-100 text-amber-600",
    sky: "bg-sky-100 text-sky-600",
    rose: "bg-rose-100 text-rose-600",
  };
  return (
    <div className="bg-card border border-border rounded-2xl p-5">
      <div className="flex items-start justify-between mb-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colors[color] || colors.primary}`}>
          <Icon className="w-5 h-5" />
        </div>
        {trend !== undefined && (
          <span className={`text-xs font-medium flex items-center gap-0.5 ${trend >= 0 ? "text-emerald-600" : "text-red-500"}`}>
            {trend >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
            {Math.abs(trend)}%
          </span>
        )}
      </div>
      <div className="font-serif text-2xl font-medium">{value}</div>
      <div className="text-muted-foreground text-xs mt-1">{label}</div>
      {sub && <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>}
    </div>
  );
}

const statusConfig: Record<string, { label: string; variant: "success" | "warning" | "danger" | "info" | "outline" }> = {
  active: { label: "Ativo", variant: "success" },
  trial: { label: "Trial", variant: "info" },
  late: { label: "Inadimplente", variant: "warning" },
  blocked: { label: "Bloqueado", variant: "danger" },
  cancelled: { label: "Cancelado", variant: "outline" },
  canceled: { label: "Cancelado", variant: "outline" },
  pending: { label: "Em Análise", variant: "warning" },
};

const normalizeStatus = (status?: string) => (status || "").toLowerCase();

const statusBadge = (status?: string) => {
  const normalized = normalizeStatus(status);
  return statusConfig[normalized] || { label: status || "Sem status", variant: "outline" as const };
};

function OverviewView({ overviewData, salonsData, plansData, onNavigate, onRefresh }: {
  overviewData: any;
  salonsData: any[];
  plansData: any[];
  onNavigate: (section: string) => void;
  onRefresh: () => void;
}) {
  if (!overviewData) return <div className="p-6 text-sm text-muted-foreground">Carregando indicadores da plataforma...</div>;
  if (overviewData.error) return <div className="p-6 text-red-500 font-medium">Erro ao carregar os dados: {overviewData.error}. Verifique o banco de dados.</div>;
  
  const {
    totalSalons,
    activeSubscriptions,
    trialSubscriptions,
    lateSubscriptions,
    totalAppointments,
    totalClients,
    mrrData,
    mrrValue,
    totalRevenueReceived,
    pendingRevenue,
  } = overviewData;

  const recentSalons = Array.isArray(salonsData) ? salonsData.slice(0, 6) : [];
  const activePlans = Array.isArray(plansData) ? plansData : [];

  return (
    <div className="p-4 sm:p-6 space-y-6">
      {/* Banner Executivo do Centro de Controle */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#FFF7F8] via-white to-[#FAF0F2] border border-rose-200/80 p-6 sm:p-7 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Sincronizado com Supabase em Tempo Real
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-foreground">
              Centro de Comando • LotusControl SaaS
            </h1>
            <p className="text-muted-foreground text-xs sm:text-sm max-w-2xl">
              Qualquer alteração em planos, preços, trials ou status de salões é gravada diretamente no banco de dados e refletida em todos os aparelhos imediatamente.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button variant="outline" size="sm" onClick={onRefresh} className="bg-white">
              ↻ Sincronizar Dados Agora
            </Button>
            <Button size="sm" onClick={() => onNavigate("planos")}>
              <Package className="w-4 h-4 mr-1.5" /> Gerenciar Planos
            </Button>
            <Button size="sm" variant="outline" onClick={() => onNavigate("assinaturas")} className="bg-white">
              <CreditCard className="w-4 h-4 mr-1.5" /> Conferir PIX
            </Button>
          </div>
        </div>
      </div>

      {/* KPIs Principais */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard 
          label="MRR (Receita Recorrente)" 
          value={`R$ ${(Number(mrrValue ?? 0)).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} 
          sub="Assinaturas ativas no mês" 
          icon={TrendingUp} 
          color="emerald" 
        />
        <StatCard 
          label="Caixa Total Confirmado" 
          value={`R$ ${(Number(totalRevenueReceived ?? 0)).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} 
          sub="Pagamentos Pix aprovados" 
          icon={CreditCard} 
          color="purple" 
        />
        <StatCard 
          label="A Receber (Em análise)" 
          value={`R$ ${(Number(pendingRevenue ?? 0)).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} 
          sub="Aguardando conferência de Pix" 
          icon={Clock} 
          color="amber" 
        />
        <StatCard
          label="Salões na Plataforma"
          value={String(totalSalons ?? 0)}
          sub={`${activeSubscriptions ?? 0} ativos · ${trialSubscriptions ?? 0} em trial`}
          icon={Store}
          color="primary"
        />
        <StatCard label="Assinaturas Ativas" value={String(activeSubscriptions ?? 0)} sub="Salões pagantes em dia" icon={CheckCircle} color="emerald" />
        <StatCard label="Em Trial Gratuito" value={String(trialSubscriptions ?? 0)} sub="Testando a plataforma" icon={Sparkles} color="sky" />
        <StatCard label="Inadimplentes / Bloq." value={String(lateSubscriptions ?? 0)} sub="Acesso suspenso" icon={AlertCircle} color="rose" />
        <StatCard label="Agendamentos & Clientes" value={`${totalAppointments ?? 0} / ${totalClients ?? 0}`} sub="Reservas e clientes atendidos" icon={Users} color="amber" />
      </div>

      {/* Distribuição Real por Plano + Evolução MRR */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-card border border-border rounded-3xl p-5 sm:p-6 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-serif font-bold text-lg">Desempenho por Plano no Banco</h3>
              <p className="text-xs text-muted-foreground">Preços e distribuição real de salões por plano cadastrado</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => onNavigate("planos")}>
              Editar Planos
            </Button>
          </div>

          <div className="space-y-3">
            {activePlans.map((p: any) => (
              <div key={p.id} className="p-4 rounded-2xl border border-border bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: p.color || "#C86D7D" }} />
                  <div>
                    <div className="font-bold text-sm text-foreground flex items-center gap-2">
                      <span>{p.name}</span>
                      <span className="text-xs font-mono text-primary">
                        R$ {Number(p.price || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}/mês
                      </span>
                      {p.highlight && <Badge variant="success" className="text-[10px]">Destaque</Badge>}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {p.category} • {Number(p.maxProfessionals) > 0 ? `Até ${p.maxProfessionals} prof.` : "Profissionais ilimitados"}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                    {p.activeSalons ?? 0} ativos
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 border border-sky-200 font-semibold">
                    {p.trialSalons ?? 0} em trial
                  </span>
                  <span className="font-mono font-bold text-foreground">
                    MRR: R$ {Number(p.mrr ?? 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            ))}
            {activePlans.length === 0 && (
              <p className="text-xs text-muted-foreground py-4 text-center">Nenhum plano carregado.</p>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 bg-card border border-border rounded-3xl p-5 sm:p-6 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-serif font-bold text-lg">Evolução de MRR</h3>
            <Badge variant="success">Tempo Real</Badge>
          </div>
          <ResponsiveContainer width="100%" height={230}>
            <AreaChart data={mrrData}>
              <defs>
                <linearGradient id="mrrGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#C86D7D" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#C86D7D" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#EFE4E6" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#6E6266" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: "#6E6266" }} axisLine={false} tickLine={false} tickFormatter={v => `R$${v}`} />
              <Tooltip formatter={(v: any) => [`R$ ${Number(v).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`, "MRR"]} />
              <Area type="monotone" dataKey="value" stroke="#C86D7D" strokeWidth={2.5} fill="url(#mrrGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Últimos Salões Cadastrados (Controle Rápido) */}
      <div className="bg-card border border-border rounded-3xl p-5 sm:p-6 shadow-2xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-serif font-bold text-lg">Salões Recentes na Plataforma</h3>
            <p className="text-xs text-muted-foreground">Visão direta do banco de dados de produção</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => onNavigate("saloes")}>
            Ver Todos os Salões ({recentSalons.length})
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground">
                <th className="py-2.5 text-left font-semibold">Salão</th>
                <th className="py-2.5 text-left font-semibold">Responsável</th>
                <th className="py-2.5 text-left font-semibold">Plano no Banco</th>
                <th className="py-2.5 text-left font-semibold">Status</th>
                <th className="py-2.5 text-left font-semibold">Agendamentos</th>
                <th className="py-2.5 text-right font-semibold">Ação</th>
              </tr>
            </thead>
            <tbody>
              {recentSalons.map((s: any) => (
                <tr key={s.id} className="border-b border-border/50 last:border-0 hover:bg-muted/20">
                  <td className="py-3 font-medium">{s.name}</td>
                  <td className="py-3 text-muted-foreground">{s.owner}</td>
                  <td className="py-3"><Badge variant="outline">{s.plan}</Badge></td>
                  <td className="py-3">
                    <Badge variant={statusBadge(s.status).variant}>{statusBadge(s.status).label}</Badge>
                  </td>
                  <td className="py-3 font-mono text-xs">{s.appointments ?? 0}</td>
                  <td className="py-3 text-right">
                    <button
                      onClick={() => onNavigate("saloes")}
                      className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                    >
                      Gerenciar &rarr;
                    </button>
                  </td>
                </tr>
              ))}
              {recentSalons.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground text-xs">
                    Nenhum salão cadastrado ainda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function SaloesView({ salonsData, plansData, onRefresh }: { salonsData: any; plansData: any[]; onRefresh: () => void }) {
  const [filter, setFilter] = useState("Todos");
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [drawerInfo, setDrawerInfo] = useState<{ salonName: string, type: 'history' | 'edit' } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const initialData = Array.isArray(salonsData) ? salonsData : [];
  const [localSalons, setLocalSalons] = useState<any[]>(initialData);

  useEffect(() => {
    setLocalSalons(Array.isArray(salonsData) ? salonsData : []);
  }, [salonsData]);

  const availablePlanNames = Array.isArray(plansData) && plansData.length > 0
    ? plansData.map((p: any) => p.name)
    : ["Essencial", "Studio", "Elite"];

  const [editSalonForm, setEditSalonForm] = useState({
    id: '', name: '', owner: '', plan: 'Studio', status: 'TRIAL', trialEnds: '',
    whatsappEnabled: false, whatsappMonthlyLimit: '0', whatsappUsed: 0, whatsappPlanLimit: 0,
    shopLookEnabled: false, returnRadarEnabled: false, flashFillEnabled: false, instagramAiEnabled: false, marketplaceListed: false,
  });
  const [savingSalon, setSavingSalon] = useState(false);
  const [search, setSearch] = useState("");

  const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3050';

  const handleAction = async (salon: any, action: string) => {
    setOpenMenu(null);
    if (action === 'block') {
      const confirm = window.confirm(`Tem certeza que deseja bloquear o salão ${salon.name}?`);
      if (confirm) {
        await fetch(`${API_BASE}/api/superadmin/salons/${salon.id}/block`, {
          method: 'PUT',
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        onRefresh();
      }
    } else if (action === 'unblock') {
      const res = await fetch(`${API_BASE}/api/superadmin/salons/${salon.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify({ status: 'ACTIVE' })
      });
      if (res.ok) onRefresh();
      else alert("Não foi possível desbloquear o salão.");
    } else if (action === 'delete') {
      if (window.confirm(`Tem certeza que deseja excluir permanentemente o salão ${salon.name}? Todos os dados vinculados serão removidos do banco.`)) {
        const res = await fetch(`${API_BASE}/api/superadmin/salons/${salon.id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          alert(errData.error || "Não foi possível excluir o salão.");
          return;
        }
        setDrawerInfo(null);
        await onRefresh();
        setToastMsg(`Salão "${salon.name}" excluído permanentemente!`);
        setTimeout(() => setToastMsg(null), 4000);
      }
    } else if (action === 'edit') {
      setEditSalonForm({
        id: salon.id,
        name: salon.name,
        owner: salon.owner || '',
        plan: salon.plan || 'Studio',
        status: String(salon.status || 'TRIAL').toUpperCase(),
        trialEnds: salon.trialEnds || '',
        whatsappEnabled: Boolean(salon.whatsappEnabled),
        whatsappMonthlyLimit: String(salon.whatsappMonthlyLimit ?? 0),
        whatsappUsed: Number(salon.whatsappUsed ?? 0),
        whatsappPlanLimit: Number(salon.whatsappPlanLimit ?? 0),
        shopLookEnabled: Boolean(salon.shopLookEnabled),
        returnRadarEnabled: Boolean(salon.returnRadarEnabled),
        flashFillEnabled: Boolean(salon.flashFillEnabled),
        instagramAiEnabled: Boolean(salon.instagramAiEnabled),
        marketplaceListed: Boolean(salon.marketplaceListed),
      });
      setDrawerInfo({ salonName: salon.name, type: 'edit' });
    } else if (action === 'history') {
      setDrawerInfo({ salonName: salon.name, type: 'history' });
    }
  };

  const handleSaveSalonEdit = async () => {
    if (!editSalonForm.id) {
      setDrawerInfo(null);
      return;
    }
    setSavingSalon(true);
    try {
      const customLimit = Math.max(0, parseInt(editSalonForm.whatsappMonthlyLimit, 10) || 0);
      const res = await fetch(`${API_BASE}/api/superadmin/salons/${editSalonForm.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          name: editSalonForm.name,
          owner: editSalonForm.owner,
          plan: editSalonForm.plan,
          status: editSalonForm.status,
          trialEnds: editSalonForm.trialEnds,
          whatsappEnabled: editSalonForm.whatsappEnabled,
          whatsappMonthlyLimit: customLimit,
          shopLookEnabled: editSalonForm.shopLookEnabled,
          returnRadarEnabled: editSalonForm.returnRadarEnabled,
          flashFillEnabled: editSalonForm.flashFillEnabled,
          instagramAiEnabled: editSalonForm.instagramAiEnabled,
          marketplaceListed: editSalonForm.marketplaceListed,
        })
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Erro ao salvar alterações no banco");
      }

      await onRefresh();
      setDrawerInfo(null);
      setToastMsg(`Plano e dados de "${editSalonForm.name}" gravados no banco para todos os dispositivos!`);
      setTimeout(() => setToastMsg(null), 4000);
    } catch (e: any) {
      alert(e.message || "Erro ao salvar dados do salão");
    } finally {
      setSavingSalon(false);
    }
  };

  const term = search.trim().toLowerCase();
  const dataToUse = localSalons.filter((s: any) => {
    if (term && !`${s.name} ${s.owner} ${s.plan}`.toLowerCase().includes(term)) return false;
    if (filter === "Todos") return true;
    const status = normalizeStatus(s.status);
    if (filter === "Ativos") return status === "active";
    if (filter === "Trial") return status === "trial";
    if (filter === "Inadimplentes") return status === "late";
    if (filter === "Bloqueados") return status === "blocked";
    if (filter === "WhatsApp ativo") return Boolean(s.whatsappEnabled);
    return true;
  });

  const exportCsv = () => {
    const header = "Salao,Responsavel,Plano,Status,WhatsApp,Disparos no mes,Franquia\n";
    const rows = dataToUse.map((s: any) =>
      [s.name, s.owner, s.plan, s.status, s.whatsappEnabled ? "Ativo" : "Desativado", s.whatsappUsed ?? 0, s.whatsappLimit ?? 0]
        .map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")
    ).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "saloes-belezapura.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (salonsData && (salonsData as any).error) {
    return <div className="p-6 text-red-500 font-medium">Erro ao carregar salões: {(salonsData as any).error}. Verifique o banco de dados.</div>;
  }

  return (
    <div className="p-3 sm:p-6 space-y-4">
      {toastMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-semibold flex items-center justify-between shadow-sm">
          <span>✓ {toastMsg}</span>
          <button onClick={() => setToastMsg(null)} className="text-xs underline ml-3">Fechar</button>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-medium">Salões Cadastrados</h1>
          <p className="text-xs text-muted-foreground">Gerencie plano, período de trial, status e franquia de WhatsApp de cada salão</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-card border border-border rounded-lg px-3 h-9 text-sm text-muted-foreground">
            <Search className="w-4 h-4" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar salão, dono ou plano..." className="bg-transparent outline-none placeholder:text-muted-foreground" />
          </div>
          <Button variant="outline" size="sm" onClick={exportCsv}><Download className="w-4 h-4 mr-2" /> Exportar CSV</Button>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {["Todos", "Ativos", "Trial", "Inadimplentes", "Bloqueados", "WhatsApp ativo"].map(f => (
          <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${filter === f ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"}`}>
            {f}
          </button>
        ))}
      </div>

      <div className="bg-card border border-border rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[680px]">
          <thead>
            <tr className="border-b border-border bg-muted/40">
              {["Salão", "Responsável", "Plano", "Status", "WhatsApp (mês)", "Desde", "Agendamentos", "Último acesso", ""].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {dataToUse.map(s => (
              <tr key={s.id || s.name} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Avatar name={s.name} size="sm" />
                    <span className="font-medium text-sm">{s.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-sm text-muted-foreground">{s.owner}</td>
                <td className="px-4 py-3"><Badge variant="outline" className="text-xs">{s.plan}</Badge></td>
                <td className="px-4 py-3">
                  <div className="flex flex-col items-start gap-0.5">
                    <Badge variant={statusBadge(s.status).variant}>{statusBadge(s.status).label}</Badge>
                    {normalizeStatus(s.status) === "trial" && s.trialEnds && (
                      <span className="text-[10px] text-muted-foreground">
                        Até {s.trialEnds.split("-").reverse().join("/")}
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-xs whitespace-nowrap">
                  {s.whatsappEnabled ? (
                    <span className="text-emerald-700 font-medium">● {Number(s.whatsappUsed ?? 0)} / {Number(s.whatsappLimit ?? 0)}</span>
                  ) : (
                    <span className="text-muted-foreground">Desativado</span>
                  )}
                </td>
                <td className="px-4 py-3 text-sm text-muted-foreground">{s.since}</td>
                <td className="px-4 py-3 text-sm font-medium">{s.appointments?.toLocaleString("pt-BR")}</td>
                <td className="px-4 py-3 text-sm text-muted-foreground">{s.lastAccess}</td>
                <td className="px-4 py-3 relative">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleAction(s, 'delete')}
                      title="Excluir salão permanentemente"
                      aria-label={`Excluir ${s.name}`}
                      className="p-1.5 rounded-lg hover:bg-red-500/10 text-red-600 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <button onClick={() => setOpenMenu(openMenu === (s.id || s.name) ? null : (s.id || s.name))} className="p-1.5 rounded-lg hover:bg-muted cursor-pointer">
                      <MoreHorizontal className="w-4 h-4 text-muted-foreground" />
                    </button>
                  </div>
                  {openMenu === (s.id || s.name) && (
                    <div className="absolute right-8 top-10 w-44 bg-card border border-border rounded-xl shadow-lg py-1 z-50 text-left">
                      <button onClick={() => handleAction(s, 'history')} className="w-full text-left px-4 py-2 text-xs hover:bg-muted text-foreground">Ver histórico</button>
                      <button onClick={() => handleAction(s, 'edit')} className="w-full text-left px-4 py-2 text-xs hover:bg-muted text-foreground">Editar dados / Plano / WhatsApp</button>
                      {['blocked', 'late', 'canceled', 'cancelled'].includes(normalizeStatus(s.status)) ? (
                        <button onClick={() => handleAction(s, 'unblock')} className="w-full text-left px-4 py-2 text-xs hover:bg-muted text-emerald-600">Desbloquear / Ativar</button>
                      ) : (
                        <button onClick={() => handleAction(s, 'block')} className="w-full text-left px-4 py-2 text-xs hover:bg-muted text-amber-600">Bloquear</button>
                      )}
                      <div className="border-t border-border my-1" />
                      <button onClick={() => handleAction(s, 'delete')} className="w-full text-left px-4 py-2 text-xs hover:bg-muted text-red-600">Excluir salão</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {drawerInfo && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm animate-in fade-in" onClick={() => setDrawerInfo(null)}>
          <div className="w-full sm:w-[450px] bg-background h-full shadow-2xl flex flex-col animate-in slide-in-from-right" onClick={e => e.stopPropagation()}>
            <div className="h-14 border-b border-border flex items-center justify-between px-6 shrink-0">
              <h3 className="font-medium font-serif">{drawerInfo.type === 'history' ? 'Histórico do Salão' : 'Editar Dados'}</h3>
              <button onClick={() => setDrawerInfo(null)} className="p-2 hover:bg-muted rounded-lg text-muted-foreground transition-colors"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-6 flex-1 overflow-y-auto">
              <div className="flex items-center gap-4 mb-6">
                <Avatar name={drawerInfo.salonName} size="md" />
                <div>
                  <div className="font-semibold text-lg">{drawerInfo.salonName}</div>
                  <Badge variant="outline" className="mt-1">Salão Cadastrado</Badge>
                </div>
              </div>
              
              {drawerInfo.type === 'history' ? (
                <div className="space-y-4">
                  <h4 className="font-medium text-sm text-muted-foreground mb-4">Últimas Atividades</h4>
                  <div className="border-l-2 border-border ml-3 pl-4 py-2 space-y-6">
                    <div className="relative">
                      <div className="absolute -left-[23px] top-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-background"></div>
                      <p className="text-sm font-medium">Pagamento Confirmado</p>
                      <p className="text-xs text-muted-foreground">Há 5 dias - Plano Profissional</p>
                    </div>
                    <div className="relative">
                      <div className="absolute -left-[23px] top-1 w-3 h-3 bg-primary rounded-full border-2 border-background"></div>
                      <p className="text-sm font-medium">Acesso ao sistema</p>
                      <p className="text-xs text-muted-foreground">Hoje às 10:30</p>
                    </div>
                    <div className="relative">
                      <div className="absolute -left-[23px] top-1 w-3 h-3 bg-amber-500 rounded-full border-2 border-background"></div>
                      <p className="text-sm font-medium">Ticket de Suporte aberto</p>
                      <p className="text-xs text-muted-foreground">Há 2 semanas - Status: Resolvido</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground block mb-1">Nome do Salão</label>
                    <input
                      value={editSalonForm.name}
                      onChange={e => setEditSalonForm({ ...editSalonForm, name: e.target.value })}
                      className="w-full h-10 rounded-lg border border-border px-3 text-sm bg-background outline-none focus:border-primary transition-colors"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground block mb-1">Responsável</label>
                    <input
                      value={editSalonForm.owner}
                      onChange={e => setEditSalonForm({ ...editSalonForm, owner: e.target.value })}
                      className="w-full h-10 rounded-lg border border-border px-3 text-sm bg-background outline-none focus:border-primary transition-colors"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-muted-foreground block mb-1">Plano</label>
                      <select
                        value={editSalonForm.plan}
                        onChange={e => setEditSalonForm({ ...editSalonForm, plan: e.target.value })}
                        className="w-full h-10 rounded-lg border border-border px-3 text-sm bg-background outline-none focus:border-primary"
                      >
                        {Array.from(new Set([...availablePlanNames, editSalonForm.plan].filter(Boolean))).map(p => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground block mb-1">Status da assinatura</label>
                      <select
                        value={editSalonForm.status}
                        onChange={e => setEditSalonForm({ ...editSalonForm, status: e.target.value })}
                        className="w-full h-10 rounded-lg border border-border px-3 text-sm bg-background outline-none focus:border-primary"
                      >
                        <option value="ACTIVE">Ativo (libera 30 dias)</option>
                        <option value="TRIAL">Trial</option>
                        <option value="LATE">Inadimplente</option>
                        <option value="BLOCKED">Bloqueado</option>
                        <option value="CANCELED">Cancelado</option>
                      </select>
                    </div>
                  </div>
                  <p className="text-[11px] text-muted-foreground -mt-2">
                    Poder supremo: a troca de plano/status é aplicada na hora, sem passar pela conferência de Pix. Para registrar recebimento no caixa, use a aba Assinaturas.
                  </p>

                  {/* Controle de Data do Teste Grátis (Trial) */}
                  <div className="border border-border rounded-xl p-4 space-y-2.5 bg-muted/20">
                    <div>
                      <div className="text-sm font-semibold">Vencimento do Teste Grátis (Trial)</div>
                      <div className="text-[11px] text-muted-foreground">Defina até qual dia o salão poderá usar gratuitamente.</div>
                    </div>
                    <input
                      type="date"
                      value={editSalonForm.trialEnds}
                      onChange={e => setEditSalonForm({ ...editSalonForm, trialEnds: e.target.value, status: 'TRIAL' })}
                      className="w-full h-10 rounded-lg border border-border px-3 text-sm bg-background outline-none focus:border-primary"
                    />
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {[
                        { label: "+7 dias", days: 7 },
                        { label: "+14 dias", days: 14 },
                        { label: "+30 dias", days: 30 },
                      ].map(btn => (
                        <button
                          key={btn.days}
                          type="button"
                          onClick={() => {
                            const d = new Date();
                            d.setDate(d.getDate() + btn.days);
                            const iso = d.toISOString().split("T")[0];
                            setEditSalonForm({ ...editSalonForm, trialEnds: iso, status: 'TRIAL' });
                          }}
                          className="px-2.5 py-1 rounded-md text-xs font-medium bg-secondary hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer"
                        >
                          {btn.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          const d = new Date();
                          d.setDate(d.getDate() - 1);
                          const iso = d.toISOString().split("T")[0];
                          setEditSalonForm({ ...editSalonForm, trialEnds: iso, status: 'LATE' });
                        }}
                        className="px-2.5 py-1 rounded-md text-xs font-medium bg-red-500/10 text-red-600 hover:bg-red-500 hover:text-white transition-colors cursor-pointer"
                      >
                        Encerrar trial agora
                      </button>
                    </div>
                  </div>

                  <div className="border border-border rounded-xl p-4 space-y-3 bg-muted/20">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-semibold">WhatsApp automático (sob demanda)</div>
                        <div className="text-[11px] text-muted-foreground">Só dispara mensagens quando ativado aqui.</div>
                      </div>
                      <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editSalonForm.whatsappEnabled}
                          onChange={e => setEditSalonForm({ ...editSalonForm, whatsappEnabled: e.target.checked })}
                          className="w-4 h-4"
                        />
                        {editSalonForm.whatsappEnabled ? "Ativo" : "Desativado"}
                      </label>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground block mb-1">
                        Franquia mensal personalizada (0 = padrão do plano: {editSalonForm.whatsappPlanLimit} disparos)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={editSalonForm.whatsappMonthlyLimit}
                        onChange={e => setEditSalonForm({ ...editSalonForm, whatsappMonthlyLimit: e.target.value })}
                        className="w-full h-10 rounded-lg border border-border px-3 text-sm bg-background outline-none focus:border-primary"
                      />
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Usado neste mês: <strong className="text-foreground">{editSalonForm.whatsappUsed}</strong> disparos
                    </div>
                  </div>

                  <div className="border border-border rounded-xl p-4 space-y-2.5 bg-muted/20">
                    <div>
                      <div className="text-sm font-semibold">Diferenciais Verticais (Sob Demanda / Plano Superior)</div>
                      <div className="text-[11px] text-muted-foreground">Desligados por padrão. Ative apenas quando contratado.</div>
                    </div>
                    {[
                      { key: 'shopLookEnabled', label: 'Shop the Look (Vitrine Visual)', desc: 'Agendamento direto pelas fotos dos resultados.' },
                      { key: 'returnRadarEnabled', label: 'Radar de Retorno', desc: 'Recorrência automática de clientes inativos.' },
                      { key: 'flashFillEnabled', label: 'Preenchimento Relâmpago', desc: 'Recuperação automática de horários cancelados.' },
                      { key: 'instagramAiEnabled', label: 'Modo Instagram com IA', desc: 'Geração assistida de vitrine e identidade visual.' },
                      { key: 'marketplaceListed', label: 'Vitrine Pública (/buscar)', desc: 'Exibe o salão no diretório de busca por localização.' },
                    ].map(mod => (
                      <label key={mod.key} className="flex items-center justify-between gap-3 py-1.5 border-t border-border/60 first:border-t-0 cursor-pointer">
                        <div>
                          <div className="text-xs font-semibold text-foreground">{mod.label}</div>
                          <div className="text-[11px] text-muted-foreground">{mod.desc}</div>
                        </div>
                        <input
                          type="checkbox"
                          checked={Boolean((editSalonForm as any)[mod.key])}
                          onChange={e => setEditSalonForm({ ...editSalonForm, [mod.key]: e.target.checked })}
                          className="w-4 h-4 shrink-0"
                        />
                      </label>
                    ))}
                  </div>
                  <Button className="w-full mt-4" onClick={handleSaveSalonEdit} disabled={savingSalon}>
                    {savingSalon ? "Salvando..." : "Salvar Alterações"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full mt-2 border-red-300 text-red-600 hover:bg-red-500/10"
                    onClick={() => handleAction({ id: editSalonForm.id, name: editSalonForm.name }, 'delete')}
                  >
                    <Trash2 className="w-4 h-4 mr-1.5" /> Excluir salão permanentemente
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AssinaturasView() {
  const [subs, setSubs] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<any>(null);
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [reference, setReference] = useState("");
  const [amount, setAmount] = useState("");

  const load = () =>
    Promise.all([
      api<any[]>("/superadmin/subscriptions").then(setSubs),
      api<any[]>("/superadmin/plans").then(setPlans).catch(() => {}),
    ]);

  useEffect(() => {
    load().catch(err => setError(err.message));
  }, []);

  const update = async (sub: any, status: string) => {
    if (busy) return;
    setBusy(true);
    setError("");
    setSuccessMsg("");
    try {
      await api(`/superadmin/subscriptions/${sub.id}/status`, {
        method: "PUT",
        body: JSON.stringify({
          status,
          planId: selectedPlanId || sub.pendingPlanId || sub.planId || "",
          paymentReference: reference,
          amount: Number(String(amount).replace(",", ".")),
        }),
      });
      await load();
      setSelected(null);
      setReference("");
      setSuccessMsg(`Assinatura do salão "${sub.salon}" atualizada para ${status}.`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-4">
      <h1 className="font-serif text-2xl font-medium">Assinaturas e conferência de recebimentos</h1>
      <p className="text-sm text-muted-foreground">
        Confira o crédito no banco antes de aprovar. A aprovação ativa o plano escolhido por 30 dias; a renovação de uma assinatura vigente soma 30 dias ao vencimento atual.
      </p>
      {error && <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl p-3">{error}</p>}
      {successMsg && <p className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-3">{successMsg}</p>}
      <div className="bg-card border border-border rounded-2xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40">
              {["Salão", "Plano atual", "Valor", "Estado", "Vencimento", "Solicitação pendente", "Ações"].map(h => (
                <th key={h} className="p-3 text-left text-xs font-semibold text-muted-foreground">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {subs.map(sub => (
              <tr key={sub.id} data-subscription-id={sub.id} className="border-t border-border hover:bg-muted/20">
                <td className="p-3 font-medium">{sub.salon}</td>
                <td className="p-3"><Badge variant="outline">{sub.plan}</Badge></td>
                <td className="p-3 text-muted-foreground">{sub.value}</td>
                <td className="p-3"><Badge variant={statusBadge(sub.status).variant}>{statusBadge(sub.status).label}</Badge></td>
                <td className="p-3">{sub.next}</td>
                <td className="p-3">
                  {sub.pendingPlanId ? (
                    <Badge variant="warning">{sub.pendingPlanName || "Plano solicitado"} — R$ {Number(sub.requestedPrice).toFixed(2)}</Badge>
                  ) : (
                    <span className="text-muted-foreground text-xs">Sem solicitação</span>
                  )}
                </td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      disabled={busy}
                      onClick={() => {
                        setSelected(sub);
                        const initialPlanId = sub.pendingPlanId || sub.planId || (plans[0]?.id ?? "");
                        setSelectedPlanId(initialPlanId);
                        const matchedPlan = plans.find(p => p.id === initialPlanId);
                        const initialPrice = sub.requestedPrice || matchedPlan?.price || sub.priceNumeric || 119.9;
                        setAmount(Number(initialPrice).toFixed(2));
                        setReference("");
                        setError("");
                      }}
                    >
                      {sub.pendingPlanId ? "Conferir pagamento" : "Ativar / Renovar"}
                    </Button>
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => { if (confirm(`Bloquear ${sub.salon}?`)) update(sub, "BLOCKED"); }}>
                      Bloquear
                    </Button>
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => { if (confirm(`Cancelar ${sub.salon}?`)) update(sub, "CANCELED"); }}>
                      Cancelar
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {subs.length === 0 && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-muted-foreground">Nenhuma assinatura encontrada.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {selected && (
        <form
          onSubmit={event => {
            event.preventDefault();
            update(selected, "ACTIVE");
          }}
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        >
          <div className="bg-card border border-border rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <h2 className="font-semibold text-lg">Conferir recebimento — {selected.salon}</h2>
            <p className="text-xs text-muted-foreground">
              Selecione o plano e registre a referência do comprovante/Pix para liberar 30 dias de acesso.
            </p>
            <label className="block text-sm font-medium">
              Plano a ativar
              <select
                value={selectedPlanId}
                onChange={e => {
                  const pid = e.target.value;
                  setSelectedPlanId(pid);
                  const found = plans.find(p => p.id === pid);
                  if (found) setAmount(Number(found.price).toFixed(2));
                }}
                className="block border border-border rounded-lg p-2.5 w-full bg-background mt-1 text-sm"
              >
                {plans.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.category || "Mensal"}) — R$ {Number(p.price).toFixed(2)}/mês
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium">
              Referência bancária / ID da transação Pix
              <input
                required
                minLength={6}
                maxLength={160}
                placeholder="Ex: E18236120202611071830..."
                value={reference}
                onChange={e => setReference(e.target.value)}
                className="block border border-border rounded-lg p-2.5 w-full bg-background mt-1 text-sm"
              />
            </label>
            <label className="block text-sm font-medium">
              Valor recebido (R$)
              <input
                required
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                className="block border border-border rounded-lg p-2.5 w-full bg-background mt-1 text-sm"
              />
            </label>
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            <div className="flex gap-2 pt-2">
              <Button type="submit" disabled={busy}>Confirmar recebimento e ativar</Button>
              <Button type="button" variant="outline" disabled={busy} onClick={() => setSelected(null)}>Voltar</Button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}

const CATALOG_BENEFITS_BY_TIER: Record<string, { label: string; badge: string; defaultMaxPros: string; color: string; benefits: string[] }> = {
  "Inicial / Autônoma": {
    label: "Categoria 1 — Inicial / Autônoma (Entrada)",
    badge: "Inicial / Autônoma",
    defaultMaxPros: "1",
    color: "#B8614A",
    benefits: [
      "Até 1 profissional (autônoma)",
      "Página exclusiva na Bio e agendamento online 24h",
      "Gestão de agenda, clientes e catálogo de serviços",
      "Sinal antecipado via Pix com conferência no painel",
      "Aviso de WhatsApp com 1 clique na agenda (envio manual sem custo extra)",
      "Mural de avaliações de clientes na página pública",
    ],
  },
  "Intermediário / Equipe": {
    label: "Categoria 2 — Intermediário / Equipe (Crescimento)",
    badge: "Intermediário / Equipe",
    defaultMaxPros: "5",
    color: "#E11D48",
    benefits: [
      "Tudo do plano Essencial incluso",

      "Avisos automáticos no WhatsApp sob demanda (franquia de até 150 disparos/mês)",
      "Até 5 profissionais na equipe",
      "Gestão de comissões e rateio automático por profissional",
      "Painel financeiro completo (fluxo de caixa e receitas)",
      "Agenda multi-profissional com bloqueio de horários",
      "Relatórios gerenciais de desempenho",
      "Controle de estoque de produtos do salão",
    ],
  },
  "Completo / VIP": {
    label: "Categoria 3 — Completo / VIP (Máximo de Benefícios)",
    badge: "Completo / VIP",
    defaultMaxPros: "0",
    color: "#8B5CF6",
    benefits: [
      "Tudo do plano Studio incluso",
      "Profissionais ilimitados",
      "Automação WhatsApp & Bot IA 24h (franquia de até 1.000 disparos/mês)",
      "Assessoria VIP: Google Meu Negócio otimizado com botão no Google Maps",
      "Controle de estoque completo com alerta de reposição",
      "Relatórios avançados de faturamento, retenção e ticket médio",
      "Múltiplos acessos por perfil (Recepção e Profissionais)",
      "Suporte prioritário VIP",
    ],
  },
};

const ALL_SYSTEM_BENEFITS = [
  { group: "Essencial (Base do Sistema)", items: [
    "Página exclusiva na Bio e agendamento online 24h",
    "Gestão de agenda, clientes e catálogo de serviços",
    "Sinal antecipado via Pix com conferência no painel",
    "Aviso de WhatsApp com 1 clique na agenda (envio manual sem custo extra)",
    "Mural de avaliações de clientes na página pública",
  ]},
  { group: "Intermediário (Gestão de Equipe & Financeiro)", items: [
    "Tudo do plano Essencial incluso",

    "Avisos automáticos no WhatsApp sob demanda (franquia de até 150 disparos/mês)",
    "Gestão de comissões e rateio automático por profissional",
    "Painel financeiro completo (fluxo de caixa e receitas)",
    "Agenda multi-profissional com bloqueio de horários",
    "Relatórios gerenciais de desempenho",
    "Controle de estoque de produtos do salão",
  ]},
  { group: "Elite / VIP (Automação IA & Escala)", items: [
    "Tudo do plano Studio incluso",
    "Automação WhatsApp & Bot IA 24h (franquia de até 1.000 disparos/mês)",
    "Assessoria VIP: Google Meu Negócio otimizado com botão no Google Maps",
    "Controle de estoque completo com alerta de reposição",
    "Relatórios avançados de faturamento, retenção e ticket médio",
    "Múltiplos acessos por perfil (Recepção e Profissionais)",
    "Suporte prioritário VIP",
  ]},
];

function PlanosView({ onPlansChanged }: { onPlansChanged?: () => void }) {
  const [plansList, setPlansList] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [customFeature, setCustomFeature] = useState("");
  const [form, setForm] = useState<{
    name: string;
    category: string;
    price: string;
    maxProfessionals: string;
    highlight: boolean;
    color: string;
    features: string[];
  }>({
    name: "",
    category: "Inicial / Autônoma",
    price: "",
    maxProfessionals: "1",
    highlight: false,
    color: "#C86D7D",
    features: [...CATALOG_BENEFITS_BY_TIER["Inicial / Autônoma"].benefits],
  });

  const load = () => api<any[]>("/superadmin/plans").then(data => {
    setPlansList(data);
    onPlansChanged?.();
  });
  useEffect(() => {
    load().catch(err => setError(err.message));
  }, []);

  const detectCategory = (plan: any): string => {
    if (plan.category && CATALOG_BENEFITS_BY_TIER[plan.category]) return plan.category;
    const n = String(plan.name || "").toLowerCase();
    if (n.includes("elite") || n.includes("vip") || Number(plan.maxProfessionals) === 0 || Number(plan.price) >= 200) {
      return "Completo / VIP";
    }
    if (n.includes("studio") || n.includes("equipe") || Number(plan.maxProfessionals) > 1 || Number(plan.price) >= 100) {
      return "Intermediário / Equipe";
    }
    return "Inicial / Autônoma";
  };

  const handleSelectEdit = (plan: any) => {
    const cat = detectCategory(plan);
    setEditing(plan.id);
    setError("");
    setSuccessMsg("");
    setForm({
      name: plan.name || "",
      category: cat,
      price: String(plan.price ?? ""),
      maxProfessionals: String(plan.maxProfessionals ?? 1),
      highlight: Boolean(plan.highlight),
      color: plan.color || CATALOG_BENEFITS_BY_TIER[cat]?.color || "#B8614A",
      features: Array.isArray(plan.features) && plan.features.length > 0
        ? [...plan.features]
        : [...(CATALOG_BENEFITS_BY_TIER[cat]?.benefits || [])],
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resetForm = () => {
    setEditing(null);
    setCustomFeature("");
    setForm({
      name: "",
      category: "Inicial / Autônoma",
      price: "",
      maxProfessionals: "1",
      highlight: false,
      color: "#B8614A",
      features: [...CATALOG_BENEFITS_BY_TIER["Inicial / Autônoma"].benefits],
    });
  };

  const applyTierPreset = (tierKey: string) => {
    const preset = CATALOG_BENEFITS_BY_TIER[tierKey];
    if (!preset) return;
    setForm(prev => ({
      ...prev,
      category: tierKey,
      maxProfessionals: prev.name ? prev.maxProfessionals : preset.defaultMaxPros,
      color: preset.color,
      highlight: tierKey === "Intermediário / Equipe",
      features: [...preset.benefits],
    }));
  };

  const toggleFeature = (item: string) => {
    setForm(prev => {
      const exists = prev.features.includes(item);
      return {
        ...prev,
        features: exists ? prev.features.filter(f => f !== item) : [...prev.features, item],
      };
    });
  };

  const addCustomFeature = () => {
    const trimmed = customFeature.trim();
    if (!trimmed) return;
    if (!form.features.includes(trimmed)) {
      setForm(prev => ({ ...prev, features: [...prev.features, trimmed] }));
    }
    setCustomFeature("");
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const numericPrice = Number(String(form.price).replace(",", "."));
    const numericPros = Number(form.maxProfessionals);
    if (!form.name.trim() || isNaN(numericPrice) || numericPrice < 0 || isNaN(numericPros) || numericPros < 0) {
      setError("Informe um nome válido, preço maior ou igual a zero (0 = Sob consulta) e limite de profissionais (0 para ilimitado).");
      return;
    }
    setBusy(true);
    setError("");
    setSuccessMsg("");

    const proHeadline = numericPros > 0
      ? (numericPros === 1 ? "Até 1 profissional (autônoma)" : `Até ${numericPros} profissionais na equipe`)
      : "Profissionais ilimitados";

    const filteredFeatures = form.features.filter(
      f => !f.toLowerCase().startsWith("até ") && !f.toLowerCase().includes("profissionais ilimitados")
    );
    const finalFeatures = [proHeadline, ...filteredFeatures];

    try {
      await api(`/superadmin/plans${editing ? `/${editing}` : ""}`, {
        method: editing ? "PUT" : "POST",
        body: JSON.stringify({
          name: form.name.trim(),
          price: numericPrice,
          period: "/mês",
          highlight: form.highlight,
          color: form.color || "#B8614A",
          maxProfessionals: numericPros,
          features: finalFeatures,
        }),
      });
      await load();
      setSuccessMsg(editing ? `Plano "${form.name.trim()}" atualizado com sucesso!` : `Plano "${form.name.trim()}" criado com sucesso!`);
      resetForm();
    } catch (err) {
      setError((err as Error).message || "Erro ao salvar plano.");
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePlan = async (plan: any) => {
    if (!window.confirm(`Tem certeza que deseja excluir o plano "${plan.name}"?`)) return;
    setBusy(true);
    setError("");
    setSuccessMsg("");
    try {
      await api(`/superadmin/plans/${plan.id}`, { method: "DELETE" });
      await load();
      if (editing === plan.id) resetForm();
      setSuccessMsg(`Plano "${plan.name}" removido.`);
    } catch (err) {
      setError((err as Error).message || "Não foi possível excluir o plano.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-medium">Planos por Categoria e Benefícios</h1>
          <p className="text-sm text-muted-foreground">
            Divisão progressiva por categoria e valor: quanto maior o plano, mais módulos e benefícios do sistema são liberados.
          </p>
        </div>
      </div>

      {error && (
        <div role="alert" className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl p-3 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError("")} className="text-xs underline ml-3">Fechar</button>
        </div>
      )}
      {successMsg && (
        <div className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center justify-between">
          <span className="font-medium">✓ {successMsg}</span>
          <button onClick={() => setSuccessMsg("")} className="text-xs underline ml-3">Fechar</button>
        </div>
      )}

      {/* Cards dos Planos Atuais */}
      <div className="grid md:grid-cols-3 gap-5">
        {plansList.map(plan => {
          const cat = detectCategory(plan);
          const isEditingThis = editing === plan.id;
          return (
            <article
              key={plan.id}
              className={`border rounded-2xl bg-card p-5 flex flex-col justify-between transition-all relative ${
                isEditingThis
                  ? "ring-2 ring-primary border-primary shadow-lg"
                  : plan.highlight
                  ? "border-2 border-primary/60 shadow-md"
                  : "border-border"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <Badge variant={cat === "Completo / VIP" ? "purple" : cat === "Intermediário / Equipe" ? "info" : "outline"}>
                    {cat}
                  </Badge>
                  {plan.highlight && (
                    <Badge variant="success" className="text-[11px]">★ Mais Escolhido</Badge>
                  )}
                </div>

                <div className="flex items-center gap-2 mt-2">
                  <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: plan.color || "#B8614A" }} />
                  <h2 className="font-serif text-xl font-semibold">{plan.name}</h2>
                </div>

                <div className="mt-3 pb-4 border-b border-border">
                  <span className="font-serif text-3xl font-bold">
                    R$ {Number(plan.price).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  <span className="text-xs text-muted-foreground">{plan.period || "/mês"}</span>
                  <div className="text-xs text-muted-foreground mt-1">
                    Limite de equipe:{" "}
                    <strong className="text-foreground">
                      {Number(plan.maxProfessionals) > 0 ? `Até ${plan.maxProfessionals} profissional(is)` : "Profissionais ilimitados"}
                    </strong>
                  </div>
                  <div className="flex items-center gap-2 mt-2.5">
                    <span className="text-[11px] px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                      {plan.activeSalons ?? 0} salões ativos
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200 font-semibold">
                      {plan.trialSalons ?? 0} em trial
                    </span>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">
                    Benefícios e opcionais inclusos ({(plan.features || []).length})
                  </div>
                  <ul className="text-sm space-y-2 mb-5">
                    {(plan.features || []).map((feature: string, idx: number) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span className="text-xs sm:text-sm text-foreground/90">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex gap-2 pt-3 border-t border-border">
                <Button
                  variant={isEditingThis ? "primary" : "outline"}
                  size="sm"
                  className="flex-1"
                  onClick={() => handleSelectEdit(plan)}
                >
                  {isEditingThis ? "Editando abaixo..." : "Editar plano"}
                </Button>
                {plansList.length > 1 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDeletePlan(plan)}
                    disabled={busy}
                    className="text-red-600 hover:bg-red-50"
                  >
                    Excluir
                  </Button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Formulário Completo de Criação / Edição de Plano */}
      <form onSubmit={save} className="p-5 sm:p-6 rounded-2xl border border-border bg-card space-y-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <div>
            <h2 className="font-serif text-lg font-semibold">
              {editing ? `Editando Plano: ${form.name}` : "Cadastrar Novo Plano"}
            </h2>
            <p className="text-xs text-muted-foreground">
              Configure categoria, preço mensal, limite de profissionais e marque os benefícios liberados neste nível.
            </p>
          </div>
          {editing && (
            <Button type="button" variant="outline" size="sm" onClick={resetForm}>
              Cancelar edição
            </Button>
          )}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="text-xs font-medium text-muted-foreground">
            Nome do Plano
            <input
              required
              placeholder="Ex: Essencial, Studio, Elite"
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              className="block w-full border border-border rounded-lg p-2.5 mt-1 bg-background text-sm text-foreground outline-none focus:border-primary"
            />
          </label>

          <label className="text-xs font-medium text-muted-foreground">
            Categoria / Nível do Sistema
            <select
              value={form.category}
              onChange={e => applyTierPreset(e.target.value)}
              className="block w-full border border-border rounded-lg p-2.5 mt-1 bg-background text-sm text-foreground outline-none focus:border-primary"
            >
              {Object.keys(CATALOG_BENEFITS_BY_TIER).map(catKey => (
                <option key={catKey} value={catKey}>{catKey}</option>
              ))}
            </select>
          </label>

          <label className="text-xs font-medium text-muted-foreground">
            Preço mensal (R$ · 0 = Sob consulta)
            <input
              required
              type="number"
              min="0"
              step="0.01"
              placeholder="Ex: 119.90 ou 0"
              value={form.price}
              onChange={e => setForm({ ...form, price: e.target.value })}
              className="block w-full border border-border rounded-lg p-2.5 mt-1 bg-background text-sm text-foreground outline-none focus:border-primary"
            />
          </label>

          <label className="text-xs font-medium text-muted-foreground">
            Profissionais ativos (0 = ilimitado)
            <input
              required
              type="number"
              min="0"
              step="1"
              value={form.maxProfessionals}
              onChange={e => setForm({ ...form, maxProfessionals: e.target.value })}
              className="block w-full border border-border rounded-lg p-2.5 mt-1 bg-background text-sm text-foreground outline-none focus:border-primary"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-6 pt-1">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={form.highlight}
              onChange={e => setForm({ ...form, highlight: e.target.checked })}
              className="rounded border-border text-primary focus:ring-primary"
            />
            <span>Destacar este plano como <strong>"Mais Escolhido"</strong> na página pública</span>
          </label>

          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Cor do plano:</span>
            <input
              type="color"
              value={form.color}
              onChange={e => setForm({ ...form, color: e.target.value })}
              className="w-8 h-8 rounded cursor-pointer border border-border bg-transparent"
            />
          </label>

          <button
            type="button"
            onClick={() => applyTierPreset(form.category)}
            className="text-xs text-primary underline font-medium hover:opacity-80 cursor-pointer"
          >
            Restaurar opcionais recomendados para "{form.category}"
          </button>
        </div>

        {/* Checklist de Benefícios por Categoria */}
        <div className="space-y-4 pt-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Selecione os benefícios e módulos inclusos neste plano
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            {ALL_SYSTEM_BENEFITS.map(section => (
              <div key={section.group} className="border border-border rounded-xl p-3.5 bg-muted/20 space-y-2.5">
                <div className="text-xs font-semibold text-foreground border-b border-border pb-1.5">
                  {section.group}
                </div>
                {section.items.map(item => {
                  const checked = form.features.includes(item);
                  return (
                    <label key={item} className="flex items-start gap-2 text-xs cursor-pointer hover:text-primary transition-colors">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleFeature(item)}
                        className="mt-0.5 rounded border-border text-primary focus:ring-primary"
                      />
                      <span>{item}</span>
                    </label>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Adicionar benefício personalizado */}
          <div className="flex flex-wrap gap-2 items-center pt-2">
            <input
              value={customFeature}
              onChange={e => setCustomFeature(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addCustomFeature();
                }
              }}
              placeholder="Adicionar benefício extra personalizado..."
              className="border border-border rounded-lg px-3 py-2 text-xs bg-background flex-1 min-w-[220px] outline-none focus:border-primary"
            />
            <Button type="button" variant="outline" size="sm" onClick={addCustomFeature}>
              + Adicionar benefício
            </Button>
          </div>

          {/* Tags dos benefícios selecionados */}
          <div className="flex flex-wrap gap-2 pt-1">
            {form.features.map(f => (
              <span
                key={f}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-primary/10 text-primary border border-primary/20"
              >
                {f}
                <button
                  type="button"
                  onClick={() => toggleFeature(f)}
                  className="hover:text-red-600 font-bold"
                  title="Remover benefício"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-3 border-t border-border">
          <Button type="submit" disabled={busy}>
            {busy ? "Salvando..." : editing ? "Salvar alterações do plano" : "Cadastrar novo plano"}
          </Button>
          {editing && (
            <Button type="button" variant="outline" onClick={resetForm}>
              Cancelar edição
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}

function SuporteView() {
  const [localTickets, setLocalTickets] = useState(tickets);
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  const handleAction = (id: string, action: string) => {
    setOpenMenu(null);
    if (action === 'resolve') {
      setLocalTickets(prev => prev.map(t => t.id === id ? { ...t, status: 'resolved' } : t));
    } else if (action === 'view') {
      alert(`Abrindo detalhes do ticket ${id}...`);
    } else if (action === 'escalate') {
      setLocalTickets(prev => prev.map(t => t.id === id ? { ...t, priority: 'alta' } : t));
    }
  };

  return (
    <div className="p-3 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-2xl font-medium">Suporte</h1>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <Badge variant="danger">{localTickets.filter(t => t.priority === 'alta' && t.status === 'open').length} urgentes</Badge>
          <Badge variant="warning">{localTickets.filter(t => t.status === 'open').length} abertos</Badge>
        </div>
      </div>

      <div className="bg-card border border-border rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[680px]">
          <thead>
            <tr className="border-b border-border bg-muted/40">
              {["Ticket", "Salão", "Assunto", "Prioridade", "Status", "Tempo", ""].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {localTickets.map(t => (
              <tr key={t.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{t.id}</td>
                <td className="px-4 py-3 text-sm font-medium">{t.salon}</td>
                <td className="px-4 py-3 text-sm text-muted-foreground">{t.subject}</td>
                <td className="px-4 py-3">
                  <Badge variant={t.priority === "alta" ? "danger" : t.priority === "média" ? "warning" : "outline"}>
                    {t.priority}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <Badge variant={t.status === "open" ? "info" : "success"}>
                    {t.status === "open" ? "Aberto" : "Resolvido"}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-sm text-muted-foreground">{t.time}</td>
                <td className="px-4 py-3 relative">
                  <button onClick={() => setOpenMenu(openMenu === t.id ? null : t.id)} className="p-1.5 rounded-lg hover:bg-muted"><MoreHorizontal className="w-4 h-4 text-muted-foreground" /></button>
                  {openMenu === t.id && (
                    <div className="absolute right-8 top-10 w-40 bg-white border border-gray-200 rounded-xl shadow-lg py-1 z-50">
                      <button onClick={() => handleAction(t.id, 'view')} className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 text-gray-700">Ver detalhes</button>
                      {t.status === 'open' && (
                        <>
                          <button onClick={() => handleAction(t.id, 'escalate')} className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 text-amber-600">Escalar prioridade</button>
                          <button onClick={() => handleAction(t.id, 'resolve')} className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 text-emerald-600">Marcar resolvido</button>
                        </>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const unidades = [
  { salon: "Salão Rosé", name: "Unidade Moema", address: "Rua das Flores, 142", pros: 3, status: "active", appts: 480 },
  { salon: "Salão Rosé", name: "Unidade Centro", address: "Av. Paulista, 800", pros: 4, status: "active", appts: 390 },
  { salon: "Bella Estética", name: "Unidade Campinas", address: "Av. Palmeiras, 50", pros: 2, status: "active", appts: 210 },
  { salon: "Bella Estética", name: "Unidade Santos", address: "Rua XV, 100", pros: 2, status: "inactive", appts: 0 },
  { salon: "Studio Carla", name: "Unidade Jardins", address: "Al. Lorena, 320", pros: 1, status: "active", appts: 380 },
];

function UnidadesView() {
  const [localUnidades, setLocalUnidades] = useState(unidades);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [editUnidade, setEditUnidade] = useState<any | null>(null);

  const handleAction = (name: string, action: string) => {
    setOpenMenu(null);
    if (action === 'toggle') {
      setLocalUnidades(prev => prev.map(u => u.name === name ? { ...u, status: u.status === 'active' ? 'inactive' : 'active' } : u));
    } else if (action === 'edit') {
      const target = localUnidades.find(u => u.name === name);
      if (target) setEditUnidade({ ...target });
    } else if (action === 'delete') {
      if(window.confirm(`Tem certeza que deseja excluir ${name}?`)) {
        setLocalUnidades(prev => prev.filter(u => u.name !== name));
      }
    }
  };

  const handleSaveUnidade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUnidade) return;
    setLocalUnidades(prev => prev.map(u => u.name === editUnidade.name ? { ...u, ...editUnidade } : u));
    setEditUnidade(null);
  };

  return (
    <div className="p-3 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-2xl font-medium">Unidades</h1>
        <div className="flex items-center gap-2 text-sm text-muted-foreground bg-secondary px-3 py-1.5 rounded-lg">
          <Building2 className="w-4 h-4" /> {localUnidades.length} unidades cadastradas
        </div>
      </div>

      <div className="bg-card border border-border rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[680px]">
          <thead>
            <tr className="border-b border-border bg-muted/40">
              {["Unidade", "Salão", "Endereço", "Profissionais", "Agendamentos", "Status", ""].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {localUnidades.map(u => (
              <tr key={u.name} className="border-b border-border last:border-0 hover:bg-muted/20">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Building2 className="w-4 h-4 text-primary" />
                    </div>
                    <span className="font-medium text-sm">{u.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-sm text-muted-foreground">{u.salon}</td>
                <td className="px-4 py-3 text-sm text-muted-foreground">{u.address}</td>
                <td className="px-4 py-3 text-sm">{u.pros}</td>
                <td className="px-4 py-3 text-sm font-medium">{u.appts.toLocaleString("pt-BR")}</td>
                <td className="px-4 py-3">
                  <Badge variant={u.status === "active" ? "success" : "outline"}>{u.status === "active" ? "Ativa" : "Inativa"}</Badge>
                </td>
                <td className="px-4 py-3 relative">
                  <button onClick={() => setOpenMenu(openMenu === u.name ? null : u.name)} className="p-1.5 rounded-lg hover:bg-muted"><MoreHorizontal className="w-4 h-4 text-muted-foreground" /></button>
                  {openMenu === u.name && (
                    <div className="absolute right-8 top-10 w-40 bg-card border border-border rounded-xl shadow-lg py-1 z-50 text-left">
                      <button onClick={() => handleAction(u.name, 'edit')} className="w-full text-left px-4 py-2 text-xs hover:bg-muted text-foreground">Editar</button>
                      <button onClick={() => handleAction(u.name, 'toggle')} className="w-full text-left px-4 py-2 text-xs hover:bg-muted text-foreground">{u.status === 'active' ? 'Desativar' : 'Ativar'}</button>
                      <button onClick={() => handleAction(u.name, 'delete')} className="w-full text-left px-4 py-2 text-xs hover:bg-muted text-red-600">Excluir</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editUnidade && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in" onClick={() => setEditUnidade(null)}>
          <div className="w-full max-w-md bg-card border border-border rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95" onClick={e => e.stopPropagation()}>
            <div className="p-5 border-b border-border flex items-center justify-between bg-muted/20">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-primary" />
                <h3 className="font-semibold text-base">Editar Unidade</h3>
              </div>
              <button onClick={() => setEditUnidade(null)} className="p-1 rounded-lg hover:bg-muted text-muted-foreground"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSaveUnidade} className="p-5 space-y-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1">Nome da Unidade</label>
                <input
                  required
                  value={editUnidade.name}
                  onChange={e => setEditUnidade({ ...editUnidade, name: e.target.value })}
                  className="w-full h-10 rounded-xl border border-border px-3 text-sm bg-background outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1">Endereço</label>
                <input
                  value={editUnidade.address}
                  onChange={e => setEditUnidade({ ...editUnidade, address: e.target.value })}
                  className="w-full h-10 rounded-xl border border-border px-3 text-sm bg-background outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1">Quantidade de Profissionais</label>
                <input
                  type="number"
                  value={editUnidade.pros}
                  onChange={e => setEditUnidade({ ...editUnidade, pros: parseInt(e.target.value, 10) || 0 })}
                  className="w-full h-10 rounded-xl border border-border px-3 text-sm bg-background outline-none focus:border-primary"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <Button type="button" variant="outline" size="sm" onClick={() => setEditUnidade(null)}>Cancelar</Button>
                <Button type="submit" size="sm">Salvar Alterações</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function PagamentosView() {
  const [payments, setPayments] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => { api<any[]>("/superadmin/payments").then(d => setPayments(Array.isArray(d) ? d : [])).catch(err => setError(err.message)); }, []);

  const fmt = (v: number) => `R$ ${Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const term = search.trim().toLowerCase();
  const filtered = payments.filter(p => !term || `${p.salon} ${p.plan} ${p.reference}`.toLowerCase().includes(term));
  const total = payments.reduce((acc, p) => acc + Number(p.amount || 0), 0);
  const now = new Date();
  const monthTotal = payments
    .filter(p => { const d = new Date(p.createdAt); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); })
    .reduce((acc, p) => acc + Number(p.amount || 0), 0);

  return (
    <div className="p-4 sm:p-6 space-y-4">
      <div>
        <h1 className="font-serif text-2xl font-medium">Recebimentos conferidos (Caixa)</h1>
        <p className="text-sm text-muted-foreground">Histórico das confirmações de Pix registradas pelo administrador na aba Assinaturas.</p>
      </div>
      {error && <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl p-3">{error}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard label="Total recebido (histórico)" value={fmt(total)} icon={CreditCard} color="emerald" />
        <StatCard label="Recebido neste mês" value={fmt(monthTotal)} icon={TrendingUp} color="purple" />
        <StatCard label="Pagamentos registrados" value={String(payments.length)} icon={CheckCircle} color="sky" />
      </div>
      <div className="flex items-center gap-2 bg-card border border-border rounded-lg px-3 h-9 text-sm text-muted-foreground max-w-sm">
        <Search className="w-4 h-4" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar salão, plano ou referência..." className="bg-transparent outline-none w-full" />
      </div>
      <div className="bg-card border border-border rounded-2xl overflow-x-auto">
        <table className="w-full text-sm min-w-[640px]">
          <thead>
            <tr className="border-b border-border bg-muted/40">
              {["Data", "Salão", "Plano", "Referência Pix", "Valor"].map(h => <th key={h} className="p-3 text-left text-xs font-semibold text-muted-foreground">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {filtered.map(p => (
              <tr key={p.id} className="border-t border-border hover:bg-muted/20">
                <td className="p-3 whitespace-nowrap">{new Date(p.createdAt).toLocaleString("pt-BR")}</td>
                <td className="p-3 font-medium">{p.salon}</td>
                <td className="p-3"><Badge variant="outline">{p.plan}</Badge></td>
                <td className="p-3 font-mono text-xs text-muted-foreground">{p.reference}</td>
                <td className="p-3 font-semibold text-emerald-700">{fmt(p.amount)}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">Nenhum pagamento registrado ainda.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const adminUsers: any[] = [];

function UsuariosView() {
  const [localUsers, setLocalUsers] = useState<any[]>([]);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [drawerUser, setDrawerUser] = useState<any | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  const roleLabel = (role: string) => ({
    superadmin: "Super Admin",
    admin: "Admin",
    financeiro: "Financeiro",
    suporte_n2: "Suporte N2",
    suporte_n1: "Suporte N1",
    visualizador: "Visualizador",
  }[role] || role);

  const fetchUsers = () => {
    fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3050'}/api/superadmin/users`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    })
      .then(res => res.json())
      .then(data => setLocalUsers(Array.isArray(data) ? data : adminUsers))
      .catch(() => setLocalUsers(adminUsers));
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleAction = async (id: string, action: string) => {
    setOpenMenu(null);
    if (action === 'toggle') {
      const user = localUsers.find(u => u.id === id);
      if (!user) return;
      await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3050'}/api/superadmin/users/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify({ status: user.status === 'active' ? 'inactive' : 'active' })
      });
      fetchUsers();
    } else if (action === 'delete') {
      if(window.confirm(`Excluir usuário permanentemente?`)) {
        await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3050'}/api/superadmin/users/${id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        fetchUsers();
      }
    } else if (action === 'edit') {
      const user = localUsers.find(u => u.id === id);
      if(user) setDrawerUser({ ...user, password: "" });
    }
  };

  const handleNewUser = () => {
    setErrorMsg("");
    setDrawerUser({ id: "", name: "", email: "", password: "", role: "admin", status: "active", permissions: [] });
  };

  const handleSaveUser = async () => {
    if(!drawerUser.name || !drawerUser.email) return setErrorMsg("Preencha nome e e-mail.");
    if(!drawerUser.id && !drawerUser.password) return setErrorMsg("Informe uma senha temporária para novo usuário.");
    setErrorMsg("");

    const isEdit = !!drawerUser.id;
    const payload = { ...drawerUser };
    if (isEdit && !payload.password) delete payload.password;

    const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3050'}/api/superadmin/users${isEdit ? `/${drawerUser.id}` : ''}`, {
      method: isEdit ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Erro ao salvar usuário.");
      return;
    }

    setDrawerUser(null);
    fetchUsers();
  };

  return (
    <div className="p-3 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-2xl font-medium">Usuários da plataforma</h1>
        <Button size="sm" onClick={handleNewUser}><Plus className="w-4 h-4" /> Novo usuário</Button>
      </div>

      <div className="bg-card border border-border rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[680px]">
          <thead>
            <tr className="border-b border-border bg-muted/40">
              {["Nome", "Função", "E-mail", "Último acesso", "Status", ""].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {localUsers.map(u => (
              <tr key={u.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Avatar name={u.name} size="sm" />
                    <span className="font-medium text-sm">{u.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <Badge variant={u.role === "superadmin" ? "purple" : "outline"} className={u.role !== "superadmin" ? "bg-secondary/50" : ""}>{roleLabel(u.role)}</Badge>
                </td>
                <td className="px-4 py-3 text-sm text-muted-foreground">{u.email}</td>
                <td className="px-4 py-3 text-sm text-muted-foreground">{u.last}</td>
                <td className="px-4 py-3">
                  <Badge variant={u.status === "active" ? "success" : "outline"}>{u.status === "active" ? "Ativo" : "Inativo"}</Badge>
                </td>
                <td className="px-4 py-3 relative">
                  <button onClick={() => setOpenMenu(openMenu === u.id ? null : u.id)} className="p-1.5 rounded-lg hover:bg-muted"><MoreHorizontal className="w-4 h-4 text-muted-foreground" /></button>
                  {openMenu === u.id && (
                    <div className="absolute right-8 top-10 w-40 bg-card border border-border rounded-xl shadow-lg py-1 z-50">
                      <button onClick={() => handleAction(u.id, 'edit')} className="w-full text-left px-4 py-2 text-sm hover:bg-muted text-foreground">Editar Permissões</button>
                      <button onClick={() => handleAction(u.id, 'toggle')} className="w-full text-left px-4 py-2 text-sm hover:bg-muted text-foreground">{u.status === 'active' ? 'Desativar' : 'Ativar'}</button>
                      <button onClick={() => handleAction(u.id, 'delete')} className="w-full text-left px-4 py-2 text-sm hover:bg-muted text-red-500">Excluir</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {drawerUser && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm animate-in fade-in" onClick={() => setDrawerUser(null)}>
          <div className="w-full sm:w-[450px] bg-background h-full shadow-2xl flex flex-col animate-in slide-in-from-right" onClick={e => e.stopPropagation()}>
            <div className="h-14 border-b border-border flex items-center justify-between px-6 shrink-0">
              <h3 className="font-medium font-serif">{!drawerUser.id ? 'Novo Usuário' : 'Editar Usuário e Permissões'}</h3>
              <button onClick={() => setDrawerUser(null)} className="p-2 hover:bg-muted rounded-lg text-muted-foreground transition-colors"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-6 flex-1 overflow-y-auto space-y-5">
              {errorMsg && <div className="text-sm text-red-500 bg-red-50 border border-red-100 rounded-lg p-2">{errorMsg}</div>}
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1">Nome Completo</label>
                <input value={drawerUser.name} onChange={e => setDrawerUser({...drawerUser, name: e.target.value})} className="w-full h-10 rounded-lg border border-border px-3 text-sm bg-background outline-none focus:border-primary transition-colors" />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1">E-mail Corporativo</label>
                <input name="admin_user_email" autoComplete="off" value={drawerUser.email} onChange={e => setDrawerUser({...drawerUser, email: e.target.value})} type="email" className="w-full h-10 rounded-lg border border-border px-3 text-sm bg-background outline-none focus:border-primary transition-colors" />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1">{drawerUser.id ? "Nova senha (opcional)" : "Senha temporária"}</label>
                <input name="admin_user_password" autoComplete="new-password" value={drawerUser.password || ""} onChange={e => setDrawerUser({...drawerUser, password: e.target.value})} type="password" className="w-full h-10 rounded-lg border border-border px-3 text-sm bg-background outline-none focus:border-primary transition-colors" />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1">Cargo / Função (RBAC)</label>
                <select value={drawerUser.role} onChange={e => setDrawerUser({...drawerUser, role: e.target.value})} className="w-full h-10 rounded-lg border border-border px-3 text-sm bg-background outline-none focus:border-primary transition-colors">
                  <option value="superadmin">Super Admin</option>
                  <option value="admin">Admin</option>
                  <option value="financeiro">Financeiro</option>
                  <option value="suporte_n2">Suporte N2</option>
                  <option value="suporte_n1">Suporte N1</option>
                  <option value="visualizador">Visualizador</option>
                </select>
              </div>
              
              <div className="pt-2">
                <label className="text-sm font-medium mb-3 block">Privilégios de Acesso Específicos</label>
                <div className="space-y-3 border border-border rounded-xl p-4 bg-muted/20">
                  {['salons', 'finance', 'tickets', 'plans', 'users', 'audit'].map(resource => (
                    <div key={resource} className="flex flex-col gap-1.5 pb-3 border-b border-border last:border-0 last:pb-0">
                      <span className="text-xs font-semibold uppercase text-muted-foreground">{resource === 'salons' ? 'Gestão de Salões' : resource === 'finance' ? 'Financeiro & Pagamentos' : resource === 'tickets' ? 'Suporte & Tickets' : resource === 'plans' ? 'Planos & Assinaturas' : resource === 'users' ? 'Usuários do Sistema' : 'Logs de Auditoria'}</span>
                      <div className="flex gap-4">
                        <label className="flex items-center gap-2 text-sm cursor-pointer">
                          <input type="checkbox" className="rounded border-border text-primary focus:ring-primary" checked={drawerUser.role === 'superadmin' || drawerUser.permissions?.includes(`${resource}:read`)} onChange={e => {
                            if(drawerUser.role === 'superadmin') return;
                            const p = new Set(drawerUser.permissions || []);
                            e.target.checked ? p.add(`${resource}:read`) : p.delete(`${resource}:read`);
                            setDrawerUser({...drawerUser, permissions: Array.from(p)});
                          }} disabled={drawerUser.role === 'superadmin'} />
                          Leitura
                        </label>
                        <label className="flex items-center gap-2 text-sm cursor-pointer">
                          <input type="checkbox" className="rounded border-border text-primary focus:ring-primary" checked={drawerUser.role === 'superadmin' || drawerUser.permissions?.includes(`${resource}:write`)} onChange={e => {
                            if(drawerUser.role === 'superadmin') return;
                            const p = new Set(drawerUser.permissions || []);
                            e.target.checked ? p.add(`${resource}:write`) : p.delete(`${resource}:write`);
                            if(e.target.checked) p.add(`${resource}:read`); // write implies read
                            setDrawerUser({...drawerUser, permissions: Array.from(p)});
                          }} disabled={drawerUser.role === 'superadmin'} />
                          Escrita
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              
              <Button className="w-full mt-4" onClick={handleSaveUser}>Salvar Configurações de Acesso</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const DEFAULT_MAINTENANCE_MESSAGE =
  "Estamos realizando uma manutenção programada para melhorar sua experiência. Voltamos em breve!";

const MAINTENANCE_PRESETS = [
  {
    label: "Manutenção programada",
    text: "Estamos realizando uma manutenção programada para melhorar sua experiência. Voltamos em breve!",
  },
  {
    label: "Atualização de recursos",
    text: "Estamos aplicando novas melhorias e atualizações na plataforma. Em poucos minutos o acesso será restabelecido.",
  },
  {
    label: "Ajuste emergencial",
    text: "Identificamos uma instabilidade e pausamos temporariamente a plataforma para garantir a segurança dos seus dados. Voltamos o mais rápido possível!",
  },
];

function ConfiguracoesAdminView({ onSettingsChanged }: { onSettingsChanged?: () => void }) {
  const [platformData, setPlatformData] = useState({
    platformName: "LotusControl",
    domain: "lotuscontrol.com.br",
    supportEmail: "geevheittecnology@gmail.com",
    pixKey: "",
    pixName: "Geevheith Technology",
    extraUserPrice: 29.9,
    adminWhatsapp: "",
  });
  const [maintenanceData, setMaintenanceData] = useState({
    maintenanceMode: false,
    maintenanceMessage: DEFAULT_MAINTENANCE_MESSAGE,
    maintenanceUpdatedAt: null as string | null,
  });
  const [togglingMaintenance, setTogglingMaintenance] = useState(false);
  const [pixType, setPixType] = useState<"cpf" | "cnpj" | "email" | "celular" | "aleatoria">("cnpj");

  const [trialData, setTrialData] = useState({
    trialDays: 14,
    defaultPlanId: "studio",
    applyToActiveTrials: true,
  });

  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3050'}/api/superadmin/settings`, {
      headers: { 'Authorization': `Bearer ${token}` },
      cache: "no-store",
    })
      .then(res => res.json())
      .then(data => {
        setPlatformData({
          platformName: data.platformName || "LotusControl",
          domain: data.domain || "lotuscontrol.com.br",
          supportEmail: data.supportEmail || "geevheittecnology@gmail.com",
          pixKey: data.pixKey || "",
          pixName: data.pixName || data.platformName || "LotusControl",
          extraUserPrice: typeof data.extraUserPrice === "number" && data.extraUserPrice > 0 ? data.extraUserPrice : 29.9,
          adminWhatsapp: data.adminWhatsapp || "",
        });
        setTrialData(prev => ({
          ...prev,
          trialDays: typeof data.trialDays === "number" ? data.trialDays : 14,
          defaultPlanId: data.defaultPlanId || "studio",
        }));
        setMaintenanceData({
          maintenanceMode: Boolean(data.maintenanceMode),
          maintenanceMessage: data.maintenanceMessage || DEFAULT_MAINTENANCE_MESSAGE,
          maintenanceUpdatedAt: data.maintenanceUpdatedAt || null,
        });
      })
      .catch(console.error);
  }, []);

  const handleToggleMaintenance = async (nextMode: boolean) => {
    const token = localStorage.getItem('token');
    setTogglingMaintenance(true);
    setErrorMsg(null);
    try {
      const cleanMessage = maintenanceData.maintenanceMessage.trim() || DEFAULT_MAINTENANCE_MESSAGE;
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3050'}/api/superadmin/settings`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          maintenanceMode: nextMode,
          maintenanceMessage: cleanMessage,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Erro ao alterar o modo manutenção.");
      }
      setMaintenanceData({
        maintenanceMode: Boolean(data.maintenanceMode),
        maintenanceMessage: data.maintenanceMessage || cleanMessage,
        maintenanceUpdatedAt: data.maintenanceUpdatedAt || new Date().toISOString(),
      });
      window.dispatchEvent(new Event("lotus-maintenance-changed"));
      onSettingsChanged?.();
      showToast(
        data.maintenanceMode
          ? "Modo manutenção ATIVADO! Assinantes agora visualizam o aviso de pausa."
          : "Modo manutenção DESATIVADO! Plataforma liberada para todos os assinantes."
      );
    } catch (e: any) {
      setErrorMsg(e.message || "Erro ao alterar modo manutenção.");
    } finally {
      setTogglingMaintenance(false);
    }
  };

  const handleSaveMaintenanceMessage = async () => {
    await handleToggleMaintenance(maintenanceData.maintenanceMode);
  };

  const normalizePixKey = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return "";
    if (pixType === "cpf" || pixType === "cnpj") {
      return trimmed.replace(/\D/g, "");
    }
    if (pixType === "celular") {
      const digits = trimmed.replace(/\D/g, "");
      if (!digits) return "";
      return digits.startsWith("55") && digits.length >= 12 ? `+${digits}` : `+55${digits}`;
    }
    return trimmed;
  };

  const handleSave = async () => {
    const token = localStorage.getItem('token');
    setSaving(true);
    setErrorMsg(null);
    try {
      const cleanPixKey = normalizePixKey(platformData.pixKey);
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3050'}/api/superadmin/settings`, {
        method: 'PUT',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...platformData,
          pixKey: cleanPixKey,
          ...trialData,
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Erro ao salvar configurações no banco.");
      }
      setPlatformData(prev => ({ ...prev, pixKey: data.pixKey ?? cleanPixKey, pixName: data.pixName ?? prev.pixName }));
      setTrialData(prev => ({ ...prev, trialDays: typeof data.trialDays === "number" ? data.trialDays : prev.trialDays }));
      onSettingsChanged?.();
      showToast(`Configurações gravadas no banco! (Trial: ${data.trialDays ?? trialData.trialDays} dias)`);
    } catch (e: any) {
      setErrorMsg(e.message || "Erro ao salvar configurações.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 relative max-w-5xl">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-foreground">Configurações Globais & Recebimento PIX</h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1">
          Defina os dias de teste grátis da plataforma e a sua Chave PIX oficial para receber as mensalidades quando os salões fecharem um plano.
        </p>
      </div>

      {errorMsg && (
        <div role="alert" className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-medium flex items-center justify-between">
          <span>{errorMsg}</span>
          <button onClick={() => setErrorMsg(null)} className="underline text-xs ml-3">Fechar</button>
        </div>
      )}

      {toast && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-semibold flex items-center justify-between shadow-sm">
          <span>✓ {toast}</span>
          <button onClick={() => setToast(null)} className="underline text-xs ml-3">Fechar</button>
        </div>
      )}

      {/* Card 0: Modo Manutenção / Pausar Plataforma */}
      <div
        className={`rounded-3xl p-6 space-y-5 shadow-sm border-2 transition-colors ${
          maintenanceData.maintenanceMode
            ? "bg-amber-50/70 dark:bg-amber-950/20 border-amber-400"
            : "bg-card border-border"
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                maintenanceData.maintenanceMode
                  ? "bg-amber-500 text-white shadow-md shadow-amber-500/20"
                  : "bg-emerald-500/15 text-emerald-600"
              }`}
            >
              <Wrench className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                    maintenanceData.maintenanceMode
                      ? "bg-amber-100 text-amber-800 border-amber-300"
                      : "bg-emerald-50 text-emerald-700 border-emerald-200"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      maintenanceData.maintenanceMode ? "bg-amber-500 animate-pulse" : "bg-emerald-500"
                    }`}
                  />
                  {maintenanceData.maintenanceMode ? "PLATAFORMA PAUSADA (MANUTENÇÃO)" : "PLATAFORMA ONLINE"}
                </span>
                {maintenanceData.maintenanceUpdatedAt && (
                  <span className="text-[11px] text-muted-foreground">
                    Atualizado em {new Date(maintenanceData.maintenanceUpdatedAt).toLocaleString("pt-BR")}
                  </span>
                )}
              </div>
              <h3 className="font-serif text-lg sm:text-xl font-bold text-foreground">
                Modo Manutenção — Pausar Plataforma
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed max-w-2xl">
                Ligue esta chave para pausar temporariamente o acesso dos assinantes e exibir o aviso personalizado abaixo. O seu painel <strong>SuperAdmin</strong> continua 100% acessível para você desligar quando terminar.
              </p>
            </div>
          </div>

          {/* Botão Liga / Desliga */}
          <div className="flex items-center gap-3 shrink-0 self-start sm:self-center">
            <span className={`text-xs font-bold ${maintenanceData.maintenanceMode ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground"}`}>
              {maintenanceData.maintenanceMode ? "LIGADO" : "DESLIGADO"}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={maintenanceData.maintenanceMode}
              aria-label="Ativar ou desativar modo manutenção"
              disabled={togglingMaintenance}
              onClick={() => handleToggleMaintenance(!maintenanceData.maintenanceMode)}
              className={`relative inline-flex h-9 w-16 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
                maintenanceData.maintenanceMode
                  ? "bg-amber-500 shadow-inner"
                  : "bg-muted-foreground/30"
              }`}
            >
              <span
                className={`inline-flex h-7 w-7 transform items-center justify-center rounded-full bg-white shadow-md transition-transform ${
                  maintenanceData.maintenanceMode ? "translate-x-8" : "translate-x-1"
                }`}
              >
                <Power
                  className={`w-3.5 h-3.5 ${
                    maintenanceData.maintenanceMode ? "text-amber-600" : "text-muted-foreground"
                  }`}
                />
              </span>
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-5 pt-2 border-t border-border/60">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-foreground">
                Mensagem exibida para os assinantes durante a manutenção
              </label>
              <span className="text-[11px] text-muted-foreground">
                {maintenanceData.maintenanceMessage.length}/1000
              </span>
            </div>
            <textarea
              rows={3}
              maxLength={1000}
              value={maintenanceData.maintenanceMessage}
              onChange={(e) =>
                setMaintenanceData((prev) => ({ ...prev, maintenanceMessage: e.target.value }))
              }
              placeholder={DEFAULT_MAINTENANCE_MESSAGE}
              className="w-full rounded-xl border border-border p-3 text-sm outline-none focus:border-primary bg-background resize-none"
            />
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-muted-foreground mr-1">Modelos rápidos:</span>
              {MAINTENANCE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    setMaintenanceData((prev) => ({ ...prev, maintenanceMessage: preset.text }))
                  }
                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-secondary hover:bg-secondary/80 text-foreground border border-border transition-colors cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Button
                size="sm"
                variant={maintenanceData.maintenanceMode ? "outline" : "primary"}
                onClick={handleSaveMaintenanceMessage}
                disabled={togglingMaintenance}
              >
                {togglingMaintenance ? "Salvando..." : "Salvar Mensagem"}
              </Button>
              <Button
                size="sm"
                onClick={() => handleToggleMaintenance(!maintenanceData.maintenanceMode)}
                disabled={togglingMaintenance}
                className={
                  maintenanceData.maintenanceMode
                    ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                    : "bg-amber-600 hover:bg-amber-700 text-white"
                }
              >
                <Power className="w-3.5 h-3.5 mr-1.5" />
                {togglingMaintenance
                  ? "Aplicando..."
                  : maintenanceData.maintenanceMode
                  ? "Desligar Manutenção (Retomar Plataforma)"
                  : "Ligar Manutenção (Pausar Plataforma)"}
              </Button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-border bg-background/90 p-4 space-y-2.5 h-full flex flex-col justify-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Pré-visualização para os assinantes
              </div>
              <div className="flex items-center gap-2 text-amber-600 font-semibold text-sm">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Sistema em Manutenção</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line">
                {maintenanceData.maintenanceMessage.trim() || DEFAULT_MAINTENANCE_MESSAGE}
              </p>
              <div className="text-[11px] text-muted-foreground/80 pt-1 border-t border-border/60">
                Suporte: {platformData.supportEmail || "geevheittecnology@gmail.com"}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Card 1: Chave PIX do SaaS (Recebimento das Assinaturas) */}
        <div className="bg-card border-2 border-primary/30 rounded-3xl p-6 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <Badge variant="success" className="mb-1.5">Recebimento de Mensalidades</Badge>
              <h3 className="font-serif text-lg font-bold text-foreground">Sua Chave PIX para Cobrança dos Planos</h3>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Quando um salão clicar em <strong>"Assinar Plano"</strong> no painel dele, o sistema gerará automaticamente o código <strong>PIX Copia e Cola</strong> no valor do plano (Essencial, Studio ou Elite) direto para esta chave.
          </p>

          <div>
            <label className="text-xs font-semibold text-foreground block mb-1.5">Tipo da sua Chave PIX</label>
            <div className="grid grid-cols-5 gap-1.5">
              {([
                ["cpf", "CPF"],
                ["cnpj", "CNPJ"],
                ["email", "E-mail"],
                ["celular", "Celular"],
                ["aleatoria", "Aleatória"],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPixType(key)}
                  className={`py-2 px-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    pixType === key
                      ? "bg-primary text-white border-primary shadow-2xs"
                      : "bg-background text-muted-foreground border-border hover:text-foreground"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-foreground block mb-1">
              Chave PIX Oficial da Plataforma
            </label>
            <input
              value={platformData.pixKey}
              onChange={(e) => setPlatformData({ ...platformData, pixKey: e.target.value })}
              placeholder={
                pixType === "cpf" ? "Somente os 11 números do CPF" :
                pixType === "cnpj" ? "Somente os 14 números do CNPJ" :
                pixType === "email" ? "financeiro@seudominio.com" :
                pixType === "celular" ? "11999999999" :
                "Chave aleatória UUID (36 caracteres)"
              }
              className="w-full h-11 rounded-xl border border-border px-3.5 text-sm font-mono outline-none focus:border-primary bg-background"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-foreground block mb-1">
              Nome do Favorecido (como aparece no banco)
            </label>
            <input
              value={platformData.pixName}
              onChange={(e) => setPlatformData({ ...platformData, pixName: e.target.value })}
              placeholder="Ex: Geevheith Technology"
              className="w-full h-11 rounded-xl border border-border px-3.5 text-sm outline-none focus:border-primary bg-background"
            />
          </div>

          <Button className="w-full h-11 font-bold" onClick={handleSave} disabled={saving}>
            {saving ? "Gravando no banco..." : "Salvar Chave PIX da Plataforma"}
          </Button>
        </div>

        {/* Card 2: Duração do Teste Grátis (Trial) */}
        <div className="bg-card border border-border rounded-3xl p-6 space-y-4 shadow-2xs flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Badge variant="outline" className="mb-1.5">Regras de Onboarding & Trial</Badge>
                <h3 className="font-serif text-lg font-bold text-foreground">Dias de Teste Grátis (Trial Global)</h3>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
                <Clock className="w-5 h-5" />
              </div>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              Altera automaticamente o número de dias grátis na Landing Page, no Cadastro de novos salões e nos textos dos planos para todos os aparelhos.
            </p>

            <div>
              <label className="text-xs font-semibold text-foreground block mb-1.5">Duração do Trial (em dias)</label>
              <input
                type="number"
                min={0}
                max={365}
                value={trialData.trialDays}
                onChange={(e) => setTrialData({ ...trialData, trialDays: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                className="w-full h-11 rounded-xl border border-border px-3.5 text-base font-bold outline-none focus:border-primary bg-background"
              />
              <div className="flex flex-wrap gap-2 mt-2.5">
                {[3, 7, 10, 14, 30].map(d => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setTrialData({ ...trialData, trialDays: d })}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      trialData.trialDays === d
                        ? "bg-primary text-white border-primary"
                        : "bg-secondary text-muted-foreground border-border hover:text-foreground"
                    }`}
                  >
                    {d} dias
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-muted/40 border border-border text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={trialData.applyToActiveTrials}
                onChange={e => setTrialData({ ...trialData, applyToActiveTrials: e.target.checked })}
                className="mt-0.5 rounded border-border accent-primary"
              />
              <span className="text-muted-foreground leading-relaxed">
                <strong className="text-foreground">Aplicar também aos salões que já estão em Trial hoje</strong> (recalcula o vencimento dos salões em teste a partir de hoje com {trialData.trialDays} dias).
              </span>
            </label>

            <div>
              <label className="text-xs font-semibold text-foreground block mb-1">Plano padrão pré-selecionado no cadastro</label>
              <select
                value={trialData.defaultPlanId}
                onChange={(e) => setTrialData({ ...trialData, defaultPlanId: e.target.value })}
                className="w-full h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-primary bg-background"
              >
                <option value="essencial">Essencial (Inicial / Autônoma)</option>
                <option value="studio">Studio (Intermediário / Equipe)</option>
                <option value="elite">Elite (Completo / VIP)</option>
              </select>
            </div>
          </div>

          <Button className="w-full h-11 font-bold mt-4" onClick={handleSave} disabled={saving}>
            {saving ? "Gravando no banco..." : `Salvar Trial de ${trialData.trialDays} Dias no Banco`}
          </Button>
        </div>
      </div>

      {/* Card 3: Adicionais Avulsos & Alertas */}
      <div className="bg-card border border-border rounded-3xl p-6 space-y-4 shadow-2xs">
        <div>
          <Badge variant="outline" className="mb-1.5">Usuários Extras & Notificações</Badge>
          <h3 className="font-serif text-lg font-bold text-foreground">Preço do Usuário Extra & Alerta WhatsApp</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Define o valor mensal cobrado por cada profissional extra avulso (exibido no painel Essencial e na página /orcamento) e o WhatsApp do administrador para receber avisos automáticos.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-foreground block mb-1">
              Preço por usuário extra avulso (R$/mês)
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={platformData.extraUserPrice}
              onChange={(e) => setPlatformData({ ...platformData, extraUserPrice: Math.max(0, parseFloat(e.target.value) || 0) })}
              className="w-full h-11 rounded-xl border border-border px-3.5 text-sm font-bold outline-none focus:border-primary bg-background"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-foreground block mb-1">
              WhatsApp do Administrador (alertas de solicitações)
            </label>
            <input
              value={platformData.adminWhatsapp}
              onChange={(e) => setPlatformData({ ...platformData, adminWhatsapp: e.target.value })}
              placeholder="Ex.: 11999999999 (opcional)"
              className="w-full h-11 rounded-xl border border-border px-3.5 text-sm outline-none focus:border-primary bg-background"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <Button size="sm" onClick={handleSave} disabled={saving}>
            {saving ? "Salvando..." : "Salvar Adicionais e Alertas"}
          </Button>
        </div>
      </div>

      {/* Card 4: Dados Institucionais da Plataforma */}
      <div className="bg-card border border-border rounded-3xl p-6 space-y-4 shadow-2xs">
        <h3 className="font-serif text-lg font-bold text-foreground">Dados Institucionais da Plataforma</h3>
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1">Nome da Plataforma</label>
            <input
              value={platformData.platformName}
              onChange={(e) => setPlatformData({ ...platformData, platformName: e.target.value })}
              className="w-full h-10 rounded-xl border border-border px-3 text-sm outline-none focus:border-primary bg-background"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1">Domínio Oficial</label>
            <input
              value={platformData.domain}
              onChange={(e) => setPlatformData({ ...platformData, domain: e.target.value })}
              className="w-full h-10 rounded-xl border border-border px-3 text-sm outline-none focus:border-primary bg-background"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1">E-mail de Suporte / Comprovantes</label>
            <input
              value={platformData.supportEmail}
              onChange={(e) => setPlatformData({ ...platformData, supportEmail: e.target.value })}
              className="w-full h-10 rounded-xl border border-border px-3 text-sm outline-none focus:border-primary bg-background"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <Button size="sm" onClick={handleSave} disabled={saving}>
            {saving ? "Salvando..." : "Salvar Dados Institucionais"}
          </Button>
        </div>
      </div>
    </div>
  );
}

const broadcasts = [
  { id: 1, title: "Manutenção programada (V2.0)", audience: "Todos", date: "Ontem, 22:00", status: "sent" },
  { id: 2, title: "Lembrete: Como usar o split de pagamento", audience: "Ativos", date: "Segunda, 10:00", status: "sent" },
  { id: 3, title: "Sua trial está acabando!", audience: "Trial", date: "Hoje, 09:00", status: "sent" },
];

function ComunicacaoView() {
  const [localBroadcasts, setLocalBroadcasts] = useState(broadcasts);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [newMsg, setNewMsg] = useState({ title: "", audience: "Todos os Salões", text: "" });

  const handleSend = () => {
    if(!newMsg.title || !newMsg.text) return alert("Preencha todos os campos");
    setLocalBroadcasts([{ 
      id: Date.now(), 
      title: newMsg.title, 
      audience: newMsg.audience, 
      date: "Agora mesmo", 
      status: "sent" 
    }, ...localBroadcasts]);
    setDrawerOpen(false);
    setNewMsg({ title: "", audience: "Todos os Salões", text: "" });
  };

  return (
    <div className="p-3 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-2xl font-medium">Comunicação e Avisos</h1>
        <Button size="sm" onClick={() => setDrawerOpen(true)}><Megaphone className="w-4 h-4 mr-2" /> Novo Aviso Global</Button>
      </div>

      <div className="bg-card border border-border rounded-2xl overflow-hidden mt-4">
        <table className="w-full min-w-[680px]">
          <thead>
            <tr className="border-b border-border bg-muted/40">
              {["Título do Aviso", "Público-alvo", "Data de envio", "Status"].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {localBroadcasts.map(b => (
              <tr key={b.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                <td className="px-4 py-3 text-sm font-medium">{b.title}</td>
                <td className="px-4 py-3">
                  <Badge variant="outline">{b.audience}</Badge>
                </td>
                <td className="px-4 py-3 text-sm text-muted-foreground">{b.date}</td>
                <td className="px-4 py-3">
                  <Badge variant="success">Enviado</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm animate-in fade-in" onClick={() => setDrawerOpen(false)}>
          <div className="w-full sm:w-[450px] bg-background h-full shadow-2xl flex flex-col animate-in slide-in-from-right" onClick={e => e.stopPropagation()}>
            <div className="h-14 border-b border-border flex items-center justify-between px-6 shrink-0">
              <h3 className="font-medium font-serif">Criar Aviso Global</h3>
              <button onClick={() => setDrawerOpen(false)} className="p-2 hover:bg-muted rounded-lg text-muted-foreground transition-colors"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-6 flex-1 overflow-y-auto space-y-5">
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1">Título do aviso</label>
                <input value={newMsg.title} onChange={e => setNewMsg({...newMsg, title: e.target.value})} placeholder="Ex: Nova atualização disponível" className="w-full h-10 rounded-lg border border-border px-3 text-sm bg-background outline-none focus:border-primary transition-colors" />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1">Público-alvo</label>
                <select value={newMsg.audience} onChange={e => setNewMsg({...newMsg, audience: e.target.value})} className="w-full h-10 rounded-lg border border-border px-3 text-sm bg-background outline-none focus:border-primary transition-colors">
                  <option>Todos os Salões</option>
                  <option>Salões Ativos</option>
                  <option>Salões em Trial</option>
                  <option>Salões Inadimplentes</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1">Mensagem (Markdown suportado)</label>
                <textarea value={newMsg.text} onChange={e => setNewMsg({...newMsg, text: e.target.value})} rows={6} className="w-full rounded-lg border border-border p-3 text-sm bg-background outline-none focus:border-primary transition-colors resize-none" placeholder="Escreva a mensagem aqui..." />
              </div>
              <div className="bg-amber-500/10 text-amber-600 p-3 rounded-lg text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <p>Este aviso aparecerá no dashboard dos salões imediatamente após o envio. Certifique-se de revisar o texto.</p>
              </div>
              <Button className="w-full" onClick={handleSend}>Publicar Aviso Agora</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const auditLevelConfig: Record<string, { label: string; variant: "success" | "warning" | "danger" | "info" | "outline" }> = {
  info: { label: "Info", variant: "info" },
  warning: { label: "Aviso", variant: "warning" },
  success: { label: "Sucesso", variant: "success" },
  danger: { label: "Alerta", variant: "danger" },
};

type AuditLog = {
  id: string;
  action: string;
  user: string;
  resource: string;
  detail: string;
  time: string;
  level: string;
};

function AuditoriaView() {
  const [filter, setFilter] = useState("Todos");
  const [search, setSearch] = useState("");
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const token = localStorage.getItem('token');
    const api = import.meta.env.VITE_API_URL || 'http://localhost:3050';
    setLoading(true);
    fetch(`${api}/api/superadmin/audit-logs`, {
      headers: token ? { 'Authorization': `Bearer ${token}` } : {}
    })
      .then(res => {
        if (!res.ok) throw new Error('Falha ao carregar auditoria');
        return res.json();
      })
      .then(data => {
        setLogs(Array.isArray(data) ? data : []);
        setErrorMsg("");
      })
      .catch(() => {
        setLogs([]);
        setErrorMsg("Não foi possível carregar os logs de auditoria agora.");
      })
      .finally(() => setLoading(false));
  }, []);

  const dataToUse = logs.filter(log => {
    const level = String(log.level || "").toLowerCase();
    const action = String(log.action || "");
    const resource = String(log.resource || "");
    const detail = String(log.detail || "");
    const matchFilter = filter === "Todos" || level === filter.toLowerCase();
    const matchSearch = !search || action.includes(search.toUpperCase()) || resource.toLowerCase().includes(search.toLowerCase()) || detail.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  return (
    <div className="p-3 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-medium">Logs de Auditoria</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Registro de todas as ações administrativas na plataforma</p>
        </div>
        <Button variant="outline" size="sm"><Download className="w-4 h-4 mr-2" /> Exportar Logs (CSV)</Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Total de eventos" value={logs.length.toString()} icon={Shield} color="primary" />
        <StatCard label="Alertas de segurança" value={logs.filter(l => l.level === "danger").length.toString()} icon={AlertCircle} color="rose" />
        <StatCard label="Ações concluídas" value={logs.filter(l => l.level === "success").length.toString()} icon={CheckCircle} color="emerald" />
        <StatCard label="Avisos operacionais" value={logs.filter(l => l.level === "warning").length.toString()} icon={XCircle} color="amber" />
      </div>

      {errorMsg && (
        <div className="bg-amber-500/10 text-amber-700 border border-amber-500/20 rounded-lg px-3 py-2 text-sm">
          {errorMsg}
        </div>
      )}

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 bg-card border border-border rounded-lg px-3 h-9 text-sm text-muted-foreground flex-1 max-w-sm">
          <Search className="w-4 h-4 shrink-0" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar evento, recurso..." className="bg-transparent outline-none placeholder:text-muted-foreground w-full" />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {["Todos", "Info", "Success", "Warning", "Danger"].map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${filter === f ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"}`}>
              {f === "Success" ? "Sucesso" : f === "Warning" ? "Aviso" : f === "Danger" ? "Alerta" : f}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-card border border-border rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[680px]">
          <thead>
            <tr className="border-b border-border bg-muted/40">
              {["ID", "Ação", "Usuário", "Recurso", "Detalhe", "Nível", "Tempo"].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {dataToUse.map(log => (
              <tr key={log.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{log.id}</td>
                <td className="px-4 py-3 font-mono text-xs font-semibold text-foreground">{log.action}</td>
                <td className="px-4 py-3 text-sm text-muted-foreground">{log.user}</td>
                <td className="px-4 py-3 text-sm font-medium">{log.resource}</td>
                <td className="px-4 py-3 text-sm text-muted-foreground max-w-xs truncate">{log.detail}</td>
                <td className="px-4 py-3">
                  <Badge variant={auditLevelConfig[log.level]?.variant || "outline"}>
                    {auditLevelConfig[log.level]?.label || log.level}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-sm text-muted-foreground">{log.time}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {dataToUse.length === 0 && (
          <div className="py-12 text-center text-muted-foreground text-sm">
            {loading ? "Carregando logs..." : "Nenhum evento encontrado."}
          </div>
        )}
      </div>
    </div>
  );
}

// Helper: decode JWT payload without external lib
function decodeToken(token: string): Record<string, any> | null {
  try {
    const payload = token.split('.')[1];
    return JSON.parse(atob(payload));
  } catch {
    return null;
  }
}

function AddonRequestsView({ requests, onRefresh }: { requests: any[]; onRefresh: () => void }) {
  const [filterStatus, setFilterStatus] = useState<"all" | "pending" | "in_progress" | "completed">("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const items = Array.isArray(requests) ? requests : [];
  const filtered = filterStatus === "all" ? items : items.filter((r) => r.status === filterStatus);

  const pendingCount = items.filter((r) => r.status === "pending").length;
  const inProgressCount = items.filter((r) => r.status === "in_progress").length;
  const completedCount = items.filter((r) => r.status === "completed").length;

  const statusMeta: Record<string, { label: string; variant: "warning" | "info" | "success" }> = {
    pending: { label: "Pendente", variant: "warning" },
    in_progress: { label: "Em atendimento", variant: "info" },
    completed: { label: "Concluído", variant: "success" },
  };

  const handleStatusUpdate = async (id: string, status: "pending" | "in_progress" | "completed") => {
    setUpdatingId(id);
    setFeedback(null);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${import.meta.env.VITE_API_URL || "http://localhost:3050"}/api/superadmin/addon-requests/${id}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Erro ao atualizar status.");
      }
      if (data.appliedExtras > 0) {
        setFeedback(`Solicitação concluída! +${data.appliedExtras} usuário(s) extra(s) adicionado(s) automaticamente ao limite do salão.`);
      } else {
        setFeedback("Status da solicitação atualizado com sucesso.");
      }
      onRefresh();
    } catch (e: any) {
      alert(e.message || "Falha ao atualizar status.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-foreground">
            Solicitações Avulsas & Orçamentos
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Pedidos de usuários extras avulsos e WhatsApp com IA enviados pelos clientes. Ao concluir um pedido de usuário extra vinculado a um salão, o limite é atualizado automaticamente.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={onRefresh}>
          ↻ Atualizar lista
        </Button>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-medium flex items-center justify-between">
          <span>✓ {feedback}</span>
          <button onClick={() => setFeedback(null)} className="underline text-xs ml-3 cursor-pointer">Fechar</button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Pendentes" value={String(pendingCount)} sub="Aguardando contato inicial" icon={Clock} color="amber" />
        <StatCard label="Em atendimento" value={String(inProgressCount)} sub="Em negociação ou ativação" icon={Sparkles} color="sky" />
        <StatCard label="Concluídas" value={String(completedCount)} sub="Adicionais liberados" icon={CheckCircle} color="emerald" />
      </div>

      <div className="flex flex-wrap gap-2">
        {([
          ["all", `Todas (${items.length})`],
          ["pending", `Pendentes (${pendingCount})`],
          ["in_progress", `Em atendimento (${inProgressCount})`],
          ["completed", `Concluídas (${completedCount})`],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilterStatus(key)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              filterStatus === key
                ? "bg-primary text-white border-primary"
                : "bg-card text-muted-foreground border-border hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-card border border-border rounded-3xl p-10 text-center space-y-2">
          <Sparkles className="w-8 h-8 text-muted-foreground mx-auto opacity-50" />
          <div className="font-medium text-sm text-foreground">Nenhuma solicitação encontrada</div>
          <p className="text-xs text-muted-foreground">
            Quando um cliente solicitar usuário extra avulso ou WhatsApp com IA em /orcamento, o pedido aparecerá aqui automaticamente.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((req) => {
            const meta = statusMeta[req.status] || statusMeta.pending;
            const isExtraUser = req.addonType === "extra_user";
            return (
              <div key={req.id} className="bg-card border border-border rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={meta.variant}>{meta.label}</Badge>
                      <Badge variant="outline" className="text-[11px]">
                        {isExtraUser ? `Usuário Extra (x${req.quantity || 1})` : "WhatsApp com IA"}
                      </Badge>
                      {req.currentPlan && (
                        <Badge variant="outline" className="text-[11px]">
                          Plano: {req.currentPlan}
                        </Badge>
                      )}
                      {req.appliedAt && (
                        <Badge variant="success" className="text-[10px]">
                          Limite aplicado ao salão
                        </Badge>
                      )}
                    </div>
                    <div className="font-semibold text-sm sm:text-base text-foreground">
                      {req.clientName} <span className="text-muted-foreground font-normal">• {req.companyName}</span>
                    </div>
                    <div className="text-xs text-muted-foreground flex flex-wrap gap-x-4 gap-y-1">
                      <span>Contato: <strong className="text-foreground">{req.contact}</strong></span>
                      <span>
                        Data/Hora:{" "}
                        <strong className="text-foreground">
                          {req.createdAt ? new Date(req.createdAt).toLocaleString("pt-BR") : "—"}
                        </strong>
                      </span>
                      {isExtraUser && Number(req.totalPrice) > 0 && (
                        <span>
                          Adicional:{" "}
                          <strong className="text-primary">
                            R$ {Number(req.totalPrice).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/mês
                          </strong>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {(["pending", "in_progress", "completed"] as const).map((st) => (
                      <Button
                        key={st}
                        size="sm"
                        variant={req.status === st ? "primary" : "outline"}
                        disabled={updatingId === req.id || req.status === st}
                        onClick={() => handleStatusUpdate(req.id, st)}
                        className="text-xs h-8"
                      >
                        {st === "pending" ? "Pendente" : st === "in_progress" ? "Em atendimento" : "Concluído"}
                      </Button>
                    ))}
                  </div>
                </div>

                {req.notes && (
                  <div className="p-3 rounded-xl bg-muted/40 border border-border/60 text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">Observações: </span>
                    {req.notes}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function SuperAdmin() {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState("overview");
  const [overviewData, setOverviewData] = useState<any>(null);
  const [salonsData, setSalonsData] = useState<any[]>([]);
  const [plansData, setPlansData] = useState<any[]>([]);
  const [addonRequestsData, setAddonRequestsData] = useState<any[]>([]);
  const [adminNotifications, setAdminNotifications] = useState<AppNotification[]>([]);
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains("dark"));
  const [adminName, setAdminName] = useState("Administrador");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState(DEFAULT_MAINTENANCE_MESSAGE);
  const [togglingGlobalMaintenance, setTogglingGlobalMaintenance] = useState(false);

  const toggleGlobalMaintenance = async (nextMode: boolean) => {
    const token = localStorage.getItem('token');
    if (!token) return;
    setTogglingGlobalMaintenance(true);
    try {
      const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:3050';
      const res = await fetch(`${apiBase}/api/superadmin/settings`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ maintenanceMode: nextMode }),
      });
      if (res.ok) {
        const data = await res.json();
        setMaintenanceMode(Boolean(data.maintenanceMode));
        if (data.maintenanceMessage) setMaintenanceMessage(data.maintenanceMessage);
        window.dispatchEvent(new Event("lotus-maintenance-changed"));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setTogglingGlobalMaintenance(false);
    }
  };

  const toggleDarkMode = () => {
    if (isDark) {
      document.documentElement.classList.remove("dark");
      setIsDark(false);
    } else {
      document.documentElement.classList.add("dark");
      setIsDark(true);
    }
  };

  const refreshAllData = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    const headers = { 'Authorization': `Bearer ${token}` };
    const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:3050';

    try {
      const [ovRes, salRes, plRes, addonRes, settingsRes] = await Promise.all([
        fetch(`${apiBase}/api/superadmin/overview`, { headers, cache: "no-store" }),
        fetch(`${apiBase}/api/superadmin/salons`, { headers, cache: "no-store" }),
        fetch(`${apiBase}/api/superadmin/plans`, { headers, cache: "no-store" }),
        fetch(`${apiBase}/api/superadmin/addon-requests`, { headers, cache: "no-store" }),
        fetch(`${apiBase}/api/superadmin/settings`, { headers, cache: "no-store" }),
      ]);
      if (ovRes.status === 401 || ovRes.status === 403) {
        navigate('/login', { replace: true });
        return;
      }
      if (settingsRes.ok) {
        const stData = await settingsRes.json();
        setMaintenanceMode(Boolean(stData.maintenanceMode));
        if (stData.maintenanceMessage) setMaintenanceMessage(stData.maintenanceMessage);
      }
      if (ovRes.ok) setOverviewData(await ovRes.json());
      const alerts: AppNotification[] = [];
      if (addonRes.ok) {
        const aData = await addonRes.json();
        const reqList = Array.isArray(aData) ? aData : [];
        setAddonRequestsData(reqList);
        reqList
          .filter((r: any) => r.status === "pending")
          .slice(0, 10)
          .forEach((r: any) => {
            const itemLabel = r.addonType === "extra_user" ? `Usuário Extra (x${r.quantity || 1})` : "WhatsApp com IA";
            alerts.push({
              id: `addon-req-${r.id}`,
              title: `Nova solicitação avulsa: ${itemLabel}`,
              description: `${r.clientName} (${r.companyName}) · Plano ${r.currentPlan || "Não informado"}`,
              time: r.createdAt ? new Date(r.createdAt).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : undefined,
              tone: "warning",
              onClick: () => setActiveSection("solicitacoes"),
            });
          });
      }
      if (salRes.ok) {
        const sData = await salRes.json();
        const list = Array.isArray(sData) ? sData : [];
        setSalonsData(list);
        list.forEach((s: any) => {
          const st = String(s.status || "").toUpperCase();
          if (st === "LATE" || st === "EXPIRED") {
            alerts.push({
              id: `salon-late-${s.id}-${st}`,
              title: `Assinatura ${st === "LATE" ? "em atraso" : "expirada"}: ${s.name}`,
              description: `Plano ${s.plan || "atual"} · Responsável: ${s.owner || "—"}`,
              tone: "danger",
              onClick: () => setActiveSection("saloes"),
            });
          }
        });
      }
      setAdminNotifications(alerts);
      if (plRes.ok) {
        const pData = await plRes.json();
        setPlansData(Array.isArray(pData) ? pData : []);
      }
    } catch (err: any) {
      console.error(err);
    }
  };

  useEffect(() => {
    // ── Auth guard ──────────────────────────────────────
    const token = localStorage.getItem('token');
    const role  = localStorage.getItem('role');

    if (!token || role !== 'superadmin') {
      navigate('/login', { replace: true });
      return;
    }

    // Decode name from JWT
    const decoded = decodeToken(token);
    if (decoded?.name) setAdminName(decoded.name);

    refreshAllData();
  }, [navigate]);

  if (!localStorage.getItem('token') || localStorage.getItem('role') !== 'superadmin') {
    return <Navigate to="/login" replace />;
  }

  const renderContent = () => {
    switch (activeSection) {
      case "overview":
        return (
          <OverviewView
            overviewData={overviewData}
            salonsData={salonsData}
            plansData={plansData}
            onNavigate={setActiveSection}
            onRefresh={refreshAllData}
          />
        );
      case "saloes":
        return <SaloesView salonsData={salonsData} plansData={plansData} onRefresh={refreshAllData} />;
      case "unidades": return <UnidadesView />;
      case "assinaturas": return <AssinaturasView />;
      case "solicitacoes": return <AddonRequestsView requests={addonRequestsData} onRefresh={refreshAllData} />;
      case "planos": return <PlanosView onPlansChanged={refreshAllData} />;
      case "pagamentos": return <PagamentosView />;
      case "usuarios": return <UsuariosView />;
      case "auditoria": return <AuditoriaView />;
      case "suporte": return <SuporteView />;
      case "comunicacao": return <ComunicacaoView />;
      case "configuracoes": return <ConfiguracoesAdminView onSettingsChanged={refreshAllData} />;
      default: return null;
    }
  };

  return (
    <div className="flex h-full bg-background overflow-hidden">
      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 md:hidden transition-opacity"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Drawer Delicado & Sofisticado */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-card border-r border-border flex flex-col md:hidden transition-transform duration-300 ${
        mobileMenuOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
      }`}>
        <div className="h-16 flex items-center justify-between px-5 border-b border-border">
          <div className="flex items-center gap-2.5">
            <BrandLogo className="w-8 h-8 rounded-xl" />
            <div>
              <div className="text-foreground font-serif text-sm font-bold">LotusControl</div>
              <div className="text-primary text-[11px] font-semibold">Centro de Controle</div>
            </div>
          </div>
          <button onClick={() => setMobileMenuOpen(false)} className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 py-3 px-2 space-y-1 overflow-y-auto">
          {NAV.map(item => (
            <button
              key={item.id}
              onClick={() => {
                setActiveSection(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                activeSection === item.id
                  ? "bg-primary/12 text-primary font-semibold shadow-2xs"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-border bg-muted/20">
          <div className="flex items-center gap-2.5">
            <Avatar name={adminName} size="sm" className="shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-foreground text-xs font-semibold truncate">{adminName}</div>
              <div className="text-muted-foreground text-[11px]">Super Administrador</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Desktop Sidebar Suave & Editorial */}
      <aside className="hidden md:flex w-64 shrink-0 bg-card border-r border-border flex-col">
        <div className="h-16 flex items-center gap-2.5 px-5 border-b border-border">
          <BrandLogo className="w-9 h-9 rounded-xl" />
          <div>
            <div className="text-foreground font-serif text-base font-bold leading-tight">LotusControl</div>
            <div className="text-primary text-[11px] font-semibold">Centro de Controle</div>
          </div>
        </div>

        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {NAV.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveSection(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                activeSection === item.id
                  ? "bg-primary/12 text-primary font-semibold shadow-2xs"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-border bg-muted/20">
          <div className="flex items-center gap-2.5">
            <Avatar name={adminName} size="sm" className="shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-foreground text-xs font-semibold truncate">{adminName}</div>
              <div className="text-muted-foreground text-[11px]">Super Administrador</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-14 bg-card border-b border-border flex items-center justify-between px-3 sm:px-6">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button 
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 rounded-lg hover:bg-muted text-foreground cursor-pointer"
              aria-label="Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm font-medium text-foreground sm:text-muted-foreground truncate">
              {NAV.find(n => n.id === activeSection)?.label}
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setActiveSection("configuracoes")}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                maintenanceMode
                  ? "bg-amber-100 text-amber-800 border-amber-300 hover:bg-amber-200/80"
                  : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100/80"
              }`}
              title="Gerenciar Modo Manutenção da plataforma"
            >
              <span className={`w-2 h-2 rounded-full ${maintenanceMode ? "bg-amber-500 animate-pulse" : "bg-emerald-500"}`} />
              {maintenanceMode ? "Em Manutenção" : "Plataforma Online"}
            </button>
            <button onClick={toggleDarkMode} className="p-2 rounded-lg hover:bg-muted text-muted-foreground transition-colors" title={isDark ? "Modo Claro" : "Modo Escuro"}>
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <NotificationBell
              notifications={adminNotifications}
              storageKey="lotuscontrol_admin_read_notifications"
            />
            <Avatar name={adminName} size="sm" />
            <button 
              onClick={() => {
                localStorage.removeItem('token');
                localStorage.removeItem('role');
                localStorage.removeItem('salonSlug');
                navigate('/login', { replace: true });
              }}
              className="p-2 rounded-lg hover:bg-red-50 text-red-500 flex items-center transition-colors ml-1"
              title="Sair da conta"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {maintenanceMode && (
          <div className="bg-amber-500 text-white px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-sm">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold min-w-0">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span className="truncate">
                MODO MANUTENÇÃO ATIVO — Plataforma pausada para assinantes: &ldquo;{maintenanceMessage}&rdquo;
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setActiveSection("configuracoes")}
                className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold transition-colors cursor-pointer"
              >
                Editar aviso
              </button>
              <button
                type="button"
                disabled={togglingGlobalMaintenance}
                onClick={() => toggleGlobalMaintenance(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white text-amber-800 hover:bg-amber-50 text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
              >
                <Power className="w-3.5 h-3.5" />
                {togglingGlobalMaintenance ? "Retomando..." : "Desligar Manutenção"}
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 overflow-y-auto bg-background">
          {renderContent()}
        </main>
      </div>
    </div>
  );
}
