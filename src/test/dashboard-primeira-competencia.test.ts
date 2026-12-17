// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

const empresaId = "c126d472-e57e-4b44-99ed-75edc0457fe6";
let db: PGlite;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS
      $$ SELECT nullif(current_setting('test.user_id', true), '')::uuid $$;
    CREATE TABLE public.empresas(id uuid, nome text, tipo_movimentacao text,
      responsavel_contrato text, responsavel_user_id uuid, tipo_contrato text,
      primeira_competencia_financeira text, status_implantacao text,
      status_empresa text, data_rescisao date, contrato_suspenso boolean);
    CREATE TABLE public.movimentacoes(id uuid, empresa_id uuid, mes_referencia text,
      periodo text, data_envio_empresa date, data_envio_financeiro date);
    SET test.user_id = '${empresaId}';
    INSERT INTO public.empresas VALUES ('${empresaId}', 'CARTORIO 3 OFICIO DO REG DE IMOVEIS',
      'Diária', 'Vivian Lohana', null, 'EMPRESARIAL', '2026-11', 'ativo', 'Ativa', null, false);
    INSERT INTO public.movimentacoes VALUES
      ('8396611f-0449-424a-936d-49eceacb573b','${empresaId}','2026-10','01-05',null,null),
      ('55396822-23ae-4a6c-8522-671edf6b2257','${empresaId}','2026-11','01-05',null,null);
  `);
  await db.exec(readFileSync("drizzle/migrations/0067_dashboard_respeitar_primeira_competencia.sql", "utf8"));
  await db.exec(readFileSync("drizzle/migrations/0129_dashboard_incluir_contratos_suspensos.sql", "utf8"));
}, 30000);

afterAll(async () => { await db.close(); });

describe("Dashboard Geral — contrato 2548 implantado em 10/10 após corte 05", () => {
  it("não conta a movimentação de outubro, mesmo com contrato ativo", async () => {
    expect((await db.query("SELECT * FROM dashboard_movimentacoes('2026-10', '2026-10')")).rows).toEqual([]);
  });

  it("conta novembro e exclui outubro também na série mensal", async () => {
    expect((await db.query("SELECT mes_referencia, periodo FROM dashboard_movimentacoes('2026-10', null)")).rows)
      .toEqual([{ mes_referencia: "2026-11", periodo: "01-05" }]);
  });

  it("preserva os dois registros originais", async () => {
    expect((await db.query<{ total: number }>("SELECT count(*)::int AS total FROM movimentacoes")).rows[0]?.total).toBe(2);
  });

  it("mantém a exigência de sessão autenticada", async () => {
    await db.exec("SET test.user_id = ''");
    expect((await db.query("SELECT * FROM dashboard_movimentacoes('2026-11', '2026-11')")).rows).toEqual([]);
    await db.exec(`SET test.user_id = '${empresaId}'`);
  });

  it("inclui suspensos ativos nos totais sem inventar datas de envio", async () => {
    await db.exec(`UPDATE empresas SET contrato_suspenso = true WHERE id = '${empresaId}'`);
    try {
      expect((await db.query("SELECT mes_referencia, data_envio_empresa, data_envio_financeiro FROM dashboard_movimentacoes('2026-11', '2026-11')")).rows)
        .toEqual([{ mes_referencia: "2026-11", data_envio_empresa: null, data_envio_financeiro: null }]);
    } finally {
      await db.exec(`UPDATE empresas SET contrato_suspenso = false WHERE id = '${empresaId}'`);
    }
  });

  it("exclui o desligado no mês da rescisão preservando o histórico anterior", async () => {
    await db.exec(`UPDATE empresas SET status_empresa = 'Inativa', data_rescisao = '2026-12-03', contrato_suspenso = true WHERE id = '${empresaId}';
      INSERT INTO movimentacoes VALUES ('6a8b3526-48fd-4e50-a216-f4e3bd605d49','${empresaId}','2026-12','01-05',null,null)`);
    try {
      expect((await db.query("SELECT * FROM dashboard_movimentacoes('2026-12', '2026-12')")).rows).toEqual([]);
      expect((await db.query("SELECT mes_referencia FROM dashboard_movimentacoes('2026-11', '2026-11')")).rows)
        .toEqual([{ mes_referencia: "2026-11" }]);
    } finally {
      await db.exec(`DELETE FROM movimentacoes WHERE id = '6a8b3526-48fd-4e50-a216-f4e3bd605d49';
        UPDATE empresas SET status_empresa = 'Ativa', data_rescisao = null, contrato_suspenso = false WHERE id = '${empresaId}'`);
    }
  });
});