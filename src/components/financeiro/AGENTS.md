- Financeiro performance: the table virtualizes long lists with a window virtualizer over all filtered rows (spacer rows, memoized rows, stable action refs) and the page pauses continuous Christmas animations via a root class only while mounted; both are toggled in `src/lib/financeiro-desempenho.ts` (constants or per-browser localStorage rollback), so no shared component changes are needed.

- Manual customer reports invoke the authenticated generator by source attachment ID; current saved company billing type controls eligibility, and generated client reports count for billing status and are analyzed via `analisarRelatorioCliente` (new model), replacing their source attachment through `selecionarAnexosAnalise` to avoid double counting.

- Retroactive charge attachments validate extensions and derive storage MIME through `cobranca-anexos.ts`; retain the existing retroativo origin and charge linkage so adding Excel does not change permissions or billing status.
