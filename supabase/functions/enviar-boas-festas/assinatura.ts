import asset from "./assinatura-email.png.asset.json" with { type: "json" };

// Embed the original image in the message instead of requiring remote images.
export async function carregarAssinaturaBoasFestas() {
  const url = new URL(asset.url, "https://sistemaintegradodegestoanaltica.lovable.app");
  const resposta = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!resposta.ok) throw new Error("Não foi possível carregar a assinatura de Boas Festas");
  const conteudo = new Uint8Array(await resposta.arrayBuffer());
  if (conteudo.length !== asset.size || conteudo[0] !== 137 || conteudo[1] !== 80) {
    throw new Error("Imagem da assinatura de Boas Festas inválida");
  }
  return { cid: "assinatura-boas-festas", nome: "assinatura-samel.png", mime: "image/png", conteudo };
}