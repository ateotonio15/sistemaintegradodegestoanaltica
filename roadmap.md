# Consulta da primeira mensalidade — 28/12
- [x] Olhinho em Ações de Empresas e na primeira mensalidade do Financeiro, com consulta organizada para captura de tela, sem alterar dados ou enviar e-mails.
- [x] Consulta real da BONNA (2556, 01/2027) conferida pelos dois olhinhos; janela e fechamento testados em computador e celular, sem gravações nem envio de e-mail. Verificação dos arquivos sem erros.

# Acesso do Executivo à tela de acessos do Portal — 28/12
- [x] Abrir "Aceso Portal Empresa" para o Executivo em modo somente consulta: sem cadastrar, alterar, excluir, enviar ou mexer nos anexos.
- [x] 4 testes aprovados; tela conferida como Admin (controles presentes) e como Executivo (285 linhas, nenhum controle de escrita), sem enviar e-mails.

# Motivo do fechamento sem OK — 23/12
- [x] Persistir o motivo obrigatório junto da data Financeiro após o envio, inclusive nos contratos do grupo já fechados por essa ação; função atualizada disponibilizada.
- [x] Exibir motivo e marca "Sem OK", filtrar esses contratos, incluir os campos no Excel e recuperar 19 justificativas históricas comprovadas sem mudar datas ou status.
- [x] 21 testes aprovados; filtro com quatro contratos de dezembro, motivo e celular conferidos na tela sem enviar e-mails nem alterar fechamentos reais.

# Consulta de dados da empresa pela integração — 23/12
- [x] Criar GET `robo-dados-empresa` com HMAC, somente SELECT, campos estritamente permitidos, CNPJ numérico, duplicidades e erro 404 para contrato ausente.
- [x] Oito testes aprovados; disponibilização e chamadas reais confirmaram 2513, 2548, 2184, 404, duas páginas por cursor, limite inválido 400 e 401 sem assinatura, sem alterar telas, dados ou outras funções.

# Prévia pessoal de Ano Novo — 23/12
- [x] Botão de prévia somente para Junior, independente das datas reais e dos demais usuários.
- [x] 27 testes aprovados; ligar/desligar, página inicial, navegação e celular conferidos na conta autorizada; entrada sem sessão mantém Natal. Liberação de 26/12 e isolamento de outra conta cobertos por testes, sem gravações.

# Tema completo de Ano Novo — 23/12
- [x] Trocar decoração na entrada e telas internas de 26/12 a 06/01, preservando Natal e controles.
- [x] 21 testes aprovados; entrada no computador/celular, mensagem, Movimentações, Empresas, ligar/desligar e redução de movimento conferidos com data simulada, sem gravações reais.

# Fechamento individual sem principal — 23/12
- [x] Grupos sem principal não exigem anexos dos demais nem replicam datas/observações; principal definido mantém a conferência e replicação existentes.
- [x] 18 testes aprovados; IEL 1443 conferido na tela com um único salvamento interceptado, sem alterar dados reais nem enviar e-mails.

# Consulta de Boas Festas — 23/12
- [x] Consulta paginada por contrato/empresa, situação e abertura, com totais completos e permissões atuais.
- [x] Aba no padrão SIGA, rastreamento apenas de próximos envios; 11 testes aprovados, consulta real, paginação, filtros e busca conferidos sem disparar mensagens. Envios antigos mantidos sem rastreamento.

# Desempenho do relatório do cliente — 22/12
- [x] Medir o anexo real MENSALIDADE_793410_detalhes.xlsx do contrato 1550 sem gravar: 3.300 mensalidades, total R$ 877.114,63 conciliado e 17–23 s na versão anterior.
- [x] Aplicar a mesma formatação por coluna durante a montagem, sem estilizar novamente todas as células; preservar valores, totais, validações e aparência, inclusive fora das linhas do relatório.
- [x] Pacote final em 0,763 s no Deno, cerca de 18 MB menos memória final na comparação equivalente, 72.948 células idênticas e teste de 5.000 linhas em 1,52 s; 95 testes aprovados e duas funções disponibilizadas, sem salvar anexos de teste.

# Compatibilidade da coluna do pagador
- [x] Aceitar Cod Pagador, cd_pagador e CNPJ na geração manual/integração, Financeiro individual/lote, Central, formatação e adição de exclusões, preservando o formato dos relatórios.
- [x] 89 testes de Excel e 49 testes do processador da Central aprovados; pacotes do servidor atualizados e conferidos.
- [x] Três funções afetadas disponibilizadas; sem gravação de relatórios reais ou mudança de registros já concluídos.
- Testes adicionais encontraram duas falhas de retroativos (MITSUBA/NAVEGAM), reproduzidas também com o código anterior; cálculos mantidos fora do escopo desta mudança de cabeçalho.

