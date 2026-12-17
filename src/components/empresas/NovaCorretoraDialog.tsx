import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus } from "lucide-react";
import { prepararNovaCorretora } from "@/lib/corretora-cadastro";
import { rotuloCorretora, type CorretoraCatalogo } from "@/lib/corretoras-catalogo";
import { useToast } from "@/hooks/use-toast";

export function NovaCorretoraDialog({ catalogo, onSalva }: { catalogo: CorretoraCatalogo[]; onSalva: (rotulo: string) => void }) {
  const [open, setOpen] = useState(false);
  const [codigo, setCodigo] = useState("");
  const [nome, setNome] = useState("");
  const [erro, setErro] = useState("");
  const qc = useQueryClient();
  const { toast } = useToast();
  const salvar = useMutation({
    mutationFn: async () => {
      const nova = prepararNovaCorretora(codigo, nome, catalogo);
      const { data, error } = await supabase.from("catalogo_corretoras").insert(nova).select("codigo,nome").single();
      if (error) {
        if (error.code === "23505") throw new Error("Esse código já está cadastrado. Consulte a lista de corretoras.");
        throw new Error("Não foi possível salvar a corretora. Verifique sua permissão e tente novamente.");
      }
      return data;
    },
    onSuccess: (nova) => {
      qc.setQueryData<CorretoraCatalogo[]>(["catalogo-corretoras"], (anterior = []) => [...anterior, nova]);
      qc.invalidateQueries({ queryKey: ["catalogo-corretoras"] });
      onSalva(rotuloCorretora(nova));
      setOpen(false);
      toast({ title: "Corretora cadastrada", description: rotuloCorretora(nova) });
    },
    onError: (e: Error) => setErro(e.message),
  });
  return (
    <Dialog open={open} onOpenChange={(value) => {
      if (salvar.isPending) return;
      setOpen(value);
      if (value) { setCodigo(""); setNome(""); setErro(""); }
    }}>
      <DialogTrigger asChild>
        <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs text-primary"><Plus className="h-3.5 w-3.5" />Nova corretora</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md" onOpenAutoFocus={(event) => { event.preventDefault(); document.getElementById("nova-corretora-codigo")?.focus(); }}>
        <DialogHeader>
          <DialogTitle>Nova corretora</DialogTitle>
          <DialogDescription>Informe o código e o nome. A corretora ficará disponível na lista para os próximos cadastros.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2"><Label htmlFor="nova-corretora-codigo">Código da corretora</Label><Input id="nova-corretora-codigo" inputMode="numeric" value={codigo} onChange={(e) => { setCodigo(e.target.value); setErro(""); }} disabled={salvar.isPending} placeholder="Ex.: 500" /></div>
          <div className="space-y-2"><Label htmlFor="nova-corretora-nome">Nome da corretora</Label><Input id="nova-corretora-nome" maxLength={200} value={nome} onChange={(e) => { setNome(e.target.value); setErro(""); }} disabled={salvar.isPending} placeholder="Digite o nome da corretora" /></div>
          <p className="text-xs text-muted-foreground">Será exibida como: {codigo.trim() || "Código"} - {nome.trim() || "Nome"}</p>
          {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" disabled={salvar.isPending} onClick={() => setOpen(false)}>Cancelar</Button>
          <Button type="button" disabled={salvar.isPending} onClick={() => { setErro(""); salvar.mutate(); }}>{salvar.isPending ? "Salvando..." : "Salvar corretora"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}