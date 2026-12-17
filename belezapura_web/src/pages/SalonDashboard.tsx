import { useState, useEffect, useMemo } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import {
  LayoutDashboard, Calendar, Users, Clock,
  Menu, X, ChevronDown,
  Building2, Check,
  LogOut, Lock, Crown, Bot, RotateCcw, Zap
} from "lucide-react";
import { Button, Badge, Avatar } from "@/components/ui";
import { BrandLogo } from "@/components/BrandLogo";
import { NotificationBell, type AppNotification } from "@/components/NotificationBell";

import { NAV, DashboardView, AgendaView, AppointmentsView, ClientsView, FinanceiroView, ComissoesView, AvaliacoesView, PaginaSalaoView, ServicosView, ProfissionaisView, HorariosView, RelatoriosView, ConfiguracoesView, NovoAgendamentoModal, EstoqueView, ChatbotWhatsAppView, AssistenteIAView, RadarRetornoView, PreenchimentoRelampagoView } from './dashboard/views';

export default function SalonDashboard() {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unit, setUnit] = useState("Meu salão");
  const [showModal, setShowModal] = useState(false);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [role] = useState<string>(localStorage.getItem('role') || 'owner');
  const [userName] = useState<string>(localStorage.getItem('userName') || 'Responsável');


  const [returnRadarEnabled, setReturnRadarEnabled] = useState<boolean>(false);
  const [flashFillEnabled, setFlashFillEnabled] = useState<boolean>(false);
  const [salonNotifications, setSalonNotifications] = useState<AppNotification[]>([]);

  const allowedNav = useMemo(() => {
    const extra: any[] = [];
    if (returnRadarEnabled) extra.push({ id: "radar", label: "Radar de Retorno", icon: RotateCcw });
    if (flashFillEnabled) extra.push({ id: "relampago", label: "Preenchimento Relâmpago", icon: Zap });
    const baseNav = extra.length > 0 ? [...NAV, ...extra] : NAV;
    if (role === 'professional') {
      return baseNav.filter(n => ['agenda', 'avaliacoes', 'pagina'].includes(n.id));
    }
    if (role === 'receptionist') {
      return baseNav.filter(n => !['financeiro', 'comissoes', 'relatorios', 'configuracoes', 'estoque', 'radar', 'relampago'].includes(n.id));
    }
    return baseNav;
  }, [role, returnRadarEnabled, flashFillEnabled]);

  const [planName, setPlanName] = useState<string>("Trial 14 Dias");
  const [trialExpired, setTrialExpired] = useState<boolean>(false);
  const [daysRemaining, setDaysRemaining] = useState<number>(14);
  const [isTrial, setIsTrial] = useState<boolean>(true);
  const [showUpgradeModal, setShowUpgradeModal] = useState<boolean>(false);
  const [upgradingPlan, setUpgradingPlan] = useState<string | null>(null);
  const [upgradeError, setUpgradeError] = useState<string | null>(null);
  const [upgradePaymentInfo, setUpgradePaymentInfo] = useState<{
    planName: string;
    amount: number;
    pixCode: string;
    pixKey: string;
    pixName: string;
    message: string;
  } | null>(null);
  const [copiedUpgradePix, setCopiedUpgradePix] = useState(false);

  useEffect(() => {
    if (token) {
      fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3050'}/api/salon/details`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      .then(res => {
        if (res.status === 503) {
          window.dispatchEvent(new Event("lotus-maintenance-changed"));
          return null;
        }
        if (res.status === 401 || res.status === 403) {
          localStorage.removeItem('token');
          localStorage.removeItem('role');
          localStorage.removeItem('userName');
          setToken(null);
          return null;
        }
        return res.json();
      })
      .then(data => {
        if (data) {
          setReturnRadarEnabled(Boolean(data.returnRadarEnabled));
          setFlashFillEnabled(Boolean(data.flashFillEnabled));
          if (data.trialExpired) {
            setTrialExpired(true);
          }
          if (typeof data.daysRemaining === 'number') {
            setDaysRemaining(data.daysRemaining);
          }
          if (typeof data.trialTotalDays === 'number' && data.trialTotalDays > 0) {
            setPlanName(`Trial ${data.trialTotalDays} Dias`);
          }
          if (data.subscriptions && data.subscriptions.length > 0) {
            const sub = data.subscriptions.find((s: any) => s.status === "ACTIVE" || s.status === "TRIAL") || data.subscriptions[0];
            const pName = sub?.plan?.name || "";
            if (sub?.status === "ACTIVE" && !data.trialExpired) {
              setIsTrial(false);
              setTrialExpired(false);
              if (pName) setPlanName(`Plano ${pName}`);
            } else if (sub?.status === "TRIAL" && !data.trialExpired) {
              setIsTrial(true);
              if (pName) setPlanName(`${pName} (Trial)`);
            } else if (pName) {
              setPlanName(`Plano ${pName}`);
            }
          }
        }
      })
      .catch(console.error);
    }
  }, [token]);

  const handleUpgrade = async (selectedPlan: string) => {
    if (upgradingPlan) return; // Anti-double click protection
    setUpgradingPlan(selectedPlan);
    setUpgradeError(null);

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3050'}/api/salon/upgrade-plan`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ planName: selectedPlan })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || data.error || 'Erro ao processar assinatura.');
      }

      setUpgradePaymentInfo({
        planName: data.planName || selectedPlan,
        amount: Number(data.amount || 0),
        pixCode: data.pixCode || "",
        pixKey: data.pixKey || "",
        pixName: data.pixName || "LotusControl",
        message: data.message || "Solicitação registrada! Realize o pagamento via Pix para ativar seu plano.",
      });
    } catch (err: any) {
      setUpgradeError(err.message || 'Falha na comunicação com o servidor.');
    } finally {
      setUpgradingPlan(null);
    }
  };

  useEffect(() => {
    if (!allowedNav.find(n => n.id === activeSection)) {
      setActiveSection(allowedNav[0]?.id || 'dashboard');
    }
  }, [allowedNav, activeSection]);

  useEffect(() => {
    if (!token) return;
    const apiBase = import.meta.env.VITE_API_URL || "http://localhost:3050";
    const headers = { Authorization: `Bearer ${token}` };

    const loadNotifications = () => {
      Promise.all([
        fetch(`${apiBase}/api/appointments`, { headers }).then(r => r.ok ? r.json() : []).catch(() => []),
        fetch(`${apiBase}/api/salon/products`, { headers }).then(r => r.ok ? r.json() : []).catch(() => []),
        fetch(`${apiBase}/api/salon/addon-requests`, { headers }).then(r => r.ok ? r.json() : []).catch(() => []),
      ]).then(([appts, products, addonRequests]) => {
        const items: AppNotification[] = [];
        if (Array.isArray(addonRequests)) {
          addonRequests.slice(0, 6).forEach((req: any) => {
            const itemLabel = req.addonType === "extra_user"
              ? `Usuário Extra (x${req.quantity || 1})`
              : "WhatsApp com IA";
            const statusInfo = req.status === "completed"
              ? {
                  title: `Orçamento concluído: ${itemLabel}`,
                  desc: req.appliedAt
                    ? "Seu limite de profissionais já foi atualizado automaticamente."
                    : "Sua solicitação de adicional foi concluída pela equipe.",
                  tone: "info" as const,
                }
              : req.status === "in_progress"
              ? {
                  title: `Orçamento em atendimento: ${itemLabel}`,
                  desc: "Nossa equipe já está atendendo sua solicitação de adicional.",
                  tone: "info" as const,
                }
              : {
                  title: `Orçamento recebido: ${itemLabel}`,
                  desc: "Sua solicitação foi enviada e aguarda atendimento da equipe.",
                  tone: "warning" as const,
                };
            items.push({
              id: `addon-${req.id}-${req.status}`,
              title: statusInfo.title,
              description: statusInfo.desc,
              time: req.updatedAt
                ? new Date(req.updatedAt).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })
                : undefined,
              tone: statusInfo.tone,
              onClick: () => setActiveSection(req.addonType === "extra_user" ? "profissionais" : "chatbot"),
            });
          });
        }
        if (Array.isArray(appts)) {
          appts
            .filter((a: any) => a.status === "waiting")
            .slice(0, 8)
            .forEach((a: any) => {
              items.push({
                id: `appt-${a.id}`,
                title: "Novo agendamento aguardando confirmação",
                description: `${a.client?.name || "Cliente"} · ${a.service?.name || "Serviço"}`,
                time: a.date ? new Date(a.date).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) : undefined,
                tone: "danger",
                onClick: () => setActiveSection("agendamentos"),
              });
            });
        }
        if (Array.isArray(products)) {
          products
            .filter((p: any) => Number(p.qtde) <= Number(p.min))
            .slice(0, 5)
            .forEach((p: any) => {
              items.push({
                id: `stock-${p.id}-${p.qtde}`,
                title: `Estoque baixo: ${p.nome}`,
                description: `Restam ${p.qtde} unidade(s) (mínimo ${p.min}).`,
                tone: "warning",
                onClick: () => setActiveSection("estoque"),
              });
            });
        }
        if (trialExpired) {
          items.push({
            id: "trial-expired",
            title: "Período de teste encerrado",
            description: "Escolha um plano para reativar novos agendamentos.",
            tone: "danger",
            onClick: () => setShowUpgradeModal(true),
          });
        } else if (isTrial && daysRemaining <= 5) {
          items.push({
            id: `trial-expiring-${daysRemaining}`,
            title: `Seu teste grátis vence em ${daysRemaining} dia(s)`,
            description: "Toque para conhecer os planos e manter sua agenda ativa.",
            tone: "warning",
            onClick: () => setShowUpgradeModal(true),
          });
        }
        setSalonNotifications(items);
      });
    };

    loadNotifications();
    window.addEventListener("belezapura:appointments-updated", loadNotifications);
    return () => window.removeEventListener("belezapura:appointments-updated", loadNotifications);
  }, [token, trialExpired, isTrial, daysRemaining]);

  const [availablePlans, setAvailablePlans] = useState<any[]>([]);
  useEffect(() => { fetch(`${import.meta.env.VITE_API_URL || "http://localhost:3050"}/api/public/plans`).then(res => { if (!res.ok) throw new Error("Falha ao carregar planos."); return res.json(); }).then(setAvailablePlans).catch(error => setUpgradeError(error.message)); }, []);
  if (!token) return <Navigate to="/login" replace />;

  const currentPlanTier = useMemo(() => {
    const lower = planName.toLowerCase();
    if (lower.includes("elite") || lower.includes("vip") || role === "superadmin") return 3;
    if (lower.includes("essencial") || lower.includes("básico") || lower.includes("basico")) return 1;
    if (lower.includes("studio") || lower.includes("equipe") || lower.includes("trial")) return 2;
    return 2;
  }, [planName, role]);

  const requiredTierForSection = (sectionId: string): { tier: number; planLabel: string; reason: string } | null => {
    if (["comissoes", "estoque", "relatorios", "financeiro"].includes(sectionId)) {
      return {
        tier: 2,
        planLabel: "Studio (Intermediário / Equipe)",
        reason: "Gestão financeira completa, rateio de comissões, controle de estoque e relatórios gerenciais fazem parte dos planos Studio e Elite.",
      };
    }
    if (sectionId === "chatbot") {
      return {
        tier: 3,
        planLabel: "Elite (Completo / VIP)",
        reason: "A Automação de WhatsApp & Bot IA 24h (com ativação técnica e franquia mensal) é exclusiva da categoria Elite. Nos demais planos, os lembretes são enviados com 1 clique pela agenda.",
      };
    }
    return null;
  };

  const renderContent = () => {
    const reqTier = requiredTierForSection(activeSection);
    if (reqTier && currentPlanTier < reqTier.tier) {
      return (
        <div className="p-6 max-w-xl mx-auto mt-10">
          <div className="bg-card border border-border rounded-3xl p-8 text-center space-y-4 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <Badge variant="purple">Recurso exclusivo — {reqTier.planLabel}</Badge>
            <h2 className="font-serif text-2xl font-semibold">Faça upgrade para liberar este módulo</h2>
            <p className="text-sm text-muted-foreground">{reqTier.reason}</p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
              {activeSection === "chatbot" && (
                <Button onClick={() => navigate("/orcamento?tipo=whatsapp_ai")}>
                  Solicitar WhatsApp com IA (Orçamento)
                </Button>
              )}
              <Button
                variant={activeSection === "chatbot" ? "outline" : "primary"}
                onClick={() => setShowUpgradeModal(true)}
              >
                Ver planos e fazer upgrade
              </Button>
            </div>
          </div>
        </div>
      );
    }

    switch (activeSection) {
      case "dashboard": return <DashboardView onNewAppointment={() => setShowModal(true)} />;
      case "agenda": return <AgendaView onNewAppointment={() => setShowModal(true)} />;
      case "agendamentos": return <AppointmentsView onNewAppointment={() => setShowModal(true)} />;
      case "clientes": return <ClientsView />;
      case "servicos": return <ServicosView />;
      case "profissionais": return <ProfissionaisView />;
      case "horarios": return <HorariosView />;
      case "financeiro": return <FinanceiroView />;
      case "comissoes": return <ComissoesView />;
      case "estoque": return <EstoqueView />;
      case "avaliacoes": return <AvaliacoesView />;
      case "pagina": return <PaginaSalaoView />;
      case "assistente-ia": return <AssistenteIAView />;
      case "chatbot": return <ChatbotWhatsAppView />;
      case "radar": return returnRadarEnabled ? <RadarRetornoView /> : null;
      case "relampago": return flashFillEnabled ? <PreenchimentoRelampagoView /> : null;
      case "relatorios": return <RelatoriosView />;
      case "configuracoes": return <ConfiguracoesView />;
      default: return null;
    }
  };

  const getRoleLabel = () => {
    if (role === 'professional') return 'Profissional';
    if (role === 'receptionist') return 'Recepcionista';
    return 'Administradora';
  };

  return (
    <div className="flex h-full bg-background">
      {showModal && <NovoAgendamentoModal onClose={() => setShowModal(false)} />}
      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden transition-opacity animate-in fade-in"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Drawer */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-card border-r border-border flex flex-col md:hidden transition-transform duration-300 ${
        mobileMenuOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
      }`}>
        <div className="h-14 flex items-center justify-between px-4 border-b border-border">
          <div className="flex items-center gap-2">
            <BrandLogo className="w-7 h-7 rounded-lg" />
            <div className="flex flex-col">
              <span className="font-bold text-sm leading-tight">Lotus<span className="text-primary">Control</span></span>
              <span className="text-[10px] text-primary font-semibold">{planName}</span>
            </div>
          </div>
          <button onClick={() => setMobileMenuOpen(false)} className="p-1.5 rounded-lg hover:bg-muted cursor-pointer">
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>

        <nav className="flex-1 py-2 overflow-y-auto">
          {allowedNav.map(item => (
            <button
              key={item.id}
              onClick={() => {
                setActiveSection(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-all cursor-pointer ${
                activeSection === item.id
                  ? "bg-primary/10 text-primary border-r-2 border-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <div className="flex items-center justify-between flex-1 min-w-0">
                <span className="truncate">{item.label}</span>
                {(item as any).badge && (
                  <span className="text-[8px] bg-gradient-to-r from-amber-500/20 to-amber-600/20 text-amber-600 dark:text-amber-400 font-extrabold px-1.5 py-0.5 rounded border border-amber-500/30 shrink-0 ml-1">
                    {(item as any).badge}
                  </span>
                )}
              </div>
            </button>
          ))}
        </nav>

        <div className="p-3 border-t border-border">
          <div className="flex items-center gap-2 mb-2">
            <Avatar name={userName.split(' (')[0]} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium truncate">{userName.split(' (')[0]}</div>
              <div className="text-xs text-muted-foreground">{getRoleLabel()}</div>
            </div>
          </div>
          <button 
            onClick={() => {
              localStorage.removeItem("token");
              localStorage.removeItem("role");
              localStorage.removeItem("userName");
              navigate("/login", { replace: true });
            }}
            className="w-full flex items-center justify-center gap-2 p-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold transition-colors cursor-pointer border border-red-200"
          >
            <LogOut className="w-4 h-4" />
            <span>Sair da conta</span>
          </button>
        </div>
      </aside>

      {/* Desktop Sidebar */}
      <aside className={`hidden md:flex ${sidebarOpen ? "w-60" : "w-16"} shrink-0 bg-card border-r border-border flex-col transition-all duration-300`}>
        <div className="h-14 flex items-center justify-between px-4 border-b border-border">
          {sidebarOpen && (
            <div className="flex items-center gap-2">
              <BrandLogo className="w-7 h-7 rounded-lg" />
              <div className="flex flex-col">
                <span className="font-bold text-sm leading-tight">Lotus<span className="text-primary">Control</span></span>
                <span className="text-[10px] text-primary font-semibold">{planName}</span>
              </div>
            </div>
          )}
          <button onClick={() => setSidebarOpen(v => !v)} className="p-1.5 rounded-lg hover:bg-muted ml-auto cursor-pointer">
            <Menu className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>

        {sidebarOpen && (
          <div className="px-3 py-2 border-b border-border">
            <button className="w-full flex items-center justify-between bg-secondary rounded-lg px-3 py-2 text-sm">
              <div className="flex items-center gap-2">
                <Building2 className="w-3.5 h-3.5 text-muted-foreground" />
                <span className="text-muted-foreground font-medium truncate">{unit}</span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            </button>
          </div>
        )}

        <nav className="flex-1 py-2 overflow-y-auto">
          {allowedNav.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveSection(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-all cursor-pointer ${
                activeSection === item.id
                  ? "bg-primary/10 text-primary border-r-2 border-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              {sidebarOpen && (
                <div className="flex items-center justify-between flex-1 min-w-0">
                  <span className="truncate">{item.label}</span>
                  {(item as any).badge && (
                    <span className="text-[8px] bg-gradient-to-r from-amber-500/20 to-amber-600/20 text-amber-600 dark:text-amber-400 font-extrabold px-1.5 py-0.5 rounded border border-amber-500/30 shrink-0 ml-1">
                      {(item as any).badge}
                    </span>
                  )}
                </div>
              )}
            </button>
          ))}
        </nav>

        {sidebarOpen && (
          <div className="p-3 border-t border-border">
            <div className="flex items-center gap-2">
              <Avatar name={userName.split(' (')[0]} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium truncate">{userName.split(' (')[0]}</div>
                <div className="text-xs text-muted-foreground">{getRoleLabel()}</div>
              </div>
              <button 
                onClick={() => {
                  localStorage.removeItem("token");
                  localStorage.removeItem("role");
                  localStorage.removeItem("userName");
                  window.location.reload();
                }}
                className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 transition-colors"
                title="Sair"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
        {/* Topbar */}
        <header className="h-14 bg-card border-b border-border flex items-center justify-between px-3 sm:px-6">
          <div className="flex items-center gap-2 sm:gap-4 min-w-0">
            <button 
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 rounded-lg hover:bg-muted text-foreground cursor-pointer shrink-0"
              aria-label="Abrir menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-semibold text-sm sm:text-base truncate">{NAV.find(n => n.id === activeSection)?.label}</span>
            {isTrial && (
              <div className="hidden lg:flex items-center gap-2 px-3 py-1 bg-amber-500/10 border border-amber-500/30 rounded-full text-xs text-amber-600 dark:text-amber-400 font-medium shrink-0">
                <Clock className="w-3.5 h-3.5 text-amber-500" />
                <span>Demonstração: {daysRemaining} {daysRemaining === 1 ? 'dia restante' : 'dias restantes'}</span>
                <button 
                  onClick={() => setShowUpgradeModal(true)} 
                  className="ml-1 text-[11px] underline font-bold hover:text-amber-700 cursor-pointer"
                >
                  Assinar Plano
                </button>
              </div>
            )}
            {role === 'superadmin' && (
              <button
                onClick={() => navigate('/superadmin')}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded-full text-xs font-semibold cursor-pointer transition-colors"
                title="Ir para o painel de administração global"
              >
                <Crown className="w-3.5 h-3.5 text-purple-600" />
                <span>Painel SuperAdmin</span>
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-1.5 text-xs sm:text-sm text-muted-foreground">
              <Building2 className="w-3.5 h-3.5" />
              <select
                value={unit}
                onChange={e => setUnit(e.target.value)}
                className="bg-transparent border-0 outline-none text-xs sm:text-sm text-muted-foreground cursor-pointer"
              >
                <option>Meu salão</option>
              </select>
            </div>
            <NotificationBell
              notifications={salonNotifications}
              storageKey="lotuscontrol_salon_read_notifications"
            />
            <Avatar name={userName.split(' (')[0]} size="sm" />
            <button
              onClick={() => {
                localStorage.removeItem("token");
                localStorage.removeItem("role");
                localStorage.removeItem("userName");
                navigate("/login", { replace: true });
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl hover:bg-red-50 text-red-500 hover:text-red-600 text-xs font-semibold transition-colors cursor-pointer border border-transparent hover:border-red-200"
              title="Sair da conta"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden min-w-0 bg-background pb-20 md:pb-6">
          {renderContent()}
        </main>

        {/* Mobile App Bottom Navigation Bar (PWA Style) */}
        <nav className="md:hidden fixed bottom-0 inset-x-0 bg-card/95 backdrop-blur-md border-t border-border z-30 flex items-center justify-around h-16 px-1 shadow-lg safe-area-bottom">
          <button
            onClick={() => setActiveSection("dashboard")}
            className={`flex flex-col items-center justify-center flex-1 py-1 transition-colors cursor-pointer ${
              activeSection === "dashboard" ? "text-primary font-semibold" : "text-muted-foreground"
            }`}
          >
            <LayoutDashboard className="w-5 h-5 mb-0.5" />
            <span className="text-[10px]">Início</span>
          </button>

          <button
            onClick={() => setActiveSection("agenda")}
            className={`flex flex-col items-center justify-center flex-1 py-1 transition-colors cursor-pointer ${
              activeSection === "agenda" ? "text-primary font-semibold" : "text-muted-foreground"
            }`}
          >
            <Calendar className="w-5 h-5 mb-0.5" />
            <span className="text-[10px]">Agenda</span>
          </button>

          <button
            onClick={() => setActiveSection("chatbot")}
            className={`flex flex-col items-center justify-center flex-1 py-1 relative transition-colors cursor-pointer ${
              activeSection === "chatbot" ? "text-primary font-semibold" : "text-muted-foreground"
            }`}
          >
            <div className="relative">
              <Bot className="w-5 h-5 mb-0.5" />
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </div>
            <span className="text-[10px]">IA Zap</span>
          </button>

          <button
            onClick={() => setActiveSection("clientes")}
            className={`flex flex-col items-center justify-center flex-1 py-1 transition-colors cursor-pointer ${
              activeSection === "clientes" ? "text-primary font-semibold" : "text-muted-foreground"
            }`}
          >
            <Users className="w-5 h-5 mb-0.5" />
            <span className="text-[10px]">Clientes</span>
          </button>

          <button
            onClick={() => setMobileMenuOpen(true)}
            className="flex flex-col items-center justify-center flex-1 py-1 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <Menu className="w-5 h-5 mb-0.5" />
            <span className="text-[10px]">Mais</span>
          </button>
        </nav>
      </div>

      {(trialExpired || showUpgradeModal) && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto space-y-5 shadow-2xl">
            <div className="flex justify-between items-center gap-3">
              <div>
                <h2 className="font-serif text-xl sm:text-2xl font-bold">
                  {upgradePaymentInfo
                    ? `Pagamento da Assinatura — Plano ${upgradePaymentInfo.planName}`
                    : trialExpired
                    ? "Regularizar assinatura"
                    : "Escolha o plano ideal para o seu espaço"}
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {upgradePaymentInfo
                    ? "Pague via PIX Copia e Cola abaixo para liberar seus 30 dias de assinatura."
                    : "Quanto maior a categoria do plano, mais módulos e benefícios do sistema são liberados."}
                </p>
              </div>
              <Button
                variant="ghost"
                onClick={() => {
                  setUpgradePaymentInfo(null);
                  setShowUpgradeModal(false);
                }}
                disabled={trialExpired && !upgradePaymentInfo}
              >
                Fechar
              </Button>
            </div>

            {upgradeError && <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl p-3">{upgradeError}</p>}

            {upgradePaymentInfo ? (
              <div className="bg-muted/30 border border-border rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-border">
                  <div>
                    <Badge variant="success" className="mb-1">Solicitação Registrada</Badge>
                    <h3 className="font-serif text-lg font-bold text-foreground">
                      Plano {upgradePaymentInfo.planName}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Favorecido: <strong>{upgradePaymentInfo.pixName}</strong>
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <span className="text-xs text-muted-foreground block">Valor mensal</span>
                    <span className="font-serif text-2xl sm:text-3xl font-extrabold text-primary">
                      R$ {Number(upgradePaymentInfo.amount).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>

                {upgradePaymentInfo.pixCode ? (
                  <div className="space-y-3">
                    <label className="text-xs font-semibold text-foreground block">
                      Código PIX Copia e Cola (cole no aplicativo do seu banco):
                    </label>
                    <div className="p-3 rounded-xl bg-background border border-border font-mono text-xs break-all select-all text-muted-foreground">
                      {upgradePaymentInfo.pixCode}
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <Button
                        onClick={() => {
                          navigator.clipboard.writeText(upgradePaymentInfo.pixCode);
                          setCopiedUpgradePix(true);
                          setTimeout(() => setCopiedUpgradePix(false), 3000);
                        }}
                        className="flex-1 min-h-11 font-bold"
                      >
                        {copiedUpgradePix ? "✓ Código PIX Copiado!" : "Copiar Código PIX Copia e Cola"}
                      </Button>
                    </div>
                    {upgradePaymentInfo.pixKey && (
                      <p className="text-xs text-muted-foreground">
                        Ou pague diretamente para a Chave PIX: <strong className="font-mono text-foreground select-all">{upgradePaymentInfo.pixKey}</strong>
                      </p>
                    )}
                  </div>
                ) : upgradePaymentInfo.pixKey ? (
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground">Chave PIX oficial para pagamento:</p>
                    <div className="p-3 rounded-xl bg-background border border-border font-mono text-sm font-bold select-all">
                      {upgradePaymentInfo.pixKey}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    {upgradePaymentInfo.message}
                  </p>
                )}

                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs leading-relaxed">
                  Após realizar o PIX, o administrador confere o recebimento e libera automaticamente 30 dias de acesso completo ao plano <strong>{upgradePaymentInfo.planName}</strong>.
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="outline" onClick={() => setUpgradePaymentInfo(null)}>
                    Escolher outro plano
                  </Button>
                  <Button
                    onClick={() => {
                      setUpgradePaymentInfo(null);
                      setShowUpgradeModal(false);
                    }}
                  >
                    Concluir
                  </Button>
                </div>
              </div>
            ) : (
              <div className="grid sm:grid-cols-3 gap-4">
                {availablePlans.map(p => (
                  <div key={p.id} className={`p-5 border rounded-2xl flex flex-col justify-between space-y-4 ${p.highlight ? "border-2 border-primary shadow-md" : "border-border"}`}>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="outline" className="text-[10px]">{p.category || "Plano Mensal"}</Badge>
                        {p.highlight && <Badge variant="success" className="text-[10px]">★ Mais Escolhido</Badge>}
                      </div>
                      <h3 className="font-serif text-lg font-bold">{p.name}</h3>
                      <div>
                        <span className="font-serif text-2xl font-bold">
                          R$ {Number(p.price).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </span>
                        <span className="text-xs text-muted-foreground">/mês</span>
                      </div>
                      <ul className="text-xs space-y-2 pt-2 border-t border-border">
                        {(Array.isArray(p.features) ? p.features : []).map((f: string, idx: number) => (
                          <li key={idx} className="flex items-start gap-2">
                            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <Button className="w-full" disabled={upgradingPlan !== null} onClick={() => handleUpgrade(p.name)}>
                      {upgradingPlan === p.name ? "Gerando PIX..." : `Assinar ${p.name} via PIX`}
                    </Button>
                  </div>
                ))}
              </div>
            )}
            {trialExpired && (
              <Button variant="outline" onClick={() => { localStorage.removeItem("token"); window.location.assign("/login"); }}>
                Encerrar sessão
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
