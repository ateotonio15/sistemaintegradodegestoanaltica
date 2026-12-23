import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { assinar, sha256hex } from "../_shared/robo-faturamento.ts";
import { codificarCursor, criarHandler, decodificarCursor, serializarEmpresa } from "./index.ts";

const SEGREDO = "segredo-de-teste";
Deno.env.set("ROBO_FATURAMENTO_SECRET", SEGREDO);

const CHAVES = [
  "codigo_contrato", "cnpj", "razao_social", "tipo_financeiro", "tem_coparticipacao",
  "contrato_faixa_etaria", "faixas_etarias", "periodo_especifico_cobranca", "periodo_cobranca_inicio",
  "status_empresa", "contrato_suspenso", "data_rescisao", "nao_reajustado", "isento_reajuste",
  "config_financeira_confirmada",
];

function empresa(id: string, codigo: string, extras: Record<string, unknown> = {}) {
  return {
    id,
    codigo_contrato: codigo,
    cnpj: "04.443.909/0001-75",
    razao_social: "Empresa teste",
    tipo_financeiro: "NÃO-PRORATA",
    tem_coparticipacao: false,
    contrato_faixa_etaria: false,
    faixas_etarias: null,
    periodo_especifico_cobranca: false,
    periodo_cobranca_inicio: null,
    status_empresa: "Ativa",
    contrato_suspenso: false,
    data_rescisao: null,
    nao_reajustado: false,
    isento_reajuste: false,
    config_financeira_confirmada: true,
    ...extras,
  };
}

// deno-lint-ignore no-explicit-any
function clienteFake(linhas: any[]) {
  const estado = { select: "", gt: null as string | null, eq: null as string | null, limite: null as number | null };
  const client = {
    from(tabela: string) {
      assertEquals(tabela, "empresas");
      // deno-lint-ignore no-explicit-any
      const builder: any = {
        select(campos: string) { estado.select = campos; return builder; },
        order(campo: string) { assertEquals(campo, "id"); return builder; },
        eq(campo: string, valor: string) { assertEquals(campo, "codigo_contrato"); estado.eq = valor; return builder; },
        gt(campo: string, valor: string) { assertEquals(campo, "id"); estado.gt = valor; return builder; },
        limit(valor: number) { estado.limite = valor; return builder; },
        then(resolve: (valor: unknown) => unknown, reject?: (erro: unknown) => unknown) {
          let resultado = [...linhas].sort((a, b) => a.id.localeCompare(b.id));
          if (estado.eq !== null) resultado = resultado.filter((linha) => linha.codigo_contrato === estado.eq);
          const afterId = estado.gt;
          if (afterId !== null) resultado = resultado.filter((linha) => linha.id > afterId);
          if (estado.limite !== null) resultado = resultado.slice(0, estado.limite);
          return Promise.resolve({ data: resultado, error: null }).then(resolve, reject);
        },
      };
      return builder;
    },
  };
  return { provider: () => client, estado };
}

async function chamada(query: string, linhas: ReturnType<typeof empresa>[]) {
  const fake = clienteFake(linhas);
  const caminho = `/robo-dados-empresa${query}`;
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = await assinar(SEGREDO, timestamp, "GET", caminho, await sha256hex(""));
  const req = new Request(`https://exemplo.local/functions/v1${caminho}`, {
    headers: {
      "X-Siga-Client": "robo-faturamento",
      "X-Siga-Timestamp": timestamp,
      "X-Siga-Signature": signature,
    },
  });
  const response = await criarHandler(fake.provider)(req);
  return { response, body: await response.json(), estado: fake.estado };
}

Deno.test("sem assinatura válida responde 401 sem consultar o banco", async () => {
  const response = await criarHandler(() => { throw new Error("não deveria consultar"); })(
    new Request("https://exemplo.local/functions/v1/robo-dados-empresa"),
  );
  const body = await response.json();
  assertEquals(response.status, 401);
  assertEquals(body.code, "NAO_AUTORIZADO");
});

Deno.test("contrato 2513 devolve período específico e início de 21/08/2026", async () => {
  const linha = empresa("774d2964-acfd-4893-aa09-f82888f9c870", "2513", {
    periodo_especifico_cobranca: true,
    periodo_cobranca_inicio: "2026-08-21",
  });
  const { response, body } = await chamada("?codigo_contrato=2513", [linha]);
  assertEquals(response.status, 200);
  assertEquals(body.data[0].periodo_especifico_cobranca, true);
  assertEquals(body.data[0].periodo_cobranca_inicio, "2026-08-21");
  assertEquals(body.proximo_cursor, null);
});

