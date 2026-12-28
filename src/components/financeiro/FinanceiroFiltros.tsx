import { useEffect, useRef, useState, type ReactNode } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

interface FinanceiroFiltrosProps {
  busca: string;
  onBuscaChange: (value: string) => void;
  onLimpar: () => void;
  children: ReactNode;
}

export function FinanceiroFiltros({
  busca,
  onBuscaChange,
  onLimpar,
  children,
}: FinanceiroFiltrosProps) {
  const [open, setOpen] = useState(false);
  const buscaRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const focarBusca = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target?.isContentEditable ||
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT"
      ) {
        return;
      }
      event.preventDefault();
      buscaRef.current?.focus();
    };

    document.addEventListener("keydown", focarBusca);
    return () => document.removeEventListener("keydown", focarBusca);
  }, []);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="relative w-full sm:max-w-[360px]">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={buscaRef}
          value={busca}
          onChange={(event) => onBuscaChange(event.target.value)}
          placeholder="Buscar empresa, CNPJ ou contrato"
          aria-label="Buscar empresa, CNPJ ou contrato"
          aria-keyshortcuts="/"
          className="h-11 rounded-lg pl-10 pr-10"
        />
        <kbd className="pointer-events-none absolute right-3 top-1/2 hidden h-5 w-5 -translate-y-1/2 items-center justify-center rounded border border-border bg-muted/50 text-xs text-muted-foreground sm:inline-flex">
          /
        </kbd>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="outline" className="h-11 gap-2 rounded-lg px-4 sm:w-auto">
            <SlidersHorizontal className="h-4 w-4" />
            Filtros
          </Button>
        </SheetTrigger>
        <SheetContent side="right" className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-[430px]">
          <SheetHeader className="shrink-0 border-b border-border px-6 py-5 pr-12 text-left">
            <SheetTitle className="text-xl">Filtrar faturamento</SheetTitle>
            <SheetDescription className="sr-only">
              Selecione os filtros desejados para a tabela de faturamento.
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto">
            <div className="space-y-5 px-6 py-5">{children}</div>

            <SheetFooter className="flex-col gap-3 bg-background px-6 pb-6 pt-1 sm:flex-col sm:space-x-0">
              <Button type="button" className="h-11 w-full rounded-lg" onClick={() => setOpen(false)}>
                Aplicar filtros
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-11 w-full rounded-lg"
                onClick={onLimpar}
              >
                Limpar tudo
              </Button>
            </SheetFooter>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