# Roadmap — Primeiro pacote financeiro
## Posições pessoais nas cartas — 21/12
- [x] Proteger modelos por criador e preservar os existentes.
- [x] Escolha com prévia e aplicação explícita na carta ou no lote.
- [x] 14 testes aprovados; consulta e gravação autenticadas com proprietário conferido e tentativa de outro proprietário recusada. Prévia, voltar e aplicação no lote/carta conferidos no computador/celular com PDFs e modelo temporários removidos; nenhum PDF real assinado.
## Edição do e-mail em lote — 18/12
- [x] Editor por empresa: texto só para o envio, destinatários/Cc salvos no relatório com confirmação explícita, sem mudar contatos, status ou seleção.
- [x] 35 testes aprovados; edição, cancelamento, destinatário inválido, registro alterado e envio simulado conferidos. Computador/celular com salvamento interceptado, sem gravação nem envio reais; envio atualizado disponibilizado.
## Prévia no envio em lote — 18/12
- [x] Botão por empresa com assunto e corpo do mesmo texto fixo do servidor, destinatários/Cc e indicação dos anexos, sem gerar nem enviar arquivos.
- [x] Prévia real, retorno e seleção conferidos no computador/celular sem envio; cinco testes aprovados, incluindo falha/repetição de consulta; verificação sem erros.
## Seleção no envio de relatórios — 18/12
- [x] Seleção individual e todas/nenhuma na confirmação, preservando o lote apto e as verificações de envio.
- [x] Três testes aprovados: envio só das marcadas, bloqueio vazio e seleção travada. Seleção individual/todas/nenhuma conferida no computador e celular com 20 empresas aptas, sem enviar e-mails reais.
## Nova corretora — 17/12
- [x] Cadastro compartilhado por código e nome, com 91 sugestões preservadas, separado dos acessos ao Portal.
- [x] Botão “Nova corretora” no campo “Corretora”, código/nome obrigatórios, código repetido bloqueado no cliente e banco, seleção após salvar.
- [x] Onze testes aprovados; computador/celular, cancelar e seleção após salvar conferidos com gravação interceptada, sem criar corretora fictícia ou alterar contrato real.
## Responsável em Nova Empresa — 17/12
- [x] Listar somente Cadastro interno, excluindo acessos de empresas e corretoras sem alterar permissões ou responsáveis antigos.
- [x] Preencher o criador do Cadastro ao abrir nova empresa; preservar edição com PIN e regra das Administradoras.
- [x] 23 testes aprovados; lista real dos quatro usuários e preenchimento automático com Cadastro simulado conferidos no navegador, sem salvar empresas.
## Beneficiários por acomodação — 15/12
- [x] Conferir o resumo de um PDF real e incluir quantidades compactas no Faturamento, somente leitura e com contrato validado.
- [x] Testes de extração e integração aprovados; consulta real e PDF baixado conferem 2.110 Enfermaria e 60 Apartamento na BIC. Busca existente reaproveita o PDF; apresentação verificada no computador e celular sem alterar dados.
## Quantidade de movimentações por contrato e mês — 14/12
- [x] Botão junto dos filtros com consulta mensal, busca por contrato/empresa e regra compartilhada com Administradoras, sem gravar dados.
- [x] Quatro testes aprovados; janela abriu e carregou sem erro na sessão atual, busca conferida no computador e celular. Resultados não calculados identificados sem inventar quantidades.
- [x] Visual no padrão SIGA: resumo dos resultados filtrados, filtros e cálculo organizados, tabela com números destacados e rolagem interna. Regras preservadas; sete testes aprovados e AXES conferida com 1 entrada, 2 saídas e 3 movimentações, comparação e retorno à lista, no computador e celular, sem gravar resultados.
## Com cópia nos acessos do Portal — 14/12
- [x] Campo opcional abaixo de “E-mail de destino”, salvo por contrato com as permissões existentes; envio individual/lote usa o Cc salvo, e grupos usam o contrato principal.
- [x] Campo e validação conferidos no computador/celular; salvamento/reabertura com respostas interceptadas, sem alterar acessos reais. 25 testes aprovados e envio atualizado disponibilizado, sem disparar e-mails.
## Informações do convite — 14/12
- [x] Texto, dia e local editáveis em Configurações; informações compartilhadas pela prévia e pelo convite dos usuários, imagem preservada e dia separado do período de exibição.
- [x] Onze testes aprovados; seleção de dia, texto com quebras de linha, local, prévia no computador/celular e salvamento interceptado conferidos sem alterar o convite real.
## Conferência CADSUS na Etapa 5 — 12/12
- [x] Nenhuma integração existia no SIGA; criado serviço isolado no servidor (POST search-cns, sem autenticação exigida) e a função conferir-cadsus, restrita a Admin/Cadastro/Vendas/Diretora; a antiga consulta "oficial" sem provedor foi substituída.
- [x] CPF/data inválidos não consultados; CNS ausente preenchido; divergência só muda por escolha registrada; não localizado sem CNS inventado; falha técnica = consulta indisponível; lotes de 10 com progresso; "Tentar novamente N" só nas falhas; sem consultas repetidas; faixa única de resumo; histórico com CNS anterior/encontrado/resultado.
- [x] 26 testes aprovados; função conferida com sessão real (sem login 401, inválidos sem consulta, escolha sem divergência 409) e o serviço respondendo pela nuvem com CPF de exemplo.
- [ ] Conferir na tela com um layout real: CNS localizado de verdade e a aparência dos cards ainda não foram vistos.
## Devolução junto da mensalidade — 11/12
- [x] Unir linhas sem CNPJ fiscal ao único pagador de mesmo nome, mantendo devolução negativa no total e no histórico; preservar CNPJs distintos e ambiguidades. Versão da análise 38.
- [x] 35 testes aprovados; planilha real da GREE conferida na prévia: um pagador, mensalidade R$ 596.762,10, devolução -R$ 103.180,00, total R$ 493.582,10 e histórico com devolução explícita, sem gravar histórico nem dados de teste. Validador compartilhado atualizado e função disponibilizada.
## Agenda Cirúrgica nas demandas — 11/12
- [x] Corrigir preferência direta sem chave, preservar diagnóstico do servidor, manter paginação no transporte funcional e não interromper a consulta antes da resposta do proxy.
- [x] 30 testes aprovados; formulário da Jaina verificado com respostas simuladas de sucesso/falha, sem salvar demanda.
- [x] Usuária confirmou estar na rede interna da Samel: o navegador alcança a API, mas a chave saiu do aplicativo e não havia como informá-la. Criada a janela "Chave de acesso da Agenda Cirúrgica" (guarda só na sessão da aba, testar conexão, remover) com botão no aviso da demanda, na tela da Agenda e na verificação de reclamações.
- [x] 21 testes aprovados; fluxo conferido no navegador: aviso com motivo real, botão da janela, chave salva só na sessão e nada no armazenamento permanente. Função de proxy atualizada e disponibilizada.
- [ ] Informar a chave real na prévia para confirmar preenchimento automático com a agenda respondendo: a nuvem continua sem alcançar a API e o envio do teste não foi feito.

## Análise Capital — 11/12
- [x] Planilha real: 13 pagadores, 295 mensalidades, 2 inclusões e 427 coparticipações; enriquecimento de todos os caminhos e versão 37. Capital conferida na tela; CAP 40 não existe na planilha.
- [x] 17 testes aprovados e pacote do validador atualizado; processar-recebimento-central disponibilizada. Dois testes antigos de retroativas falham também no código anterior (NAVEGAM/MITSUBA), fora desta correção.
## Revisão dos alertas de segurança — 11/12
- [x] PIN obrigatório ao alterar nome ou usuário responsável; vínculo removido não é recriado por edições comuns.
- [x] Permissões derivadas do responsável exigem vínculo atual em reajustes anuais, movimentações e histórico; responsáveis e permissões gerais preservados.
- [x] Portal registra remetente, envia somente PDF/PNG/JPG válidos até 10 MB de anexos adicionais e oculta erro SMTP; texto, destinatários e tela preservados; função disponibilizada sem envio real.
- [x] Admin/Financeiro exclusivos para ativação com usuário; rotina diária criada e confirmada às 08:00 UTC/04:00 Manaus. Sem ativação real forçada.
- [x] 81 testes aprovados; tela conferida com perfis simulados Cadastro/Financeiro/Admin e ativação interceptada; nenhuma função robo-* ou HMAC alterado, dependências consultadas. Cinco alertas encerrados; texto livre do Portal permanece intencional e seu alerta não foi ignorado.

## Relatório do cliente — retroativas consolidadas — 11/12
- [x] Juntar Cobrança Retroativa ao final do detalhe, uma linha por pagador, preservando total, competência, módulo mais frequente e exceção individual com carteirinha em todos os modos suportados.
- [x] RESUMO mantém a quantidade original; testes dos quatro modos e exemplo GERBERA aprovados. Modelo real anexado confere 325 mensalidades, uma retroativa de R$ 4.433,27 e total R$ 85.683,27. A mensalidade original 789402 está removida do armazenamento, portanto não foi possível repeti-la; nenhum anexo foi alterado.

## API de cobranças retroativas — 11/12
- [x] Listar cobranças e anexos por contrato com HMAC, sem mudanças nas telas; descrição completa, beneficiários cadastrados e competências preservadas, sem inventar parcelas/CPF.
- [x] Baixar arquivos originais e confirmar cobrança atomicamente como o usuário configurado, guardando lote e sequência; RPC restrita ao serviço, divergência 409 e repetição 200.
- [x] 18 testes aprovados; HMAC real listou GERBERA (443327 centavos, competência cadastrada 2026-11, período 25-30), baixou PDF original de 768584 bytes e recusou consulta sem assinatura. Registro temporário confirmou autoria/origem manual, leitura posterior e idempotência, sendo removido; cobranças reais preservadas. Dezembro retorna vazio porque não é a competência cadastrada da GERBERA.

## Abrir e remover anexos do Portal — 10/12
- [x] Botão para abrir cada arquivo anexado e o manual, mais a remoção já existente; manual liberado para leitura por Administrador, Cadastro e Administradoras sem permitir trocá-lo pelo navegador.
- [x] Abertura do anexo e do manual conferida na prévia com sessão autorizada (nova aba) e remoção persistente; dois testes aprovados; nenhum e-mail real enviado.

## Anexos compartilhados do Portal — 10/12
- [x] Salvar arquivos privados e compartilhá-los entre Administrador, Cadastro e Administradoras, mantendo envios existentes.
- [x] Verificada persistência entre duas contas (Administrador e Cadastro), envio interceptado com os bytes corretos e remoção persistente; nenhum e-mail real enviado.

## Anexos adicionais do Portal — 10/12
- [x] Seleção e remoção de arquivos na aba, preservando o manual e reutilizando envios individual e em lote; seleção temporária claramente indicada.
- [x] Oito testes aprovados; seleção, remoção e envio individual interceptado conferidos com sessão autorizada, incluindo celular. Função atualizada, compilação aprovada; nenhum e-mail real enviado (entrega SMTP não exercitada).

