# Estudo técnico: otimização da tabela do Financeiro (somente análise)

Nenhuma alteração definitiva será feita. Todos os cenários serão simulados em ambiente de teste temporário no navegador e descartados ao final.

## 1. Análise de impacto

- Mapear onde a tabela do Financeiro é usada (hoje: tela Financeiro e diálogo "Gerar histórico" fazem referência a ela) e quais peças são compartilhadas com outros setores (componentes de tabela, enfeites natalinos, layout geral).
- Identificar quais animações natalinas são globais (neve, luzinhas, trenó, elfo) e quais são exclusivas do Financeiro.
- Verificar se cada otimização pode ser isolada só no Financeiro e listar riscos.

## 2. Cenários testados

1. Atual (referência).
2. Sem animações contínuas do Natal, mantendo os enfeites parados — apenas na tela Financeiro.
3. Tabela exibindo só as linhas próximas da área visível.
4. Combinação de 2 e 3.

## 3. Medições (mesmas condições: mesma conta de teste, mesmos 350 registros reais, mesma janela, 3 repetições)

Nós na tela, CPU parado, CPU interagindo, memória, rolagem horizontal e vertical, tempo para exibir a tabela, quadros por segundo e ganho percentual.

## 4. Funcionalidades conferidas em cada cenário

Busca, filtros, ordenação, exportação (todos os registros), edição, seleção, anexos, avisos, permissões, linhas expandidas, atualização de dados e barra horizontal fixa.

## 5. Regressão nos outros setores

Movimentações, Empresas, Home e Dashboard: confirmar que enfeites, animações e telas continuam idênticos.

## 6. Entrega

Relatório em PDF com tabela comparativa, benefícios, riscos, resultados da regressão, viabilidade de isolar no Financeiro e recomendação. Implementação só após sua autorização.

## Detalhes técnicos

- Simulações via Playwright + CDP (Performance.getMetrics, tracing, FPS) injetando CSS/scripts apenas na sessão de teste; nenhum arquivo do projeto é alterado.
- Virtualização simulada ocultando linhas fora da janela (equivalente a @tanstack/react-virtual) para estimar ganho; riscos avaliados: linhas expandidas com altura variável, cabeçalho fixo, busca do navegador (Ctrl+F) não encontra linhas não exibidas, impressão.
- Conta de teste temporária com permissão removida ao final.

O plano está aprovado conceitualmente. Antes de iniciar o estudo, gostaria de acrescentar os seguintes requisitos:

- Garanta que a simulação da virtualização seja representativa de uma implementação real, incluindo a redução efetiva da quantidade de nós DOM.
- Caso a simulação tenha limitações técnicas, informe-as no relatório e diferencie os resultados medidos das estimativas.
- Realize os testes funcionais sem modificar registros reais ou processos operacionais em produção.
- Verifique também o comportamento do diálogo "Gerar histórico", considerando sua dependência da tabela do Financeiro.
- Confirme que nenhuma alteração aplicada ao Financeiro poderá interferir nas funcionalidades ou nos processos dos demais setores.
- Mantenha a implementação definitiva condicionada à minha aprovação após a apresentação do relatório comparativo.