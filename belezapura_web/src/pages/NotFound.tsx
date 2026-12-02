import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-zinc-950 text-white p-6 text-center">
      <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mb-4">
        <AlertCircle className="w-7 h-7 text-rose-500" />
      </div>
      <span className="text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-2">Erro 404</span>
      <h1 className="text-2xl font-bold tracking-tight">Página não encontrada</h1>
      <p className="text-sm text-zinc-400 mt-2 max-w-md leading-relaxed">
        O endereço que você tentou acessar não existe ou foi digitado incorretamente. Verifique o link enviado pelo estabelecimento e tente novamente.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
        <Button onClick={() => window.history.back()}>Voltar</Button>
        <Button variant="outline" className="border-zinc-700 text-zinc-200 hover:bg-zinc-900" onClick={() => window.location.reload()}>
          Tentar novamente
        </Button>
      </div>
    </div>
  );
}