## Saber se a empresa abriu o e-mail — 09/12
- [x] Tabela `email_rastreamentos` com leitura por movimentação/empresa (RLS), função pública `rastrear-email` (pixel 1x1) e RPC `registrar_evento_email` só para o serviço; marca invisível incluída no corpo do e-mail de conferência.
- [x] Dezessete testes aprovados; abertura, cliques e programa automático conferidos no próprio sistema, com registro de teste apagado.
- [x] "Visto em ..." direto na lista de Movimentações, embaixo do selo do relatório, e também nos dois diálogos do relatório; aviso honesto quando imagens estão bloqueadas ou a abertura veio de programa automático.
- [ ] Marcar o e-mail do Portal (manual + usuário e senha) quando ele passar a ser enviado: depende dos acessos por empresa ainda não criados no Portal Samel.

## Modelo de acesso ao Portal — 09/12
- [x] Preparar modelo editável em Modelos de E-mail com manual, endereço e variáveis de acesso por empresa; manter inativo e separado dos e-mails de conferência.
- [x] Dez testes aprovados; conta de teste Cadastro salvou e reabriu o modelo sem enviar mensagens. Modelo e autorização temporários removidos.
- [x] Receber e conferir o manual informado: PDF de oito páginas de movimentação de beneficiários.
- [x] Incluir no modelo o endereço confirmado https://portalempresa.samel.com.br/#/login.
- [ ] Vincular o manual ao envio e preparar destinatários/acessos exclusivos: Junior confirmou que ainda precisa criar os acessos no Portal Samel externo; aguarda criação e disponibilização dos acessos por empresa. Nenhum acesso externo criado, senha real armazenada ou e-mail enviado nesta etapa.

## Início de faturamento pela API — 09/12
- [x] Criar `robo-iniciar-faturamento` com HMAC, usuário fixo `j.victor`, validação da configuração, idempotência, grupo, avisos e Orbit sem alterar a RPC da tela.
- [x] Padronizar anexos originais e relatórios da API como ações do usuário configurado, inclusive os três registros existentes; listagem passa a informar `tipo`.
- [x] Exibir quem iniciou também em Faturado, Aguardando validação, Nota emitida e Enviada, sem alterar cálculo de status ou permissões.
- [x] Vinte e nove testes Vitest e três testes Deno aprovados; RPC real validada em transação desfeita, grants restritos ao serviço, 401 sem assinatura e AVANÇO 2194 conferida na prévia com autoria correta nos status e anexos. Acesso temporário removido.
- [ ] Primeira chamada externa real do novo endpoint: depende do robô usar o HMAC válido; não executada para evitar início operacional e notificação do Orbit durante a homologação.

## Relatório do cliente — 09/12
- [x] Transformação pura do Excel não pró-rata, conciliação em centavos e testes das regras solicitadas; elegibilidade confirmada por empresas.tipo_financeiro = NÃO-PRORATA.
- [x] Geração automática pelo robô e manual nos anexos, com substituição idempotente, autoria e compartilhamento; serviços atualizados sem mudar siga-api.
- [x] Excluir relatórios gerados do status e análises, inclusive Central e repositório; arquivos antigos da macro continuam analisáveis.
- [x] 39 testes aprovados; STANFLEX real: 37 mensalidades, R$ 9.718,39 original/tratado, regeração com mesmo ID, reabertura/autoria e original byte a byte preservado. Bloqueio real de R$ 20,00 na tela; 401 sem sessão e 403 sem perfil autorizado. Relatórios e permissões temporárias removidos; status Faturado preservado. Interface na prévia, sem publicação.
- [ ] Primeiro POST real do robô com HMAC válido: depende da chamada externa, pois o valor do segredo não é acessível nesta sessão; fluxo pós-autenticação coberto por testes e serviço comum validado pela ação manual.

## Convites configuráveis — 07/12
- [x] Encerramento em 07/12/2026, inclusive, horário de Manaus, na prévia; teste cobre a virada da meia-noite.
- [x] Configurações de convite, período, perfis e avatar (Elfo, Megafone ou imagem própria), editáveis por Administrador; imagens privadas.
- [x] Treze testes aprovados; Admin conferiu formulário e prévia em computador/celular, salvamento interceptado sem dados fictícios. Cadastro abriu imagem real e escrita foi recusada pelo servidor; acessos de teste removidos. Sem publicação; encerramento no endereço publicado depende de publicar esta versão.

## Fechamento sem OK — anexos obrigatórios — 03/12
- [x] Envio direto ao Financeiro anexa os mesmos bytes atualizados de PDF/Excel de cada contrato antes do SMTP; preserva versões, deduplica e bloqueia membro sem movimentação no mesmo período. Função atualizada sem disparar e-mails.
- [x] Proteção no servidor para todas as novas datas Financeiro; Administradoras anexa antes da data, grupo com OK atualiza em uma única operação e novas movimentações do grupo ficam sem data até receber anexos.
- [x] 55 testes aprovados; contrato 2444 aberto e sem anexos recusou a data 03/12/2026 na tela, recarga confirmou data vazia. Sem erros de compilação. Envio real com anexação no servidor não executado para não disparar e-mail; persistência/deduplicação cobertas por testes. Fechamentos antigos preservados.
- [x] Pontos lidos: Editar Movimentação, fechamento com/sem OK, envio individual/lote/grupo, Administradoras (edição e envio), sincronização de anexos roteados e RPC enviar_movimentacao_ao_financeiro. Consultas de Financeiro, Portal, Meu Painel, Empresas e painéis apenas leem datas; a proteção comum cobre gravações pelo RPC e demais rotinas sem modificar permissões.

## Relatório de saúde — acesso Executivo — 03/12
- [x] Liberar leitura das triagens individuais somente quando a empresa tem o usuário como Executiva Responsável; preservar escrita e demais perfis.
- [x] Nove testes aprovados: isolamento por empresa, escrita bloqueada, demais perfis preservados e prevenção de relatório vazio. Banco confirmou 49 registros acessíveis para exec.jaina e zero empresas de outros Executivos. Apresentação real conferida com a sessão disponível (Admin); acesso à sessão exec.jaina não permitido para este usuário, portanto navegação com esse perfil não verificada.

## Análise de saúde — PDF CORPRINT — 03/12
- [x] Isolar a disposição fixa das folhas do PDF dos tamanhos de tela e aguardar fontes/imagens; preservar dados, tela e Excel.
- [x] Botão de impressão conferido em 890px e 1568px; seis páginas revisadas sem sobreposição, gráficos contidos nos quadros e disposição idêntica. Doze testes existentes aprovados; dados anônimos reproduziram os totais do PDF enviado porque a conta atual não lê as triagens individuais. Nenhum registro alterado; sem publicação.

## Boas Festas — data única — 03/12
- [x] Retirada a condição de envio ao Financeiro para todos os contratos de dezembro; sete testes aprovados e função de envio atualizada, sem disparar e-mails agora.
- [x] Unificar "Fechada" e "Diária" para envio às empresas somente em 23/12, horário de Manaus; demais condições e testes internos preservados.
- [x] Seis testes aprovados (data única para os dois tipos, outros dias bloqueados, anos futuros e assinatura); regra disponibilizada no envio automático, sem disparar e-mails.

## E-mail de conferência — formato anterior — 03/12
- [x] Restaurar sequência mensagem, resumo, despedida e assinatura em blocos separados, sem modificar anexos, modelos ou regras de envio; função de envio atualizada.
- [x] Vinte testes aprovados; apresentação conferida no navegador sem disparar e-mails. Renderização no Outlook e recebimento real dependem do próximo envio autorizado.

## Movimentações — contratos suspensos — 03/12
- [x] Manter suspensos na geração, lista e resumo; desligados permanecem fora, sem alterar regras de envio.
- [x] Recuperar movimentações suspensas ausentes em dezembro (120, 2171 e 2432), sem datas/envios; AXES 120 conferida na prévia da Rose em 01–05, agora com 14 contratos.
- [x] Dezenove testes de visibilidade, primeira competência, Dashboard e regras de suspensos aprovados; prévia sem erros. Sem publicação nesta solicitação.

