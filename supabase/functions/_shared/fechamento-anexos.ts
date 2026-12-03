import type { AnexoEnviado, DestinoEnvio } from "./envios-empresa.ts";

/** Os mesmos bytes enviados ao Financeiro ficam no contrato de origem antes do SMTP. */
export async function anexarRelatoriosFechamento(
  arquivos: AnexoEnviado[], destinos: Map<string, DestinoEnvio>,
  salvar: (arquivo: AnexoEnviado, destino: DestinoEnvio) => Promise<void>,
) {
  for (const [contrato, destino] of destinos) {
    const propios = arquivos.filter(a => a.contrato === contrato);
    if (propios.filter(a => a.tipo === "pdf").length !== 1 || propios.filter(a => a.tipo === "xlsx").length !== 1) {
      throw new Error(`Contrato ${contrato}: o fechamento exige PDF e Excel atualizados.`);
    }
    if (destino.contrato !== contrato) throw new Error("Contrato do destino divergente.");
    for (const arquivo of propios) {
      if (!arquivo.conteudo.length || !arquivo.nome.includes(`_Contrato_${contrato}_`)) throw new Error("Relatório vazio ou de outro contrato.");
    }
  }
  // Valida todos antes de gravar o primeiro; falha de anexação impede o envio/fechamento.
  for (const arquivo of arquivos) {
    const destino = destinos.get(arquivo.contrato);
    if (!destino) throw new Error("Movimentação de destino não encontrada.");
    await salvar(arquivo, destino);
  }
}

export async function salvarAnexoFechamento(admin: any, client: any, usuario: string, arquivo: AnexoEnviado, destino: DestinoEnvio) {
  const categoria = arquivo.tipo === "pdf" ? "Relatório de Vidas" : "OPS Mensalidades";
  let q = client.from("envios_empresa_arquivos").select("id, bucket, storage_path, nome_arquivo")
    .eq("empresa_id", destino.empresaId).eq("contrato", destino.contrato).eq("competencia", destino.competencia)
    .eq("tipo_relatorio", categoria).ilike("status", "atual");
  q = destino.periodo === null ? q.is("periodo", null) : q.eq("periodo", destino.periodo);
  const { data: atual, error: erroRepo } = await q.order("versao", { ascending: false }).limit(1).maybeSingle();
  if (erroRepo) throw erroRepo;
  let repoId: string | null = null;
  if (atual?.nome_arquivo === arquivo.nome) {
    const { data: copia, error } = await admin.storage.from(atual.bucket).download(atual.storage_path);
    if (error) throw error;
    const bytes = new Uint8Array(await copia.arrayBuffer());
    if (bytes.length === arquivo.conteudo.length && bytes.every((v, i) => v === arquivo.conteudo[i])) repoId = atual.id;
  }
  if (!repoId) {
    const path = `envios/${destino.movimentacaoId}/${crypto.randomUUID()}/${arquivo.nome}`;
    const { error } = await admin.storage.from("arquivos-envios").upload(path, arquivo.conteudo, { contentType: arquivo.mime, upsert: false });
    if (error) throw error;
    const { data: id, error: registroError } = await admin.rpc("registrar_documento_fechamento", {
      p_movimentacao: destino.movimentacaoId, p_usuario: usuario, p_empresa: destino.empresaId,
      p_contrato: destino.contrato, p_competencia: destino.competencia, p_periodo: destino.periodo,
      p_tipo: categoria, p_nome: arquivo.nome, p_path: path, p_mime: arquivo.mime,
      p_tamanho: arquivo.conteudo.length, p_substituir: true,
    });
    if (registroError) {
      await admin.storage.from("arquivos-envios").remove([path]);
      throw registroError;
    }
    repoId = id;
  }
  const { data: existentes, error: erroAnexos } = await client.from("anexos_movimentacao")
    .select("repositorio_envio_id, nome_arquivo, storage_path").eq("movimentacao_id", destino.movimentacaoId);
  if (erroAnexos) throw erroAnexos;
  if (existentes?.some((a: any) => a.repositorio_envio_id === repoId)) return;
  for (const anexo of existentes ?? []) {
    if (anexo.nome_arquivo !== arquivo.nome) continue;
    const { data: copia, error } = await client.storage.from("anexos-movimentacoes").download(anexo.storage_path);
    if (error) throw error;
    const bytes = new Uint8Array(await copia.arrayBuffer());
    if (bytes.length === arquivo.conteudo.length && bytes.every((v, i) => v === arquivo.conteudo[i])) return;
  }
  const path = `${destino.empresaId}/${destino.movimentacaoId}/${crypto.randomUUID()}/${arquivo.nome}`;
  const { error: uploadError } = await client.storage.from("anexos-movimentacoes").upload(path, arquivo.conteudo, { contentType: arquivo.mime, upsert: false });
  if (uploadError) throw uploadError;
  const { error: insertError } = await client.from("anexos_movimentacao").insert({
    movimentacao_id: destino.movimentacaoId, empresa_id: destino.empresaId, nome_arquivo: arquivo.nome,
    storage_path: path, mime_type: arquivo.mime, tamanho_bytes: arquivo.conteudo.length,
    uploaded_by: usuario, origem_importacao: "API", repositorio_envio_id: repoId,
  });
  if (insertError) {
    await client.storage.from("anexos-movimentacoes").remove([path]);
    throw insertError;
  }
}