Deno.test("contrato 2548 devolve período específico e início de 10/10/2026", async () => {
  const linha = empresa("c126d472-e57e-4b44-99ed-75edc0457fe6", "2548", {
    periodo_especifico_cobranca: true,
    periodo_cobranca_inicio: "2026-10-10",
  });
  const { response, body } = await chamada("?codigo_contrato=2548", [linha]);
  assertEquals(response.status, 200);
  assertEquals(body.data[0].periodo_especifico_cobranca, true);
  assertEquals(body.data[0].periodo_cobranca_inicio, "2026-10-10");
});

Deno.test("contrato 2184 preserva NÃO-PRORATA, converte CNPJ e não inventa razão social", async () => {
  const linha = empresa("bce45284-7aec-46f4-b51e-7e80892d228e", "2184", {
    cnpj: "03.966.062/0001-40",
    razao_social: "",
  });
  const { response, body } = await chamada("?codigo_contrato=2184", [linha]);
  assertEquals(response.status, 200);
  assertEquals(body.data[0].tipo_financeiro, "NÃO-PRORATA");
  assertEquals(body.data[0].cnpj, "03966062000140");
  assertEquals(body.data[0].razao_social, null);
  assertEquals(Object.keys(body.data[0]), CHAVES);
});

Deno.test("contrato duplicado devolve todas as empresas", async () => {
  const linhas = [
    empresa("11111111-1111-4111-8111-111111111111", "9000"),
    empresa("22222222-2222-4222-8222-222222222222", "9000"),
  ];
  const { response, body } = await chamada("?codigo_contrato=9000", linhas);
  assertEquals(response.status, 200);
  assertEquals(body.data.length, 2);
  assertEquals(body.data.map((item: { codigo_contrato: string }) => item.codigo_contrato), ["9000", "9000"]);
});

Deno.test("contrato inexistente responde 404 EMPRESA_NAO_ENCONTRADA", async () => {
  const { response, body } = await chamada("?codigo_contrato=nao-existe", []);
  assertEquals(response.status, 404);
  assertEquals(body.code, "EMPRESA_NAO_ENCONTRADA");
});

Deno.test("paginação limita a 200 e o cursor percorre ids sem omitir registros", async () => {
  const linhas = [
    empresa("11111111-1111-4111-8111-111111111111", "1"),
    empresa("22222222-2222-4222-8222-222222222222", "2"),
    empresa("33333333-3333-4333-8333-333333333333", "3"),
  ];
  const primeira = await chamada("?limite=2", linhas);
  assertEquals(primeira.response.status, 200);
  assertEquals(primeira.estado.limite, 3);
  assertEquals(primeira.body.data.length, 2);
  const cursor = primeira.body.proximo_cursor;
  assertEquals(decodificarCursor(cursor), "22222222-2222-4222-8222-222222222222");
  assertEquals(codificarCursor(decodificarCursor(cursor)!), cursor);

  const segunda = await chamada(`?limite=2&cursor=${encodeURIComponent(cursor)}`, linhas);
  assertEquals(segunda.response.status, 200);
  assertEquals(segunda.estado.gt, "22222222-2222-4222-8222-222222222222");
  assertEquals(segunda.body.data.length, 1);
  assertEquals(segunda.body.data[0].codigo_contrato, "3");
  assertEquals(segunda.body.proximo_cursor, null);

  const limiteAlto = await chamada("?limite=201", linhas);
  assertEquals(limiteAlto.response.status, 400);
  assertEquals(limiteAlto.body.code, "PARAMETRO_INVALIDO");
});

Deno.test("serialização mantém false e JSON, e transforma apenas vazios em null", () => {
  const faixas = { enfermaria: [{ ini: 0, fim: 18, centavos: 19000 }] };
  const item = serializarEmpresa(empresa("11111111-1111-4111-8111-111111111111", "1", {
    razao_social: "   ",
    faixas_etarias: faixas,
    tem_coparticipacao: false,
  }));
  assertEquals(item.razao_social, null);
  assertEquals(item.faixas_etarias, faixas);
  assertEquals(item.tem_coparticipacao, false);
});
