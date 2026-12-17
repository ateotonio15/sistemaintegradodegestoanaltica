import { useMemo, useState } from "react";
import { Users, Eye, AlertTriangle, XCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import type { ValidacaoResultado, BeneficiarioLido, PendenciaLinha } from "@/lib/relatorio-vidas-validator";
import { cn } from "@/lib/utils";
import { mascararCpf, statusCpfLocal, STATUS_CPF_LABEL } from "@/lib/cpf-status";
import { ORIGEM_CADSUS, STATUS_CADSUS_LABEL, divergenciaAberta, filtrarCadsus, localizadoCadsus, mascararCns, pendenciasCadsus, type FiltroCadsus } from "@/lib/cadsus-conferencia";
import { filtrarParticipante, type FiltroParticipantes } from "./vidas-apresentacao";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

/** Tudo certo: só "✓ CADSUS". Destaque individual apenas para as exceções. */
function SeloCadsus({ b }: { b: BeneficiarioLido }) {
  const c = b.cadsus;
  if (!c) return statusCpfLocal(b.cpf) === "invalido" ? <Badge variant="outline" className="text-[10px] font-normal border-destructive/50 text-destructive">✕ CPF inválido</Badge> : null;
  if (localizadoCadsus(c) && !divergenciaAberta(c)) return <span className="text-primary">✓ CADSUS</span>;
  const erro = c.status === "cpf_invalido" || c.status === "data_invalida";
  const txt = c.status === "nao_localizado" ? "⚠ Não localizado" : STATUS_CADSUS_LABEL[c.status];
  return <Badge variant="outline" className={cn("text-[10px] font-normal", erro ? "border-destructive/50 text-destructive" : c.status === "indisponivel" ? "text-muted-foreground" : "border-warning/50 text-warning")}>{txt}</Badge>;
}

const PARENTESCO: Record<string, string> = { FILHO: "Filho(a)", CONJUGE: "Cônjuge", DEPENDENTE: "Outro" };

export function ParticipantesVidas({ validacao, onEscolherCns }: { validacao: ValidacaoResultado; onEscolherCns?: (b: BeneficiarioLido, escolha: "layout" | "cadsus") => Promise<void> | void }) {
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<FiltroParticipantes>("todos");
  const [filtroCadsus, setFiltroCadsus] = useState<FiltroCadsus>("todos");
  const [abertoLinha, setAbertoLinha] = useState<number | null>(null);
  const [escolhendo, setEscolhendo] = useState(false);
  const aberto = abertoLinha == null ? null : (validacao.beneficiarios || []).find((b) => b.linha === abertoLinha) ?? null;
  const setAberto = (b: BeneficiarioLido | null) => setAbertoLinha(b?.linha ?? null);
  const temCadsus = (validacao.beneficiarios || []).some((b) => b.cadsus);

  const pendPorLinha = useMemo(() => {
    const m = new Map<number, PendenciaLinha[]>();
    for (const p of [...(validacao.pendencias || []), ...pendenciasCadsus(validacao.beneficiarios || [])]) {
      const arr = m.get(p.linha) || [];
      arr.push(p);
      m.set(p.linha, arr);
    }
    return m;
  }, [validacao.pendencias, validacao.beneficiarios]);

  const grupos = useMemo(() => {
    const lista = validacao.beneficiarios || [];
    const out: { titular: BeneficiarioLido | null; deps: BeneficiarioLido[] }[] = [];
    const idx = new Map<number, number>();
    for (const b of lista) {
      if (b.tipo === "TITULAR") {
        idx.set(b.linha, out.length);
        out.push({ titular: b, deps: [] });
      } else if (b.titular_linha != null && idx.has(b.titular_linha)) {
        const index = idx.get(b.titular_linha);
        if (index !== undefined) out[index].deps.push(b);
      } else {
        out.push({ titular: null, deps: [b] });
      }
    }
    const q = busca.trim().toLowerCase();
    const qd = q.replace(/\D/g, "");
    const match = (b: BeneficiarioLido) =>
      (!q || b.nome.toLowerCase().includes(q) || (qd && b.cpf.replace(/\D/g, "").includes(qd))) &&
      filtrarParticipante(b, filtro, validacao) && filtrarCadsus(b.cadsus, filtroCadsus);
    return out
      .map((g) => {
        const titularOk = g.titular ? match(g.titular) : false;
        const deps = g.deps.filter(match);
        if (titularOk) return { ...g, deps };
        if (deps.length) return { titular: null, deps };
        return null;
      })
      .filter(Boolean) as { titular: BeneficiarioLido | null; deps: BeneficiarioLido[] }[];
  }, [validacao, busca, filtro, filtroCadsus]);

  if (!validacao.beneficiarios) {
    return (
      <div className="rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
        Clique em "Verificar Layout" novamente para ver a lista de participantes.
      </div>
    );
  }

  const Linha = ({ b, dep }: { b: BeneficiarioLido; dep?: boolean }) => {
    const p = pendPorLinha.get(b.linha) || [];
    const erros = p.filter((x) => x.severidade === "erro").length;
    const alertas = p.length - erros;
    return (
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-3 border-b py-3 last:border-0",
          dep && "ml-3 border-l-2 border-l-border pl-3 sm:ml-5",
          erros > 0 && "border-destructive/50",
        )}
      >
        <div className="min-w-0 flex-1 basis-48">
          <div className="flex flex-wrap items-center gap-2">
            <span className="break-words text-sm font-semibold uppercase">{b.nome}</span>
            {dep ? (
              <>
                <Badge variant="secondary" className="text-[10px]">Dependente</Badge>
                <Badge variant="outline" className="text-[10px]">{PARENTESCO[b.tipo]}</Badge>
              </>
            ) : (
              <Badge className="text-[10px]">Titular</Badge>
            )}
            {erros > 0 && <Badge variant="destructive" className="text-[10px] gap-1"><XCircle className="h-3 w-3" />{erros} erro(s)</Badge>}
            {alertas > 0 && <Badge variant="outline" className="text-[10px] gap-1 border-warning/50 text-warning"><AlertTriangle className="h-3 w-3" />{alertas} alerta(s)</Badge>}
          </div>
          <p className="text-xs text-muted-foreground mt-1 flex flex-wrap items-center gap-x-3 gap-y-1"><span>CPF: {mascararCpf(b.cpf)}</span><span>CNS: {mascararCns(b.cadsus?.cns_final || b.cns)}</span><SeloCadsus b={b} /></p>
        </div>
        <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setAberto(b)}>
          <Eye className="h-4 w-4" /> Visualizar Mais
        </Button>
      </div>
    );
  };

  const pendAberto = aberto ? pendPorLinha.get(aberto.linha) || [] : [];

  return (
    <section className="space-y-3" aria-label="Participantes">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-primary/10 p-2"><Users className="h-5 w-5 text-primary" /></div>
          <div>
            <h4 className="font-semibold text-lg leading-tight">Participantes</h4>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input aria-label="Buscar nome ou CPF" placeholder="Buscar nome ou CPF" value={busca} onChange={(e) => setBusca(e.target.value)} className="h-8 w-full sm:w-52" />
          <Select value={filtro} onValueChange={(v) => setFiltro(v as FiltroParticipantes)}>
            <SelectTrigger aria-label="Filtrar participantes" className="h-8 w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos</SelectItem>
              <SelectItem value="titulares">Titulares</SelectItem>
              <SelectItem value="dependentes">Dependentes</SelectItem>
              <SelectItem value="pendencias">Com pendência</SelectItem>
            </SelectContent>
          </Select>
          {temCadsus && <Select value={filtroCadsus} onValueChange={(v) => setFiltroCadsus(v as FiltroCadsus)}>
            <SelectTrigger aria-label="Filtrar pela Conferência CADSUS" className="h-8 w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">CADSUS: todos</SelectItem>
              <SelectItem value="localizados">Localizados</SelectItem>
              <SelectItem value="preenchidos">CNS preenchidos</SelectItem>
              <SelectItem value="divergentes">CNS divergente</SelectItem>
              <SelectItem value="nao_localizados">Não localizados</SelectItem>
              <SelectItem value="invalidos">CPF ou data inválidos</SelectItem>
              <SelectItem value="indisponiveis">Consulta indisponível</SelectItem>
            </SelectContent>
          </Select>}
        </div>
      </div>
      <ScrollArea className="h-[420px] pr-3">
        <div className="space-y-2">
          {grupos.length === 0 && <p className="text-sm text-muted-foreground py-6 text-center">Nenhum participante encontrado.</p>}
          {grupos.map((g, i) => (
            <div key={g.titular?.linha ?? `s${i}`} className="space-y-2">
              {g.titular && <Linha b={g.titular} />}
              {g.deps.map((d) => <Linha key={d.linha} b={d} dep />)}
            </div>
          ))}
        </div>
      </ScrollArea>

      <Dialog open={!!aberto} onOpenChange={(o) => !o && setAberto(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="uppercase">{aberto?.nome}</DialogTitle>
            <DialogDescription>Linha {aberto?.linha} do Relatório de Vidas</DialogDescription>
          </DialogHeader>
          {aberto && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <div><p className="text-xs text-muted-foreground">CPF</p><p>{mascararCpf(aberto.cpf)}</p><p className="text-xs text-muted-foreground">{STATUS_CPF_LABEL[statusCpfLocal(aberto.cpf)]}</p></div>
                <div><p className="text-xs text-muted-foreground">Data de nascimento</p><p>{aberto.data_nasc || "—"}</p></div>
                <div><p className="text-xs text-muted-foreground">Sexo</p><p>{aberto.sexo || "—"}</p></div>
                <div><p className="text-xs text-muted-foreground">Tipo</p><p>{aberto.tipo === "TITULAR" ? "Titular" : `Dependente · ${PARENTESCO[aberto.tipo]}`}</p></div>
              </div>
              {aberto.cadsus && <div className="space-y-1.5 border-t pt-3 text-xs" aria-label="Conferência CADSUS">
                <p className="text-sm font-semibold">Conferência CADSUS</p>
                <p>{STATUS_CADSUS_LABEL[aberto.cadsus.status]}{localizadoCadsus(aberto.cadsus) && aberto.cadsus.status !== "cns_divergente" ? " · ✓ Localizado no CADSUS" : ""}</p>
                {aberto.cadsus.status === "indisponivel" && <p className="text-muted-foreground">Falha do serviço — não significa que o CPF ou a data de nascimento estejam errados.</p>}
                <p><span className="text-muted-foreground">CNS do layout:</span> {aberto.cadsus.cns_layout || "—"}</p>
                {aberto.cadsus.cns_cadsus && <p><span className="text-muted-foreground">CNS localizado no CADSUS:</span> {aberto.cadsus.cns_cadsus}</p>}
                {aberto.cadsus.cns_final && <p><span className="text-muted-foreground">CNS considerado:</span> {aberto.cadsus.cns_final}{aberto.cadsus.origem_cns === "cadsus" ? ` · origem: ${ORIGEM_CADSUS}` : " · origem: layout"}</p>}
                {aberto.cadsus.status === "cns_divergente" && (aberto.cadsus.escolha
                  ? <p className="text-primary">Divergência resolvida: {aberto.cadsus.escolha === "cadsus" ? "adotado o CNS do CADSUS" : "mantido o CNS do layout"}.</p>
                  : <p className="text-warning">Os dois cartões são diferentes. Nada foi substituído.</p>)}
                {aberto.cadsus.status === "cns_divergente" && onEscolherCns && <div className="flex flex-wrap gap-2 pt-1">
                  {(["layout", "cadsus"] as const).map((e) => <Button key={e} type="button" size="sm" variant={aberto.cadsus?.escolha === e ? "default" : "outline"} disabled={escolhendo}
                    onClick={async () => { setEscolhendo(true); try { await onEscolherCns(aberto, e); } finally { setEscolhendo(false); } }}>
                    {e === "layout" ? "Manter CNS do layout" : "Usar CNS do CADSUS"}</Button>)}
                </div>}
                <p className="text-muted-foreground">Data/hora: {new Date(aberto.cadsus.consultado_em).toLocaleString("pt-BR")} · Origem: {aberto.cadsus.origem === "erro_tecnico" ? "falha técnica" : aberto.cadsus.origem}</p>
              </div>}
              <div>
                <p className="font-semibold mb-2">Erros e alertas</p>
                {pendAberto.length === 0 ? (
                  <p className="flex items-center gap-2 text-primary"><CheckCircle2 className="h-4 w-4" /> Nenhum problema encontrado.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {pendAberto.map((p, i) => (
                      <li key={i} className="flex items-center gap-2 rounded-md border p-2">
                        {p.severidade === "erro"
                          ? <XCircle className="h-4 w-4 text-destructive shrink-0" />
                          : <AlertTriangle className="h-4 w-4 text-warning shrink-0" />}
                        <span><strong>{p.coluna}</strong>: {p.motivo}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
