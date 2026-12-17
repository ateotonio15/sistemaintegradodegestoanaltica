import { ShieldAlert } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import type { OpcoesRelacao } from "../../lib/relacao-nominal";

interface Props {
  open: boolean; onOpenChange: (o: boolean) => void;
  opcoes: OpcoesRelacao; onChange: (o: OpcoesRelacao) => void; onGerar: () => void;
}

export function OpcoesApresentacaoDialog({ open, onOpenChange, opcoes, onChange, onGerar }: Props) {
  const item = (id: keyof OpcoesRelacao, texto: string, desabilitado = false) => (
    <div className="flex items-start gap-3">
      <Checkbox id={`ap-${id}`} checked={opcoes[id]} disabled={desabilitado} onCheckedChange={(v) => onChange({ ...opcoes, [id]: v === true })} />
      <Label htmlFor={`ap-${id}`} className={`leading-snug ${desabilitado ? "text-muted-foreground" : ""}`}>{texto}</Label>
    </div>
  );
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Gerar apresentação</DialogTitle>
          <DialogDescription>Escolha o que entra no arquivo.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          {item("incluirRelacao", "Incluir relação nominal dos colaboradores")}
          {item("somenteEncaminhados", "Incluir somente colaboradores com necessidade de acompanhamento", !opcoes.incluirRelacao)}
          {item("cpfMascarado", "Mostrar CPF mascarado", !opcoes.incluirRelacao)}
        </div>
        {opcoes.incluirRelacao && (
          <div className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm">
            <ShieldAlert className="h-4 w-4 shrink-0 text-destructive mt-0.5" />
            <p>Este arquivo conterá dados de saúde identificados. Compartilhe apenas com a Medicina do Trabalho / responsáveis autorizados (LGPD).</p>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={onGerar}>Gerar apresentação</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
