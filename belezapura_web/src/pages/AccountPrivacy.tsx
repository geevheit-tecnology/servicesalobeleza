import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Download, Trash2, ShieldCheck, AlertTriangle, Sparkles } from "lucide-react";
import { Button, Badge, Input } from "@/components/ui";
import { api } from "@/lib/api";
import { ProviderFooter } from "@/components/ProviderFooter";

export default function AccountPrivacy() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const handleExport = async () => {
    setErrorMsg("");
    setStatusMsg("");
    setExporting(true);
    try {
      const data = await api("/account/export");
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `belezapura-meus-dados-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setStatusMsg("Arquivo JSON com todos os seus dados exportado com sucesso (Art. 18 da LGPD).");
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao exportar dados.");
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setStatusMsg("");
    if (confirmText.trim().toUpperCase() !== "EXCLUIR") {
      setErrorMsg("Digite EXCLUIR em letras maiúsculas para confirmar.");
      return;
    }
    setDeleting(true);
    try {
      await api("/account", {
        method: "DELETE",
        body: JSON.stringify({ password, confirm: confirmText.trim().toUpperCase() }),
      });
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      localStorage.removeItem("userName");
      localStorage.removeItem("salonSlug");
      navigate("/", { replace: true });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Não foi possível excluir a conta.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-background/90 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-5 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(token ? "/admin" : "/login")}
              className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{token ? "Voltar ao Painel" : "Fazer Login"}</span>
            </button>
            <span className="text-border">|</span>
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-lg bg-primary flex items-center justify-center shadow-sm">
                <Sparkles className="w-3.5 h-3.5 text-white" />
              </div>
              <span className="font-serif text-lg font-semibold">GeevheitBeauty</span>
            </div>
          </div>
          <Badge variant="outline" className="text-xs">Direitos LGPD • Art. 18</Badge>
        </div>
      </header>

      <main className="flex-1 max-w-4xl mx-auto px-5 py-12 w-full space-y-8 animate-fade-up">
        <div className="border-b border-border pb-6">
          <h1 className="font-serif text-3xl md:text-4xl font-medium tracking-tight mb-2">
            Exportar Meus Dados &amp; Excluir Minha Conta
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Em conformidade com o Art. 18 da LGPD, você tem autonomia total para baixar uma cópia estruturada dos seus dados ou solicitar a remoção definitiva da sua conta e do seu salão.
          </p>
        </div>

        {!token ? (
          <div className="p-8 rounded-3xl border border-border bg-card text-center space-y-4">
            <ShieldCheck className="w-10 h-10 text-primary mx-auto" />
            <h2 className="font-serif text-xl font-medium">Autenticação necessária</h2>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Para proteger seus dados contra acessos não autorizados, entre na sua conta para exportar seus arquivos ou excluir sua conta em autoatendimento.
            </p>
            <Button onClick={() => navigate("/login")}>Entrar na minha conta</Button>
          </div>
        ) : (
          <div className="space-y-6">
            {statusMsg && (
              <div role="status" className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
                {statusMsg}
              </div>
            )}
            {errorMsg && (
              <div role="alert" className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm">
                {errorMsg}
              </div>
            )}

            <section className="p-6 md:p-8 rounded-3xl border border-border bg-card space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                  <Download className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-serif text-xl font-medium">Exportar meus dados (Portabilidade)</h2>
                  <p className="text-xs text-muted-foreground">
                    Baixa um arquivo JSON com dados cadastrais, clientes, serviços, profissionais, agendamentos, produtos, assinaturas e consentimentos.
                  </p>
                </div>
              </div>
              <Button onClick={handleExport} disabled={exporting} variant="outline">
                <Download className="w-4 h-4 mr-2" />
                {exporting ? "Gerando arquivo..." : "Baixar meus dados (JSON)"}
              </Button>
            </section>

            <section className="p-6 md:p-8 rounded-3xl border border-red-200 bg-red-50/40 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-red-100 text-red-700 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-serif text-xl font-medium text-red-900">Excluir minha conta e dados permanentemente</h2>
                  <p className="text-xs text-red-700">
                    Esta ação remove sua conta, página pública, clientes, profissionais, serviços, agendamentos e produtos de forma irreversível.
                  </p>
                </div>
              </div>

              <form onSubmit={handleDeleteAccount} className="space-y-4 max-w-md">
                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1">Senha atual *</label>
                  <Input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Digite sua senha para confirmar"
                    className="bg-background"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1">
                    Digite <span className="font-mono text-red-700">EXCLUIR</span> para confirmar *
                  </label>
                  <Input
                    required
                    value={confirmText}
                    onChange={(e) => setConfirmText(e.target.value)}
                    placeholder="EXCLUIR"
                    className="bg-background font-mono"
                  />
                </div>
                <Button type="submit" disabled={deleting} className="bg-red-600 hover:bg-red-700 text-white">
                  <Trash2 className="w-4 h-4 mr-2" />
                  {deleting ? "Excluindo conta..." : "Excluir minha conta definitivamente"}
                </Button>
              </form>
            </section>
          </div>
        )}
      </main>

      <ProviderFooter />
    </div>
  );
}