## Financeiro — otimização cenário 4 — 02/12
- [x] Etapa 1: animações contínuas do Natal pausadas só no Financeiro; enfeites estáticos mantidos; outras telas inalteradas.
- [x] Etapa 2: tabela exibe só linhas próximas da tela, sobre todos os registros; barra horizontal, busca, análise expandida, anexos e edição conferidos com conta de teste (sem salvar).
- [x] Reversão: constantes em financeiro-desempenho ou chave local no navegador.
- [x] Validação final com gravações interceptadas (nenhum dado real alterado): ordenação, exportação com filtros, histórico, edição, anexos (envio/exclusão), cobrança, persistência, barra; regressão Home/Movimentações/Empresas/Dashboard; reversão individual e global.
- [ ] Publicação: aguarda autorização expressa do usuário.
- [ ] Fora do Financeiro (pré-existentes, não corrigidos): teste da importação do Repositório (falta provedor de consultas no teste) e pacote do validador da Central desatualizado.

## Financeiro — barra horizontal acessível — 02/12
- [x] Otimizar fluidez: movimentos agrupados por quadro, deslocamento por transform e sem renderização React durante arraste. Mesma sequência em 352 linhas: medições geométricas 90→0, tempo de scripts 0,132→0,062s; arraste/touchpad início/meio/fim aprovados, 2 testes e build OK. Ainda há tarefas longas da tela na medição global; não declarar eliminação de toda lentidão do sistema. Acesso temporário removido.
- [x] Corrigir alvo e posição da barra, sincronizar arraste/rolagem e reservar espaço sem encobrir ações; controle acessível por teclado e faixa inferior protegida.
- [x] Conta temporária conferiu 352 linhas reais em 1000×800: arraste até últimas colunas no início/meio/fim, touchpad e sincronização inversa; barra oculta em 2800px sem excesso de colunas. Teste de regressão aprovado, build OK e acesso temporário removido.

## Convite flutuante de confraternização — 02/12
- [x] Aviso nas páginas internas para colaboradores, canto inferior direito, compacto no celular; fechamento persiste ao navegar/recarregar e nova sessão tem chave independente. Portais externos não recebem aviso interno.
- [x] Arte oficial intacta, moldura vermelho escuro/dourado, entrada discreta e informações de 07/12/2026 às 19h30, Cantare Karaokê; separado dos outros avisos.
- [x] Imagem oficial localizada conforme resposta da Jaina e conferida no computador/celular; dois testes de sessão aprovados.
- [x] Elfo visível somente para Executivo, Executivo externo e Cadastro: demais perfis (Admin, Financeiro, Enfermeira, Visualização, Administradoras e outros) não recebem o aviso. Três testes aprovados e conferido no navegador com o modo de teste por perfil.

## BI de Plantões — 02/12
- [x] Erro estrutural reproduzido contra XSD ECMA-376: drawing depois de tableParts e cores ARGB com 6 caracteres. Corrigidos; planilhas, tabelas, gráficos, workbook e estilos finais validam sem esses erros. Microsoft Excel não disponível neste ambiente para confirmação presencial.
- [x] BI Completo/Gerencial independentes por empresa/período com snapshot servidor-RLS, comparação de igual duração, exportações existentes preservadas.
- [x] Cálculos, qualidade, CPF válido, recorrência, status atuais e supressão complementar de partições abaixo de cinco; varredura real do Gerencial não encontrou nome/CPF/matrícula/observação nem abas ocultas.
- [x] Arquivos-modelo em Files e exportação integrada: fórmulas com valores em cache, tabelas filtráveis, seis gráficos nativos editáveis, mapa de calor, navegação e critérios. Não confundir esses gráficos com gráficos dinâmicos.
- [x] BIC novembro: 113 registros, 92 CPFs válidos únicos, 18 recorrentes, 14 dias ativos, 85 presencial/28 WhatsApp, 111 resolvidos/2 pendentes. Período parcial 03–30 tem 81 e compara 06/10–02/11; período vazio retorna zero sem porcentagens fictícias. Downloads reais Admin/Executivo e bloqueio servidor para Enfermeira; 28 testes e recálculo 2.226/83 fórmulas com zero erro. Conta e registros fictícios limpos.
- [x] Sugestões IA reais em dois registros fictícios, aprovação otimista pela tela, histórico do servidor e reuso do dicionário sem alterar o segundo registro; originais preservados. Sugestões não aprovadas não são classificações definitivas.
- [ ] Homologação nativa no Microsoft Excel Professional Plus 2026 e modelo de Tabelas/Gráficos Dinâmicos com Segmentações conectadas: dependem de ambiente Excel para implementação e validação desse recurso; versão atual não os contém. Não declarar entrega completa dos critérios 7/8/14 antes disso.

## Programação Anual de Palestras — edição por enfermagem — 02/12
- [x] Preservar os 24 cartões atuais em uma base compartilhada por ano, seção e mês, com títulos, temas, descrições e cores editáveis.
- [x] Permitir salvar somente ao perfil Enfermeira, inclusive no banco; Técnico em Enfermagem, Admin e demais perfis autorizados continuam somente em visualização, sem ampliar outras permissões.
- [x] Adicionar edição com Salvar/Cancelar, aviso de alterações não salvas, atualização automática e bloqueio de versões antigas.
- [x] Registrar histórico imutável com autoria, perfil, data, seção, mês e valores anterior/atual; mostrar última atualização e consulta do histórico.
- [x] Quinze testes aprovados; sessão real de Enfermeira editou tema/campanha/cor, salvou, recarregou e consultou histórico; Admin visualizou a mesma versão sem edição e teve escrita direta recusada pelo servidor. Cancelamento, troca de aba e celular conferidos. Dados e históricos temporários foram integralmente removidos; 24 cartões originais preservados e nenhuma palestra agendada alterada.

## Monitoramento — cinco apontamentos — 02/12
- [x] Restaurar leitura dos modelos ativos para Administradoras sem liberar edição; modelos dos três cenários já existem. Regra aplicada e quatro testes de permissões aprovados; acesso temporário abriu prévia real sem envio, e perfil temporário removido.
- [x] Preservar posição dos filtros e quadros com tema natalino. Uber e Evolução Mensal fixos abaixo do cabeçalho após rolagem, sem encobrir os controles.
- [x] Restaurar distinção de status nos calendários, cancelados fora da grade de Plantões e bloqueios visíveis nas Palestras. Seis calendários reais conferidos, bloqueio de Palestras no mês/detalhes e celular; 41 testes aprovados, sem alterar eventos ou exportações.
- [x] Procedimentos anteriores à reclamação: evidência desatualizada, lista já compara a data como formulário e servidor.
- [x] Executivo Jr: opção já presente no catálogo atual, sem necessidade de inserir ou alterar funções.

## Uber — serviços originais e status — 27/11
- [x] Remover Importar Excel e seu diálogo exclusivo sem tocar dados.
- [x] Recuperar Serviço do CSV original por ID, gravar campo opcional, exibir na conferência/edição/exportações e preencher somente serviços ausentes em reenvios.
- [x] 97 serviços recuperados (68 UberX, 18 Priority, 4 Moto Priority, 3 Comfort, 2 Wait & Save, 2 Envios Moto); hash de todos os outros campos preservado, 1.947 corridas/R$ 58.753,60 e 97 importadas/R$ 2.716,80. Status passou de quatro para cinco campos, preservando canceladas; 44 testes aprovados e sessão real conferiu CSV, edição e exportação sem gravações de teste.

## Importação Uber Business — 26/11
- [x] CSV múltiplo, conferência editável e seleção em lote sem tocar corridas existentes; Importar Excel preservado.
- [x] Identificador único, pendências, histórico, backup completo e desfazer somente o lote; nomes de responsáveis consultados sem abrir os perfis.
- [x] 29 testes aprovados; sessão real conferiu CSV, importação fictícia, duplicidade, edição da pendência e desfazer, desktop e celular. Lotes fictícios limpos.
- [x] CSV recebido: conferidos 105 linhas / 97 viagens / 2 envios / R$ 2.716,80, de 03/11/2026 a 26/11/2026, sem gravação.

## Etapa 5 — organização visual
- [x] Resumo e CPF priorizados, detalhes recolhidos, participantes simplificados e distribuição ao final; 18 testes aprovados e planilha real com 34 vidas/21 titulares/13 dependentes conferida, sem salvar alterações. Leitura, cálculos, validações e rodapé preservados.

