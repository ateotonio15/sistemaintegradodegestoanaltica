import type { CorretoraCatalogo } from "./corretoras-catalogo";

export function prepararNovaCorretora(codigo: string, nome: string, catalogo: CorretoraCatalogo[]): CorretoraCatalogo {
  const textoCodigo = codigo.trim();
  if (!/^\d+$/.test(textoCodigo) || Number(textoCodigo) < 1 || Number(textoCodigo) > 2147483647) {
    throw new Error("Informe um código inteiro maior que zero.");
  }
  const nomeLimpo = nome.trim();
  if (!nomeLimpo || nomeLimpo.length > 200) throw new Error("Informe o nome da corretora, com até 200 caracteres.");
  const numero = Number(textoCodigo);
  const existente = catalogo.find((c) => c.codigo === numero);
  if (existente) throw new Error(`O código ${numero} já pertence a ${existente.nome}.`);
  return { codigo: numero, nome: nomeLimpo };
}