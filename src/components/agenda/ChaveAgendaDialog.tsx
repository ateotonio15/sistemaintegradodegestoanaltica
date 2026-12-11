import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { KeyRound, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { lerChaveDireta, salvarChaveDireta, salvarModoAgenda, testarConexaoAgenda } from "@/lib/agendaCirurgicaApi";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  /** Avisado quando a chave é informada ou removida, para a tela refazer a consulta. */
  onAlterar?: () => void;
}

/**
 * A API da agenda cirúrgica só responde dentro da rede interna da Samel, então a
 * consulta é feita pelo próprio navegador. Para isso a chave precisa estar no
 * navegador: ela é digitada aqui e guardada apenas na sessão desta aba
 * (sessionStorage) — nunca no código, no banco nem no armazenamento permanente.
 */
export function ChaveAgendaDialog({ open, onOpenChange, onAlterar }: Props) {
  const qc = useQueryClient();
  const [chave, setChave] = useState("");
  const [temChave, setTemChave] = useState(false);
  const [testando, setTestando] = useState(false);
  const [resultado, setResultado] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setChave("");
    setTemChave(!!lerChaveDireta().trim());
    setResultado(null);
  }, [open]);

  const aplicar = (nova: string) => {
    salvarChaveDireta(nova);
    salvarModoAgenda(nova ? "direto" : "servidor");
    setTemChave(!!nova);
    // As consultas em andamento precisam ser refeitas com o novo acesso.
    qc.invalidateQueries({ queryKey: ["agenda-paciente"] });
    qc.invalidateQueries({ queryKey: ["agenda-cirurgica"] });
    onAlterar?.();
  };

  const testar = async () => {
    const usar = chave.trim() || lerChaveDireta().trim();
    if (!usar) {
      setResultado("Informe a chave para testar.");
      return;
    }
    setTestando(true);
    setResultado(null);
    try {
      await testarConexaoAgenda(usar);
      setResultado("Conexão OK: a agenda respondeu.");
    } catch (e) {
      setResultado((e as Error).message);
    } finally {
      setTestando(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-primary" /> Chave de acesso da Agenda Cirúrgica
          </DialogTitle>
          <DialogDescription>
            A agenda cirúrgica fica na rede interna da Samel e é consultada direto do seu navegador.
            Informe a chave usada pela API (x-api-key). Ela fica guardada apenas nesta aba do navegador
            e é apagada ao fechar o navegador — não é salva no sistema nem no banco de dados.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Input
            type="password"
            autoComplete="off"
            spellCheck={false}
            value={chave}
            onChange={(e) => setChave(e.target.value)}
            placeholder={temChave ? "Nova chave (deixe vazio para manter a atual)" : "Chave de acesso"}
            aria-label="Chave de acesso da agenda cirúrgica"
          />
          <p className="text-xs text-muted-foreground">
            {temChave
              ? "Chave informada nesta sessão. Ela vale até você fechar o navegador."
              : "Nenhuma chave informada nesta sessão."}
          </p>
          {resultado && (
            <p className="text-xs text-muted-foreground whitespace-pre-line" role="status">
              {resultado}
            </p>
          )}
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={testar} disabled={testando}>
              {testando ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : null}
              Testar conexão
            </Button>
            {temChave && (
              <Button variant="ghost" size="sm" onClick={() => { aplicar(""); setResultado(null); }}>
                Remover chave
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Fechar
            </Button>
            <Button size="sm" disabled={!chave.trim()} onClick={() => { aplicar(chave.trim()); onOpenChange(false); }}>
              Usar nesta sessão
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