## Produto & Valores
- [x] Somente dois vínculos manuais definidos pela coluna; terceiro campo e selos removidos, qualquer produto ativo permitido em ambos no servidor. Dados antigos preservados.
- [x] Doze testes aprovados, incluindo gravação isolada com valores 29100/40600 preservados; sessão real conferiu 42 planos em cada lista, Master Executivo 16 em Enfermaria e Plano Master Executivo 29 em Apartamento. Cancelado sem gravação operacional; busca da operadora mantida.
- [x] Catálogo com 42 produtos e vínculos opcionais por coluna, sem atualizar empresas existentes; produto ativo validado no servidor.
- [x] Seleção por código/nome junto aos valores existentes; plano legado preservado, valores etários permanecem na tabela.
- [x] Oito testes aprovados; sessão real conferiu código 14, busca Gold, produto 57 “Não definida” e cancelamento preservando cadastro. Nenhum vínculo de teste gravado.
- [x] Busca explícita aceita somente código comercial informado pela operadora. Campo atual NR_SEQ_PLANO não comprova código comercial, portanto não vincula automaticamente; depende de confirmação da operadora para habilitar esse identificador.

## Financeiro — soma dos pagadores
- [x] Confirmado no período 25–30 de outubro: 1 pagador “Aguardando validação” estava omitido. Cartões próprios para validação/faturamento aguardado; 5 testes aprovados e sessão real confirmou 84 + 10 + 8 + 1 + 0 + 0 + 14 + 2 = 119, sem alteração de registros.

## PowerPoint de Saúde nas Empresas · Triagens
- [ ] Apresentar prévia visual dos 10 slides para aprovação, sem números fictícios nem dados individuais; aguarda empresa e data da ação para selecionar os dados reais.
- [ ] Após aprovação, substituir somente o PowerPoint por apresentação editável baseada nas triagens reais; preservar Excel e classificações.
- [ ] Validar bases, semáforo sem duplicação, cruzamento condicional, arquivo editável e enquadramento de todos os slides.

## Movimento visual SIGA
- [x] Linhas discretas na página inicial, entradas curtas em Movimentações/Faturamento/painéis e microinterações nos indicadores; carregamento com linha verde, sem mudanças operacionais ou novas bibliotecas.
- [x] Busca abriu Faturamento com sessão atual; 8 indicadores preservados, efeito de 2px conferido, celular 390px sem rolagem lateral e efeitos removidos com redução de movimento. Três testes aprovados, compilação aprovada e nenhum erro na navegação. Foto existente indisponível no navegador de teste, não alterada.

## Tela de entrada SIGA
- [x] Celular prioriza formulário e não baixa a imagem decorativa; tablet tem 3 elementos, desktop 5. Imagem reduzida para 48 KB. Conferidos 320/390/768/1705px, senha, Enter, foco, temas e redução de movimento; carregamento e erro conferidos com resposta simulada, sem envio real de credenciais. Compilação aprovada e nenhuma regra de autenticação alterada.
- [x] Modernizar apenas a apresentação com área institucional 60/40, imagem original, movimento discreto e formulário leve; preservar autenticação e sessão.
- [x] Conferidos computador 1705×1035 e celular 390×844, mostrar/ocultar senha e movimento reduzido; sem rolagem lateral, sem erros na tela e compilação aprovada. Nenhuma credencial enviada nem sessão alterada.

## Agenda Cirúrgica — status Marcada
- [x] Reconhecer “Marcada” com data atual/futura na verificação das reclamações, alerta do paciente e avisos globais, preservando CPF e status da reclamação.
- [x] 31 testes aprovados e regras disponibilizadas no servidor; confirmação do resultado real da paciente ainda não realizada.

## Repositório de Envios — 30/10
- [x] Nova aba em "Utilitários" (/repositorio-envios) com Empresas → Arquivos → Prévia, agrupando por competência e período; Repositório Financeiro, Movimentações e envio de e-mails permanecem como estão. 9 testes aprovados; sessão autenticada conferiu o card no menu, as três colunas e a busca de empresas.
- [x] PDF e Excel de cada e-mail são guardados automaticamente após o servidor de e-mail aceitar o envio e registrados com empresa, contrato, competência, período, categoria, responsável e data/hora. Nenhum e-mail disparado na verificação: a gravação real depende do próximo envio.
- [x] Integração com o envio existente concluída e função publicada: mesmo fluxo de e-mail (sem rotina nova), registro só após SMTP aceito, falha de envio não registra, visualizar não duplica. Registro completo com origem "Envio automático por e-mail", versão (reenvios do mesmo arquivo sobem v2, v3...) e status "Enviado", exibidos na prévia. 9 testes aprovados, build OK e tela autenticada conferida sem erros.
- [x] Controle de versão e substituição automática: mesmo documento (empresa + contrato + competência + período + categoria, independente do nome do arquivo) faz o envio novo substituir o anterior — o antigo fica "Substituído" e nunca é apagado, o novo fica "Atual". Listagem mostra só a versão atual; prévia tem "Histórico de versões" com data, responsável e status de cada uma. Regra provada no banco em transação desfeita (v1 Substituído, v2 Atual com nomes diferentes), 13 testes aprovados, build OK e tela conferida no viewport real com versões simuladas.
- [x] Interface final: indicadores no topo (Empresas com arquivos, Arquivos atuais, Arquivos substituídos, Envios realizados), filtros por Competência/Período/Categoria/Responsável/Tipo de arquivo com "Limpar filtros", e aba "Histórico de Envios" por empresa (uma linha por e-mail: data/hora, competência | período, quantidade, categorias e responsável). Ações por arquivo: Visualizar, Baixar e Histórico de versões; sem edição dos arquivos importados automaticamente. 16 testes aprovados, build OK e tela autenticada conferida.


## Preparar fechamento
- [x] Simplificar "Anexos" e disponibilizar "Ver histórico" junto ao título, sem alterar registros. 28 testes aprovados; sessão autenticada do contrato 2171 confirmou os quatro anexos preservados e dois registros reais no histórico separado, sem erros. Preparação mantém repositório primeiro e deduplicação por origem/bytes.
- [x] Priorizar versões atuais do Repositório de Envios pelo contexto completo; API somente para ausentes, registro distinto de e-mail, anexos identificados pela origem/bytes, sem excluir versões. 49 testes aprovados e build OK. Fluxo real contrato 2171, 2026-10, 20-25: PDF/Excel importados, registrados e anexados; repetição sem nova geração e 2 ignorados. Nenhum e-mail enviado ou salvamento da movimentação acionado. Fontes configuradas continuam sendo Vidas PDF e OPS Excel; a API não oferece filtro histórico.
- [x] Buscar/anexar documentos esperados, mostrar resumo e permitir tentar novamente ou continuar sem bloqueio novo; "Concluir" reutiliza o salvamento atual.
- [x] Histórico privado append-only, importações registradas atomicamente por trigger após inserção do anexo; contexto, horário e responsável definidos pelo servidor. 33 testes aprovados; sessão autenticada com relatórios reais conferiu resumo completo, ausência simulada do Excel e registro da pendência antes do salvamento existente. Gravações interceptadas; persistência real do histórico não exercitada para evitar dados de teste na operação.

## Importar arquivos em Editar Movimentação
- [x] Ação principal "Importar do Repositório", busca somente versões atuais pelo contexto completo, confirmação antes de anexar e reaproveitamento da anexação existente; sem alterar API ou repositório. 25 testes aprovados, build OK; sessão real do contrato 2171 confirmou lista PDF/Excel, cancelamento sem gravação e importação com 2 duplicatas ignoradas, nenhuma chamada à API, anexos salvos preservados.
- [x] Identificação por nome/formato/contrato/tipo, competência explicitamente de destino e geração somente quando informada no nome; prévia reutilizada para PDF/imagens. 35 testes aprovados; sessão autenticada com arquivos reais confirmou aviso de 1 ignorado e prévia PDF. Gravações interceptadas, sem dados de teste na operação. Integração atual só disponibiliza PDF e XLS/XLSX, não há catálogo de outros formatos nem filtro histórico.
- [x] Adicionar busca de PDF/Excel pela integração existente e anexação à movimentação salva, preservando o envio manual e o salvamento; mês/período identificam o destino, pois a API atual consulta somente por contrato.
- [x] 19 testes aprovados e tela autenticada conferida com PDF/Excel reais do contrato 2171; gravações de anexos interceptadas, sem anexos de teste na operação. Contexto divergente/cancelado bloqueado; deduplicação agora por nome/contrato/competência/tipo conforme pedido posterior, sem substituir anexos. Persistência real não exercitada.

