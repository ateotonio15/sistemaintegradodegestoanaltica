# Relatório do cliente — faturamento

## Elegibilidade e autorização
- Contrato elegível: `NÃO-PRORATA` (formatação não-prorata) ou `INCLUSÃO` / `INCLUSÃO/EXCLUSÃO` (formatação pró-rata, `modoRelatorioCliente`); demais tipos → CONTRATO_NAO_SUPORTADO. Pró-rata mantém inclusões/exclusões/abatimentos, soma "Inclusão de Valor" e reajustes na Mensalidade da mesma Carteirinha, recalcula o RESUMO e bloqueia com 422 TOTAL_DIVERGENTE (`total_original`, `total_relatorio`) se o Total Geral diferir do original. Não há campo separado denominado “Isenção de Mensalidade Proporcional”. O servidor revalida o valor salvo; rascunhos não autorizam geração.
- Manual: `gerar-relatorio-cliente`, POST com `{ "anexo_id": "<UUID do original>" }`, JWT válido e papel Admin ou Financeiro. O anexo deve ser acessível sob as políticas atuais.
- Robô: `robo-anexar-faturamento` só anexa o original. O robô dispara a geração chamando `robo-gerar-relatorio-cliente` (POST JSON `{ "anexo_id" }`, mesmo HMAC `ROBO_FATURAMENTO_SECRET`, cliente `robo-faturamento`, mesmo log). Não modifica `siga-api`.

## Resposta do robô (`robo-gerar-relatorio-cliente`)
201 `{ "relatorio_anexo_id", "nome_arquivo", "total_original", "total_relatorio", "substituiu_anterior" }`. Erros em `application/problem+json`: 404 ANEXO_NAO_ENCONTRADO, 415 NAO_XLSX, 422 CONTRATO_NAO_SUPORTADO, 422 TOTAIS_DIVERGENTES (diferença em R$ no `detail` e em `diferenca`), 422 EXCEL_INVALIDO/BLOQUEADO_PELO_SIGA. Exemplo de chamada em `Robo_faturamento_API.md`.

## Arquivo e conciliação
- Transformador puro: `src/lib/relatorio-cliente.ts`, entrada bytes XLSX, saída bytes + nome, competência, totais original/tratado e quantidade de mensalidades.
- Valores são conciliados em centavos antes de armazenar o resultado. Divergência bloqueia com “Inclusão, abatimento ou exclusão não se anulam: diferença de R$ X”.
- Saída: `RELATORIO BENEFICIARIOS` e `RESUMO`, beneficiários e resumo tratados conforme as regras solicitadas, sem modificar os bytes originais.
- Cabeçalhos por nome normalizado; aceita Família/Matrícula, Módulo/Plano, Contrato/Contr e Cod Pagador/cd_pagador/CNPJ (sem diferenciar maiúsculas, acentos ou espaços extras). A mesma identificação do CNPJ é usada no Financeiro, na Central e na formatação/adição de exclusões; o formato dos relatórios permanece inalterado.
- Nome: `FATURAMENTO <duas primeiras palavras do pagador mais frequente> - <MÊS><ANO>.xlsx`; competência mais recente do relatório tratado.

## Persistência
- Um único anexo derivado por `relatorio_fonte_id`, garantido por índice único e gravação atômica.
- Regeração mantém o ID do relatório e troca somente seus bytes/metadados. Arquivo antigo é removido após sucesso; falha de gravação remove somente o arquivo novo.
- Origem: `Relatório do cliente (gerado)`; autoria e horário em `uploaded_by`, `gerado_por_nome`, `gerado_em`. Tanto a geração manual quanto a chamada da API registram o usuário configurado, sem identificação visível da automação.
- Compartilhamento copia grupo e contrato de origem do Excel original. A gravação toma a mesma trava por movimentação da Central NFS-e.
- Repositório Financeiro classifica o documento derivado como “Outros”, mantendo-o consultável sem confundir com a mensalidade original.
- O relatório gerado conta como planilha de faturamento no status e substitui seu Excel de origem na análise, evitando contagem em dobro. Não entra na validação da Central; retroativos e arquivos antigos da macro continuam com seu comportamento anterior.

## Pacotes do servidor
`node scripts/build-relatorio-cliente.mjs` empacota a função pura para `_shared/relatorio-cliente.generated.js`. O teste `--check` detecta pacote desatualizado. Mudanças no parser financeiro também exigem atualizar `scripts/build-nfse-validador.mjs`.

## Validação
- Testes de transformação, integração do robô, status, grupo e compatibilidade com macro.
- Excel real STANFLEX, contrato 2473: 37 mensalidades; total original e tratado R$ 9.718,39; geração e regeração mantêm um único ID, bytes originais preservados.
- Arquivo temporário com inclusão sem abatimento: bloqueio real HTTP 422 e mensagem na tela, sem relatório derivado.
- Primeiro POST real do robô com HMAC válido ainda depende da chamada externa: o valor do segredo não é acessível nesta sessão. O fluxo após autenticação foi exercitado nos testes de integração; o serviço comum foi executado com sessão real pelo botão.
- Interface disponível na prévia; publicação depende de autorização. Serviços do servidor atualizados para validação.
