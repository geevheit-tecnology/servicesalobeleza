import { useNavigate } from "react-router-dom";
import { ArrowLeft, RotateCcw, CalendarCheck, CreditCard, ShieldAlert, Sparkles, Mail } from "lucide-react";
import { Button, Badge } from "@/components/ui";
import { ProviderFooter } from "@/components/ProviderFooter";

export default function RefundPolicy() {
  const navigate = useNavigate();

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
              <span className="font-serif text-lg font-semibold tracking-tight">GeevheitBeauty</span>
            </div>
          </div>

          <Badge variant="outline" className="border-primary/20 text-xs text-muted-foreground">
            CDC • Art. 49 (7 Dias)
          </Badge>
        </div>
      </header>

      <main className="flex-1 max-w-5xl mx-auto px-5 py-12 md:py-16 w-full space-y-6 animate-fade-up">
        <div className="border-b border-border pb-8">
          <Badge className="mb-4 bg-primary/10 text-primary border-primary/20">
            Código de Defesa do Consumidor
          </Badge>
          <h1 className="font-serif text-3xl md:text-5xl font-medium tracking-tight mb-4">
            Política de Cancelamento e Reembolso
          </h1>
          <p className="text-muted-foreground text-base md:text-lg max-w-3xl leading-relaxed">
            Transparência total para assinaturas contratadas na plataforma <strong>GeevheitBeauty</strong>, operada por <strong>Geevheith Software Solutions</strong> (São Paulo - SP), em estrita observância ao Código de Defesa do Consumidor (Lei nº 8.078/1990).
          </p>
        </div>

        <section className="p-6 md:p-8 rounded-3xl border border-border bg-card space-y-3">
          <div className="flex items-center gap-2.5 text-foreground font-serif text-xl font-medium">
            <RotateCcw className="w-5 h-5 text-primary" /> 1. Direito de Arrependimento (7 dias corridos)
          </div>
          <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
            Nos termos do <strong>art. 49 do Código de Defesa do Consumidor</strong>, o estabelecimento contratante pode desistir da primeira contratação paga em até <strong>7 (sete) dias corridos</strong> contados da confirmação do pagamento, com restituição integral do valor pago.
          </p>
          <p className="text-sm text-muted-foreground leading-relaxed">
            A solicitação pode ser feita diretamente no painel em <strong>Configurações &gt; Assinatura &amp; Reembolso</strong> (com geração imediata de protocolo) ou pelo e-mail <strong>geevheittecnology@gmail.com</strong>.
          </p>
        </section>

        <section className="p-6 md:p-8 rounded-3xl border border-border bg-card space-y-3">
          <div className="flex items-center gap-2.5 text-foreground font-serif text-xl font-medium">
            <CalendarCheck className="w-5 h-5 text-primary" /> 2. Cancelamento Sem Multa e Sem Fidelidade
          </div>
          <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
            Você pode cancelar sua assinatura a qualquer momento pelo próprio painel do salão (autoatendimento em 1 clique), sem multa rescisória e sem cobrança de fidelidade.
          </p>
          <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-1.5">
            <li>Durante o período de teste gratuito (trial), o cancelamento encerra imediatamente o ciclo sem qualquer cobrança.</li>
            <li>Em planos pagos ativos, salvo solicitação de reembolso dentro dos 7 dias iniciais, o acesso permanece liberado até o final do período já pago, sem renovações futuras.</li>
          </ul>
        </section>

        <section className="p-6 md:p-8 rounded-3xl border border-border bg-card space-y-3">
          <div className="flex items-center gap-2.5 text-foreground font-serif text-xl font-medium">
            <CreditCard className="w-5 h-5 text-primary" /> 3. Prazos e Forma de Estorno
          </div>
          <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-1.5">
            <li><strong>Pagamentos via PIX:</strong> estorno realizado em até <strong>5 dias úteis</strong> para a conta de origem ou chave PIX informada pelo titular da assinatura.</li>
            <li><strong>Pagamentos via Cartão (quando habilitado):</strong> solicitação de estorno enviada ao gateway em até 5 dias úteis, refletindo na fatura conforme regra da operadora do cartão.</li>
          </ul>
        </section>

        <section className="p-6 md:p-8 rounded-3xl border border-border bg-card space-y-3">
          <div className="flex items-center gap-2.5 text-foreground font-serif text-xl font-medium">
            <ShieldAlert className="w-5 h-5 text-primary" /> 4. Sinal PIX entre Cliente Final e Salão
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            O sinal de agendamento pago via PIX pelo cliente final diretamente na conta do salão parceiro é regido pela política de cancelamento do próprio estabelecimento. O GeevheitBeauty não intermedia nem retém esses valores.
          </p>
        </section>

        <div className="p-6 rounded-3xl border border-primary/20 bg-primary/5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Mail className="w-5 h-5 text-primary shrink-0" />
            <p className="text-sm text-muted-foreground">
              Precisa de suporte financeiro? Escreva para <strong>geevheittecnology@gmail.com</strong> ou acesse seu painel.
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <Button variant="outline" onClick={() => navigate("/login")}>
              Acessar Painel
            </Button>
            <Button onClick={() => navigate("/contato")}>
              Fale Conosco
            </Button>
          </div>
        </div>
      </main>

      <ProviderFooter />
    </div>
  );
}