## Cartório 3 Ofício — primeira movimentação
- [x] Aplicado ao "Dashboard Geral" o limite da primeira competência em todos os gráficos da consulta comum; 14 testes aprovados, outubro 01-05 confirmado com 42 em vez de 43 e nenhum fora do prazo, sem apagar registros.
- [x] Corrigida a primeira competência do contrato 2548 para novembro/2026; dois registros de movimentação preservados, sem excluir anexos nem alterar cobranças.
- [x] Dez testes aprovados; tela autenticada confirmou ausência em outubro e presença em novembro, com filtro comum à lista, resumo e geração local; verificação automática sem erros.

## Consulta de relatório — 29/10
- [x] Exibir PDF e Excel independentemente, aceitar XLS/XLSX e manter arquivos identificados quando o carregamento falhar.
- [x] 19 testes aprovados; PDF e Excel reais do contrato 2171 baixados, ambos os blocos conferidos, falhas de download simuladas mantêm os nomes e nova tentativa; nenhum e-mail enviado.
- [x] Registrar histórico imutável só após sucesso do e-mail e exibir último envio, remetente e reenvios sem inventar dados antigos; gravação atômica por grupo e ID idempotente, data operacional mantida.
- [x] Testes de sucesso/falha e preservação aprovados; consulta autenticada de data antiga real e histórico simulado conferida, permissões de escrita/exclusão bloqueadas no banco e função publicada. Não realizado envio real para evitar mensagens da operação; novos históricos reais dependem do próximo envio.
- [x] Buscar apenas o PDF de vidas pela integração existente, mostrar busca/disponibilidade/ausência e nova tentativa, sem gerar arquivo local nem alterar movimentações. Data exibida apenas quando fornecida em Last-Modified; 15 testes aprovados, PDF real visualizado/baixado e ausência simulada recuperada com nova tentativa.
- [x] Simplificar somente "Visualizar relatório", mantendo geração e envio existentes.
- [x] Consulta autenticada do contrato 2171 sem campos editáveis, PDF real aberto e baixado, campos de envio preservados e 31 testes aprovados; nenhum e-mail enviado ou histórico alterado.

## Portal Empresa — relatórios reais por contrato (28/10)
- [x] Integrar fila assíncrona, PDF/Excel e visualização com contrato travado e cancelamento ao trocar a linha; PDF real ADATA 2490 (44 páginas) e Excel baixados, troca para 2192 limpa arquivos anteriores.
- [x] Integrar preparação e envio real individual/em lote, com validação do contrato também no servidor; envia somente após confirmação, e marca Enviado apenas após SMTP aceito.
- [x] Testar isolamento, divergências e consulta real sem enviar e-mails da operação; bloqueio real do servidor HTTP 400 ao apresentar trabalhos 2192 na movimentação 2490, tela sem erros. Entrega real de e-mail e gravação do lote não exercitadas para não disparar mensagens da operação.

## Arquivos próprios dos relatórios — pedido atual
- [x] Permitir anexar PDF e Excel no controle de relatório, separados dos anexos de "Editar Movimentação"; tabela e armazenamento privados próprios, preservando os arquivos antigos.
- [x] Envio atualizado para arquivos exclusivos do relatório; 14 testes aprovados, upload/reabertura e isolamento conferidos em sessão autenticada com gravação interceptada. Nenhum envio real realizado; persistência real não exercitada.

## Avisos globais de cirurgia — 26/10
- [x] Verificação única por minuto no servidor, deduplicação por reclamação/agendamento/data e leitura protegida por perfil e acesso à reclamação; nenhuma reclamação alterada.
- [x] Sino existente, indicadores dos cards e atalho com destaque da linha, preservando filtros salvos; fluxo autenticado com aviso simulado e ciência interceptada conferido sem gravações fictícias.
- [x] 23 testes aprovados, incluindo permissões reais das tabelas e regras de confirmação.
- [ ] Confirmar evento real: função e agendamento executados, mas a agenda não respondeu à nuvem; TI Samel precisa liberar acesso ou disponibilizar intermediário seguro. Nenhum aviso falso criado.

## E-mail da Samel — cadastro do remetente
- [x] Adicionar formulário em Configurações com domínio, nome, e-mail remetente e resposta; salvar somente dados não sigilosos, com edição protegida para Administrador.
- [x] Cinco testes aprovados; salvar/reabrir conferidos na sessão autenticada com gravação interceptada, sem endereços fictícios na operação; persistência real não exercitada. Envio permanece desligado.
- [ ] Ativação do envio: depende da configuração do domínio por administrador/proprietário do espaço de trabalho no Lovable; cadastro do remetente não configura o serviço.

## Demandas — alerta de cirurgia agendada
- [x] Integrar alerta e selo separados do status, verificar beneficiário e atualizar automaticamente pela agenda existente a cada minuto e ao retornar à janela.
- [x] Dezesseis testes aprovados; formulário, selo na lista, cancelamento após um minuto e troca de CPF conferidos com respostas simuladas em sessão autenticada, sem gravações.
- [ ] Confirmar alerta com resposta real da agenda: consulta da Ellen não respondeu em 20 segundos; depende da conectividade com a agenda Samel. Webhook não configurado no sistema externo; atualização disponível por consulta periódica.

## Relatórios de vidas em Movimentações
- [x] Integrar progresso no resumo e registro manual em lote somente para relatórios filtrados aptos.
- [x] Oito testes aprovados; lote de 25-30 e atualização do resumo conferidos na sessão atual com leitura simulada e gravação interceptada, sem alterar registros reais. Envio de e-mail permanece desligado; persistência real do lote não exercitada.
- [x] Integrar quatro colunas e formulário de registro manual, persistência protegida e status independente.
- [x] Cinco testes aprovados; salvar/reabrir conferido na sessão autenticada com gravação interceptada, sem dados fictícios na operação; persistência real não exercitada.
- [x] Remover as colunas "Destinatários" e "Data de Envio" da tabela, pois "Envio Empresa" e "Financeiro" já mostram essa informação; os campos continuam no formulário de registro e no fluxo em lote. Catorze títulos conferidos na tela; oito testes aprovados.

## Central — adesão explícita e contexto da nota 17790
- [x] Ler e comparar adesão separadamente; 42 testes do servidor e 67 regressões aprovados, incluindo centavos, ausência, quantidade não informada e dupla contagem.
- [x] Investigar outubro 15-20 versus novembro: não há regra comprovada de deslocamento; vencimento cadastrado na competência atual. Mês divergente descrito no PDF bloqueia aprovação, mantendo competência/período não conferidos.
- [x] Atualizar pacote do servidor e testar; anexação real confirmada desligada, sem envio nem alterações operacionais.
- [ ] Homologar nota 17790 com PDF original: depende do envio pela Central e da comprovação pelo Financeiro de que novembro pertence à movimentação de outubro 15-20; ainda não há recebimento dessa nota.

## Revisão dos quatro apontamentos de monitoramento
- [x] Restaurar limpeza de ID do rascunho, implantação, dias de fatura e desbloqueio do responsável; dois cadastros consecutivos com IDs distintos conferidos com gravações interceptadas, cancelar/reabrir limpa datas.
- [x] Permissões de reajustes: evidência antiga; consulta das políticas atuais confirma INSERT para admin/diretora e Cadastro/Administradoras vinculados; Visualização só lê. Nenhuma ampliação nem migração; origem dos logs de 01/10 não identifica usuário/empresa.
- [x] Troca de setor limpa tipo/reclamação; troca de tipo limpa reclamação; combinação incompatível bloqueada no envio. Fluxo conferido na sessão atual sem gravações.
- [x] Total PDF ignora apenas categoria explicitamente não aplicável, incluindo simplificada; valores desconhecidos/omitidos e ausência total continuam inconclusivos.
- [x] 59 testes aprovados e tela sem erros; gravação real de empresas e execução financeira real não realizadas para não alterar dados da operação.

