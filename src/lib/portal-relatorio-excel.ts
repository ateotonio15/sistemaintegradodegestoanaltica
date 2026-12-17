import * as XLSX from "xlsx";

export interface LinhaPortalExcel {
  nome: string;
  portal: number;
  sem: number;
  listaPortal: string[];
}

export function criarExcelPortal(linhas: LinhaPortalExcel[], vidasDe: (nome: string) => number | undefined) {
  const wb = XLSX.utils.book_new();
  const resumo = XLSX.utils.aoa_to_sheet([
    ["Usuário", "Via portal", "Sem portal", "Total"],
    ...linhas.map((l) => [l.nome, l.portal, l.sem, l.portal + l.sem]),
    ["Total", ...["portal", "sem"].map((campo) => linhas.reduce((s, l) => s + l[campo as "portal" | "sem"], 0)), linhas.reduce((s, l) => s + l.portal + l.sem, 0)],
  ]);
  resumo["!cols"] = [{ wch: 35 }, { wch: 16 }, { wch: 16 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(wb, resumo, "Resumo");
  const usados = new Set(["resumo"]);
  for (const l of linhas.filter((l) => l.portal > 0)) {
    const nomes = [...l.listaPortal].sort((a, b) => a.localeCompare(b, "pt-BR"));
    const total = nomes.reduce((s, n) => s + (vidasDe(n) ?? 0), 0);
    const ws = XLSX.utils.aoa_to_sheet([
      ["Empresas via portal", l.nome],
      ["Quantidade de empresas", nomes.length],
      ["Fonte", "SIGA — Vidas na Operadora"],
      ["Empresa", "Vidas na operadora"],
      ...nomes.map((n) => [n, vidasDe(n) ?? "Não identificado"]),
      ["Total de vidas identificadas", total],
    ]);
    ws[`B${nomes.length + 5}`] = { t: "n", f: `SUM(B5:B${nomes.length + 4})`, v: total };
    ws["!cols"] = [{ wch: 65 }, { wch: 35 }];
    ws["!autofilter"] = { ref: `A4:B${nomes.length + 4}` };
    const base = l.nome.replace(/[\\/?*\[\]:]/g, " ").replace(/^'+|'+$/g, "").trim() || "Responsável";
    let nome = base.slice(0, 31);
    let numero = 2;
    while (usados.has(nome.toLocaleLowerCase("pt-BR"))) {
      const sufixo = ` (${numero++})`;
      nome = base.slice(0, 31 - sufixo.length) + sufixo;
    }
    usados.add(nome.toLocaleLowerCase("pt-BR"));
    XLSX.utils.book_append_sheet(wb, ws, nome);
  }
  return wb;
}

export function baixarExcelPortal(wb: XLSX.WorkBook) {
  const bytes = XLSX.write(wb, { type: "array", bookType: "xlsx" });
  const blob = new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const hoje = new Date();
  const data = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(hoje.getDate()).padStart(2, "0")}`;
  a.href = url;
  a.download = `empresas-via-portal-${data}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}