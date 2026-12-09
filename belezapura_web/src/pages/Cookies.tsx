import { useNavigate } from "react-router-dom";
import { ArrowLeft, Cookie, Settings2, ShieldCheck, BarChart3, Megaphone, Sparkles } from "lucide-react";
import { Button, Badge } from "@/components/ui";
import { ProviderFooter } from "@/components/ProviderFooter";

export default function Cookies() {
  const navigate = useNavigate();

  const openCookieSettings = () => {
    window.dispatchEvent(new CustomEvent("belezapura:open-cookie-settings"));
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-background/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-5 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/")}
              className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer group"
            >
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              <span>Voltar ao Início</span>
            </button>
            <span className="text-border">|</span>
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate("/")}>
              <div className="h-7 w-7 rounded-lg bg-primary flex items-center justify-center shadow-sm">
                <Sparkles className="w-3.5 h-3.5 text-white" />
              </div>
              <span className="font-serif text-lg font-semibold tracking-tight">LotusControl</span>
            </div>
          </div>

          <Badge variant="outline" className="border-primary/20 text-xs text-muted-foreground">
            Política de Cookies • LGPD
          </Badge>
        </div>
      </header>

      <main className="flex-1 max-w-5xl mx-auto px-5 py-12 md:py-16 w-full space-y-8 animate-fade-up">
        <div className="border-b border-border pb-8">
          <Badge className="mb-4 bg-primary/10 text-primary border-primary/20">
            Transparência & Consentimento
          </Badge>
          <h1 className="font-serif text-3xl md:text-5xl font-medium tracking-tight mb-4">
            Política de Cookies e Armazenamento Local
          </h1>
          <p className="text-muted-foreground text-base md:text-lg max-w-3xl leading-relaxed">
            Esta política explica o que são cookies e tecnologias equivalentes (<code className="text-xs bg-muted px-1.5 py-0.5 rounded">localStorage</code>), quais categorias utilizamos no <strong>LotusControl</strong> (operado por <strong>Geevheith Software Solutions</strong>, São Paulo - SP) e como você pode gerenciar seu consentimento a qualquer momento.
          </p>
        </div>

        <section className="grid md:grid-cols-3 gap-4">
          <div className="p-6 rounded-3xl border border-border bg-card space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h2 className="font-serif text-lg font-semibold">1. Cookies Essenciais</h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Necessários para autenticação segura, proteção contra fraudes, seleção de estabelecimento e registro da sua escolha de cookies. Não podem ser desativados pois o sistema depende deles para operar com segurança.
            </p>
            <Badge variant="success" className="text-[10px]">Sempre ativo</Badge>
          </div>

          <div className="p-6 rounded-3xl border border-border bg-card space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
              <BarChart3 className="w-5 h-5" />
            </div>
            <h2 className="font-serif text-lg font-semibold">2. Cookies de Desempenho</h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Coletam métricas agregadas de velocidade de carregamento e estabilidade das páginas, sem venda de dados pessoais. Ativados apenas se você autorizar no banner de consentimento.
            </p>
            <Badge variant="outline" className="text-[10px]">Opcional (Consentimento)</Badge>
          </div>

          <div className="p-6 rounded-3xl border border-border bg-card space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <Megaphone className="w-5 h-5" />
            </div>
            <h2 className="font-serif text-lg font-semibold">3. Cookies de Publicidade</h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Caso campanhas de divulgação sejam habilitadas no futuro, medem a eficácia de anúncios. Atualmente permanecem desativados por padrão até autorização explícita.
            </p>
            <Badge variant="outline" className="text-[10px]">Opcional (Consentimento)</Badge>
          </div>
        </section>

        <section className="p-6 md:p-8 rounded-3xl border border-border bg-card space-y-4">
          <div className="flex items-center gap-2.5">
            <Cookie className="w-5 h-5 text-primary" />
            <h2 className="font-serif text-xl font-medium">Chaves e Finalidades Utilizadas</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-2.5 pr-4 font-semibold">Identificador</th>
                  <th className="py-2.5 pr-4 font-semibold">Categoria</th>
                  <th className="py-2.5 pr-4 font-semibold">Finalidade</th>
                  <th className="py-2.5 font-semibold">Retenção</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 text-muted-foreground">
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-foreground">Sessão e Autenticação</td>
                  <td className="py-2.5 pr-4">Essencial</td>
                  <td className="py-2.5 pr-4">Manter sua sessão autenticada e segura no painel do estabelecimento.</td>
                  <td className="py-2.5">Durante a sessão ativa ou até o encerramento (logout)</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-foreground">Preferências de Privacidade</td>
                  <td className="py-2.5 pr-4">Essencial</td>
                  <td className="py-2.5 pr-4">Armazenar suas escolhas de consentimento de cookies.</td>
                  <td className="py-2.5">12 meses ou até alteração</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <div className="p-6 md:p-8 rounded-3xl border border-primary/20 bg-primary/5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h3 className="font-serif text-xl font-medium">Quer alterar suas preferências?</h3>
            <p className="text-sm text-muted-foreground">
              Você pode revisar ou revogar seu consentimento de cookies não essenciais a qualquer momento.
            </p>
          </div>
          <Button onClick={openCookieSettings} className="shrink-0">
            <Settings2 className="w-4 h-4 mr-1.5" /> Gerenciar Cookies
          </Button>
        </div>
      </main>

      <ProviderFooter />
    </div>
  );
}
