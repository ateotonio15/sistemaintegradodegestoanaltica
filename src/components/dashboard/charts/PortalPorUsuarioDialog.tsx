import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchVidasOperadoraAgrupado, normalizeNomeStrict } from "@/lib/vidasOperadoraApi";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { baixarExcelPortal, criarExcelPortal } from "@/lib/portal-relatorio-excel";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  empresas: any[];
  profilesMap: Map<string, string>;
}

export function PortalPorUsuarioDialog({ open, onOpenChange, empresas, profilesMap }: Props) {
  const linhas = useMemo(() => {
    const map = new Map<string, { id: string; nome: string; portal: number; sem: number; listaPortal: string[]; listaSem: string[] }>();
    empresas
      .filter((e) => e.status_empresa === "Ativa")
      .forEach((e) => {
        const id = e.responsavel_user_id ?? "__sem__";
        const nome = e.responsavel_user_id ? profilesMap.get(e.responsavel_user_id) ?? "Usuário" : "Sem responsável";
        const l = map.get(id) ?? { id, nome, portal: 0, sem: 0, listaPortal: [] as string[], listaSem: [] as string[] };
        if (e.contrato_via_portal === true) { l.portal++; l.listaPortal.push(e.nome); }
        else { l.sem++; l.listaSem.push(e.nome); }
        map.set(id, l);
      });
    return Array.from(map.values()).sort((a, b) => b.portal + b.sem - (a.portal + a.sem));
  }, [empresas, profilesMap]);

  const { data: oper, isLoading: carregandoVidas, isError: erroVidas } = useQuery({
    queryKey: ["vidas-operadora-agrupado", "TODOS"],
    queryFn: () => fetchVidasOperadoraAgrupado(),
    staleTime: 5 * 60_000,
    enabled: open,
  });
  const vidasPorNome = useMemo(() => {
    const m = new Map<string, number>();
    (oper?.porEmpresa ?? []).forEach((e) => {
      const k = normalizeNomeStrict(e.NM_ESTIPULANTE);
      if (k) m.set(k, (m.get(k) ?? 0) + (e.QT_VIDAS ?? 0));
    });
    // Nomes com sigla entre parênteses, ex.: "UNIVERSIDADE ... (UEA)" — também casam sem a sigla.
    (oper?.porEmpresa ?? []).forEach((e) => {
      const nome = e.NM_ESTIPULANTE ?? "";
      if (!/\(.*\)/.test(nome)) return;
      const k = normalizeNomeStrict(nome.replace(/\s*\([^)]*\)\s*/g, " "));
      if (k && !m.has(k)) m.set(k, e.QT_VIDAS ?? 0);
    });
    return m;
  }, [oper]);
  const vidasDe = (nome: string) => vidasPorNome.get(normalizeNomeStrict(nome));
  const [sel, setSel] = useState<{ titulo: string; nomes: string[] } | null>(null);
  const [abaUsuario, setAbaUsuario] = useState("");
  const abrir = (titulo: string, nomes: string[]) =>
    setSel({ titulo, nomes: [...nomes].sort((a, b) => (a ?? "").localeCompare(b ?? "", "pt-BR")) });
  const Num = ({ v, titulo, nomes, cls = "" }: { v: number; titulo: string; nomes: string[]; cls?: string }) => (
    <button type="button" disabled={!v} onClick={() => abrir(titulo, nomes)}
      className={`tabular-nums underline-offset-4 hover:underline disabled:no-underline disabled:cursor-default ${cls}`}>{v}</button>
  );
  const todosPortal = linhas.flatMap((l) => l.listaPortal);
  const todosSem = linhas.flatMap((l) => l.listaSem);
  const tot = linhas.reduce((s, l) => ({ portal: s.portal + l.portal, sem: s.sem + l.sem }), { portal: 0, sem: 0 });
  const usuariosPortal = linhas.filter((l) => l.portal > 0);
  const abaAtiva = usuariosPortal.some((l) => l.id === abaUsuario) ? abaUsuario : usuariosPortal[0]?.id;
  const totalVidas = (nomes: string[]) => nomes.reduce((s, n) => s + (vidasDe(n) ?? 0), 0);
  const baixar = () => {
    try {
      baixarExcelPortal(criarExcelPortal(linhas, vidasDe));
    } catch {
      toast.error("Não foi possível gerar o Excel. Tente novamente.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) setSel(null); onOpenChange(v); }}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="pr-6 text-left">Contratos por portal — por usuário</DialogTitle>
        </DialogHeader>
        <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Usuário</TableHead>
              <TableHead className="text-right">Via portal</TableHead>
              <TableHead className="text-right">Sem portal</TableHead>
              <TableHead className="text-right">Total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {linhas.map((l) => (
              <TableRow key={l.id}>
                <TableCell className="font-medium">{l.nome}</TableCell>
                <TableCell className="text-right"><Num v={l.portal} titulo={`${l.nome} — Via portal`} nomes={l.listaPortal} cls="text-primary font-semibold" /></TableCell>
                <TableCell className="text-right"><Num v={l.sem} titulo={`${l.nome} — Sem portal`} nomes={l.listaSem} /></TableCell>
                <TableCell className="text-right"><Num v={l.portal + l.sem} titulo={`${l.nome} — Todos`} nomes={[...l.listaPortal, ...l.listaSem]} cls="font-semibold" /></TableCell>
              </TableRow>
            ))}
            <TableRow className="bg-muted/40">
              <TableCell className="font-bold">Total</TableCell>
              <TableCell className="text-right"><Num v={tot.portal} titulo="Todos — Via portal" nomes={todosPortal} cls="font-bold" /></TableCell>
              <TableCell className="text-right"><Num v={tot.sem} titulo="Todos — Sem portal" nomes={todosSem} cls="font-bold" /></TableCell>
              <TableCell className="text-right"><Num v={tot.portal + tot.sem} titulo="Todos os contratos" nomes={[...todosPortal, ...todosSem]} cls="font-bold" /></TableCell>
            </TableRow>
          </TableBody>
        </Table>
        </div>
        <p className="text-xs text-muted-foreground">Clique em um número para ver as empresas.</p>
        {sel && (
          <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-semibold">{sel.titulo} ({sel.nomes.length})</span>
              <button type="button" className="text-xs text-muted-foreground hover:underline" onClick={() => setSel(null)}>Fechar lista</button>
            </div>
            <ol className="max-h-64 list-decimal space-y-1 overflow-y-auto pl-6 pr-2 text-sm">
              {sel.nomes.map((n, i) => {
                const v = vidasDe(n);
                return (
                  <li key={i}>
                    <div className="flex items-center justify-between gap-3">
                      <span>{n}</span>
                      <span className="shrink-0 tabular-nums text-xs font-semibold text-primary">
                        {carregandoVidas ? "…" : v != null ? `${v.toLocaleString("pt-BR")} vidas` : <span className="font-normal text-muted-foreground">sem vidas na operadora</span>}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ol>
            {!carregandoVidas && (
              <p className="mt-2 text-right text-xs font-semibold">
                Total: {totalVidas(sel.nomes).toLocaleString("pt-BR")} vidas (Vidas na Operadora)
              </p>
            )}
          </div>
        )}

        <section className="space-y-3 border-t border-border/60 pt-4" aria-label="Relatório de empresas via portal">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
            <h3 className="text-sm font-semibold">Empresas via portal</h3>
            <p className="text-xs text-muted-foreground">Relatório completo dividido por responsável.</p>
            </div>
            <Button variant="outline" size="sm" onClick={baixar} disabled={carregandoVidas || erroVidas || !usuariosPortal.length}>
              <Download className="mr-2 h-4 w-4" />Baixar Excel
            </Button>
          </div>
          {erroVidas && <p role="alert" className="text-xs text-destructive">Não foi possível consultar as vidas. Reabra esta janela para tentar novamente antes de baixar o Excel.</p>}
          {usuariosPortal.length > 0 ? (
            <Tabs value={abaAtiva} onValueChange={setAbaUsuario} className="space-y-3">
              <div className="overflow-x-auto pb-1">
                <TabsList className="h-auto w-max min-w-full justify-start">
                  {usuariosPortal.map((l) => (
                    <TabsTrigger key={l.id} value={l.id} className="shrink-0 gap-1.5 whitespace-nowrap">
                      {l.nome}
                      <span className="text-xs text-muted-foreground">({l.portal})</span>
                    </TabsTrigger>
                  ))}
                </TabsList>
              </div>
              {usuariosPortal.map((l) => {
                const nomes = [...l.listaPortal].sort((a, b) => a.localeCompare(b, "pt-BR"));
                return (
                  <TabsContent key={l.id} value={l.id} className="mt-0 overflow-hidden rounded-xl border border-border/60">
                    <div className="flex items-center justify-between gap-3 border-b border-border/60 bg-muted/20 px-4 py-3">
                      <span className="text-sm font-semibold">{l.nome}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {l.portal} {l.portal === 1 ? "empresa" : "empresas"}
                      </span>
                    </div>
                    <div className="max-h-80 overflow-y-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Empresa</TableHead>
                            <TableHead className="text-right">Vidas na operadora</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {nomes.map((nome, i) => {
                            const vidas = vidasDe(nome);
                            return (
                              <TableRow key={`${nome}-${i}`}>
                                <TableCell className="py-2.5">{nome}</TableCell>
                                <TableCell className="whitespace-nowrap py-2.5 text-right tabular-nums">
                                  {carregandoVidas ? "…" : vidas != null ? vidas.toLocaleString("pt-BR") : <span className="text-xs text-muted-foreground">Não identificado</span>}
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                    {!carregandoVidas && (
                      <div className="border-t border-border/60 bg-muted/20 px-4 py-2.5 text-right text-xs font-semibold">
                        Total: {totalVidas(nomes).toLocaleString("pt-BR")} vidas
                      </div>
                    )}
                  </TabsContent>
                );
              })}
            </Tabs>
          ) : (
            <p className="rounded-xl border border-border/60 bg-muted/20 p-4 text-sm text-muted-foreground">Nenhuma empresa via portal.</p>
          )}
        </section>
      </DialogContent>
    </Dialog>
  );
}