## Agenda Cirúrgica — relatório pendentes
- [x] Pedido de 21/10: acesso direto como padrão nas duas abas; chave manual na sessão preservada, sem expor credencial privada via VITE.
- [ ] Acesso sem campo de chave: depende de intermediário autenticado da TI Samel ou liberação do acesso da nuvem; não embutir segredo no navegador.
- [x] Adicionar abas, relatório, filtros, indicadores, exportações e impressão.
- [x] Consultar relatório com a chave existente exclusivamente no ENV do servidor; não expor via VITE. Modo direto manual anterior preservado apenas nos agendamentos; não usado no novo relatório.
- [x] Sete testes aprovados; sessão real da solicitante, abas, filtro de risco, busca e CSV conferidos com resposta simulada sem gravações.
- [ ] Validar resultados reais, impressão e exportação com dados da Samel: consulta autenticada não respondeu após 30s; bloqueado pela conectividade da nuvem com a rede interna, depende da TI Samel.

## Endereços em Editar Informações
- [x] Ampliar confirmação da consulta CNPJ com identificação, endereço e contato; aplicar somente após confirmação, preservando ausentes, secundários e permissões. Dezessete testes aprovados; consulta real autenticada conferida e Cancelar/Usar estes dados testados com resposta fictícia, sem gravações na operação. Nome Fantasia não existe no formulário atual e fica somente na consulta; Executivo preserva a restrição do nome. Campos de endereço e contato continuam editáveis; salvar permanece separado.
- [x] Adicionar campos "Razão Social" e "Nome Fantasia" abaixo do "Nome" no formulário de empresas (colunas novas na tabela), preenchidos pela consulta de CNPJ; API sem nome fantasia nunca inventa valor, exibe "Nome fantasia não informado" na consulta e como dica no campo, que continua editável. Onze testes aprovados; formulário e aplicação conferidos com resposta fictícia no navegador, sem gravações na operação.
- [x] Acrescentar consulta pública CNPJ.ws junto ao CNPJ no formulário existente e no formulário restrito (CNPJ somente leitura), sem modificar permissões, campos ou endereços. Consulta real autenticada retornou dados; invalidade, carregamento, sucesso, não encontrado e indisponibilidade conferidos com respostas simuladas. Nenhuma gravação; consulta só exibe os dados, mantendo preenchimento manual. Doze testes aprovados (consulta e endereços). Limite da API pública: três consultas por minuto por IP; indisponibilidade mantém cadastro manual.
- [x] Finalizar endereços: permissões atuais verificadas (Executivo já autorizado para endereços; Visualização somente leitura), principal protegido no formulário e no servidor, confirmação Cancelar/Excluir e consulta compacta fora do formulário. Oito testes aprovados; salvar e consultar conferidos com escrita simulada, sem dados fictícios na operação. Não há histórico geral de alterações de campos da empresa para reutilizar; históricos de implantação e prioridade mantidos. Teste com contas específicas de Executivo/Visualização não executado.
- [x] Compactar a visualização com resumos, editor individual e lista recolhível. Conferidos adicionar, editar, cancelar, recolher/expandir e excluir com confirmação, sem salvar dados fictícios; quatro testes aprovados.
- [x] Preservar endereço principal e incluir secundários estruturados no formulário existente.
- [x] Quatro testes aprovados; formulário conferido com sessão real e salvar/reabrir simulados, preservando endereço antigo e dois secundários. Nenhum endereço fictício gravado na operação; persistência real não testada para evitar alterações nos cadastros.

## Reajustes por faixa etária
- [x] Exibir a primeira faixa nos valores de reajuste e disponibilizar todas as faixas no histórico.
- [x] Cinco testes aprovados e histórico real do contrato 2444 conferido: primeira faixa Enfermaria R$ 219,24, Apartamento R$ 306,94 e todas as faixas abertas, sem alterar registros.

## Plantão LSL — 20/10/2026
- [x] Reunir os históricos duplicados da LSL no cartão de outubro, sem apagar registros ou alterar permissões.
- [x] Conferir o plantão de 20/10 na tela com a sessão disponível: 32 plantões e 397 atendimentos preservados.
- [ ] Testar com a conta de Ana: bloqueado por falta de permissão para abrir uma sessão dessa usuária; requer login dela no preview.

## Registro de Reclamações — pedido atual
- [x] Persistir filtros durante navegação e operações.
- [x] Duplicar com data atual e resoluções reiniciadas; preservar CPF na edição.
- [x] Sugerir classificação via IA com histórico autorizado e confirmação humana.
- [x] Executar regressões e conferir os fluxos na tela sem dados de teste na operação. IA real conferida com empresa fictícia sem histórico; gravações de cadastro/edição interceptadas, CPF preservado e confirmação anterior ao envio comprovada.

- [x] Item 1 — Relatório analítico: completude, selo "legado", consolidado separando validado × com limitação
- [x] Item 2 — PDF: ausência/falha de leitura estruturada (totais anuláveis, falhaLeitura)
- [x] Item 3 — Testes de integração de documentos compartilhados (Previsão + relatório)
- [x] Revisão independente — 6 problemas corrigidos com testes de regressão:
  - [x] Relatório: dedup por hash + identidade do pagador (fatias 600+400 somam 1000)
  - [x] Previsão: consolidação por documento; "não separável" não contamina o conjunto (1000+600+400=2000)
  - [x] Previsão: identidade por nome sem CNPJ; ambiguidade sinalizada, nunca mesclada
  - [x] Relatório: consolidado no mesmo universo filtrado; reatribuição do valor de grupo
  - [x] Completude: exige meta.versao no JSON; registro antigo com categoria numérica = legado
  - [x] PDF: sumPdfTotal preserva ausência/falha (null), nunca zero confirmado
- [x] Item 4 — Conferência visual com mocks concluída em rodada anterior, incluindo cenários 5 e 6; sem gravações na operação. Integração com backend real não verificada.
- [x] Item 5 — Capturas e diff dos cenários 5 e 6 entregues na rodada anterior.

## Consulta CNPJ — identificação da situação (20/10/2026)
- [x] Rótulo "Situação Cadastral do CNPJ" com selo colorido (CNPJ ATIVA verde, SUSPENSA âmbar, BAIXADA/INAPTA/NULA vermelho) e "Situação desde" em DD/MM/AAAA.
- [x] Aviso "Não altera o status da empresa no sistema."; situação do CNPJ nunca preenche o status interno (camposFormularioCnpj não mapeia situação).
- [x] Função consultar-cnpj passa a retornar data_situacao_cadastral; 14 testes; conferência visual com resposta fictícia, sem gravações.

## Selo de situação do CNPJ na lista de empresas (20/10/2026)
- Botão de consulta (lupa) ao lado de cada CNPJ na lista de Empresas; ao clicar, mostra o selo colorido (ex.: "CNPJ ATIVA") inline.
- Consulta sob demanda (limite da API pública) com cache em memória por CNPJ na sessão; display-only, nunca grava.
- Componente `SituacaoCnpjLista` em `src/components/empresas/ConsultarCnpj.tsx`; célula CNPJ em `Empresas.tsx`.
- Verificado: tsgo limpo, 16 testes, Playwright com consulta real (selo "CNPJ ATIVA" na lista).

## Verificação automática da situação do CNPJ (20/10/2026)
- Sincronização automática via cron a cada minuto (função `sincronizar-situacao-cnpj`, lotes de 3, limite da API pública); resultados em `empresa_cnpj_situacao`, reconferência a cada 24h; falhas transitórias não gravam e são tentadas no ciclo seguinte.
- Lista de Empresas mostra o selo automaticamente ao lado do CNPJ já consultado; lupa manual continua para os pendentes.
- Filtro "Divergências CNPJ": situação diferente de ativa, erro de consulta ou endereço divergente do principal cadastrado (`divergenciaCnpj` em `src/lib/consulta-cnpj.ts`).
- Verificado: 23 testes, tsgo limpo, Playwright (selos automáticos + filtro), sincronização gravando "Ativa" no banco.

## Recebidos da Central NFS-e (23/10/2026)
- [x] Receptor, validação estrita, anexação transacional, proteção de grupos, tela "Recebidos da Central", 13 testes.
- [x] Validação independente do navegador no servidor, fila automática, 9 testes do servidor + vínculo testado em transação desfeita.
- [x] (Mayara) Arquivo do relatório de pendentes: já atendido; chave mantida no servidor.
- [ ] Homologação com a Central e liberação da anexação automática (aguarda o usuário).

## Conexão com Git (23/10/2026)
- [ ] Conectar o projeto ao Git pelo usuário em Configurações do projeto → Git. O Lovable sempre cria um repositório privado novo e não vincula um existente. Bloqueado: exige permissão de proprietário/admin do espaço de trabalho; a tela mostrou "No connections available".
- [ ] Depois de conectado: levar o histórico do repositório atual (github.com/ateotonio15/sistemaintegradodegestoanaltica) para dentro do repositório novo por merge, preservando o trabalho da Central de NFS-e e as alterações da agenda.
- [x] Conferir antes de conectar: `.env` do projeto contém apenas dados públicos do backend; chave da Samel não está no arquivo nem no código do navegador.

## Revisão Central → SIGA (23/10) e teste Lopes
- [x] Valor fiscal bruto obrigatório e conciliado com descritivo e faturamento.
- [x] Retroativos na seleção de validação; cache por chave forte; sugestão não resolve ambiguidade.
- [x] Homologação separada da produção na deduplicação; reenvio devolve canônico.
- [x] Fila com próxima tentativa e reserva; consultas filtradas/paginadas; barreira final completa no banco.
- [x] Verificação automática do pacote do validador. 24 testes do servidor + 15 de regras aprovados.
- [ ] Correções do lado da Central (resposta HTTP, envio pelo servidor a partir do XML): fora deste projeto.
- [x] Identidade fiscal lida do PDF (chave, número, prestador, tomador, emissão) e regra de nova versão de PDF; 36 testes do servidor.
- [ ] Validar a leitura da identidade num PDF real da Central: depende de uma entrega real em homologação.
- [ ] Homologação com a Distribuidora Lopes: movimentação 2026-10 é a única em “Faturado”, mas tem taxa de adesão (R$ 1.024,39), que o SIGA não lê na nota → seria inconclusiva; depende de decisão sobre essa categoria.

## Editar Movimentação — reorganização visual — 30/10
- [x] Janela dividida em 4 seções numeradas (1 Dados principais, 2 Datas e responsável, 3 Observações, 4 Anexos e fechamento); observações anteriores em leitura com "Nova observação" separada; anexos em bloco independente com contagem e botões; rodapé fixo com Cancelar/Salvar. Sem mudança de regras, campos, integrações ou salvamento. Build OK e janela conferida no navegador com as 4 seções renderizadas.
- [x] Layout interno dos campos: grade em pares, campos mais baixos (h-9), rótulos discretos, campos travados com visual de consulta (borda tracejada/fundo apagado), datas alinhadas. Seções Observações e Anexos refinadas: "Histórico de observações" + "Nova observação" separados; anexos com título "Anexos (N)", botões secundários em linha (Importar arquivos / Preparar fechamento / Anexar manualmente) e cards compactos com origem ("Importado automaticamente"/"Anexado manualmente"), tipo, tamanho e ações. Build OK e janela conferida no navegador.

## Importar do Repositório para executivo externo — 30/10
- [x] Perfil executivo_externo abre a janela "Editar Movimentação" em modo somente leitura (campos travados, sem Salvar, rodapé "Fechar") com apenas o botão "Importar do Repositório" ativo na seção Anexos; sem "Anexar manualmente", "Preparar fechamento" nem exclusão de anexos.
- [x] Backend: policies de leitura/inserção em anexos_movimentacao e no bucket anexos-movimentacoes, e RPC registrar_documento_fechamento + função preparar-documento-fechamento aceitam executivo_externo. Verificado com simulação real de RLS (transação desfeita) e no navegador com perfil simulado.

## Indicadores do Financeiro
- [x] Retirar o cartão "Fora do prazo" e exibir "Em faturamento" e "Faturado" (contratos distintos, não linhas). 3 testes novos aprovados, build OK; sessão autenticada conferiu os 7 cartões na largura real (1890) e em 1440/1280/1024/768 sem rótulos cortados.

## Padrão visual do SIGA — telas com o topo da tela de entrada
- [x] "Movimentações": etiqueta verde "Fechamento mensal", traço verde na descrição, botões que quebram linha, cards de período com hover, cabeçalho de tabela suave.
- [x] "Financeiro": etiqueta verde "Financeiro" acima de "Faturamento" e traço verde no total de registros.
- [x] "Reajustes": etiqueta verde "Contratos", traço verde na descrição e botões que quebram linha em telas menores.
- [x] "Demandas": etiqueta verde "Reclamações", traço verde na descrição, contagem de registros na mesma linha e cabeçalho de tabela em verde suave. Conferido na prévia com sessão real (1000 registros, sem erros novos).
- [ ] Dashboard, janelas abertas, telas vazias e revisão do modo escuro.

## Padronização dos calendários
- [x] Mesmo calendário mensal e programação do dia em Plantões, Palestras, Sinais Vitais, Preventivo, PSA e Ações de Coleta; consultas e regras preservadas.
- [x] Sessão autenticada conferiu programação real nas seis telas, sem erros; programação abaixo em telas pequenas.

## Barra de rolagem horizontal fixa — 26/11
- [x] "Empresas": barra flutuante na base da janela enquanto a tabela longa está sendo lida, sem precisar descer até a última linha; some quando o cursor nativo já está alcançável. Conferido no navegador (890×626): barra visível, tabela movida pelo arraste da barra (0 → 958) e sem estouro lateral do cabeçalho.
- [x] Mesma barra ligada em Plantões, Recebidos Central e Mailing de Brindes, reutilizando o componente que já existia em Demandas/Agenda Cirúrgica. Conferido no navegador com sessão: barra visível onde o cursor nativo estava fora da tela, invisível onde ele já alcançava, sem erros de console.

## Cards da tela inicial — 26/11
- [x] "Uber Corporativo" e "Produção de Guias" escondidos para o login izabelle.santos, mantendo os demais cards do perfil Executivo. Regra em `negarUsuarios` por seção (admin sempre vê). Páginas continuam acessíveis por endereço direto, conforme confirmado.
- [x] 4 testes aprovados e conferido no navegador com conta de teste Executivo: com o login na lista, os dois cards somem e Demandas/Plantões permanecem; sem o login, os dois aparecem.

## Pedidos de 04/12 — anexos e PSA
- [x] Anexos compactos com data e autoria; contrato 2552 conferido com dois arquivos reais, sem gravações e sem erros na tela.
- [x] PSA permite selecionar 2027 mantendo novembro/dezembro; feriados nacionais de novembro, municipal de dezembro e lista anual de Manaus/AM conferidos. Cinco testes aprovados; somente prévia, sem publicação.

## Revisão de segurança (13/12/2026)
- [x] Sete alertas selecionados corrigidos (texto editado do relatório, link temporário do fechamento, arquivamento de administradoras, primeira competência, agenda cirúrgica, total de atendidos, processos de contrato).
- [ ] Conferir nas telas, com cada perfil: "Enviar fechamento ao Financeiro" (Administradoras) guardando no Repositório de Envios e "Preparar fechamento" abrindo os documentos.

## Comparação entre meses — 14/12
- [x] "Comparar meses" por contrato na janela "Quantidade de movimentações" (dois meses anteriores → mês escolhido), somente leitura.
