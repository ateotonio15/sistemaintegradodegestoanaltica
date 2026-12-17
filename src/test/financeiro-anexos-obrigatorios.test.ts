// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

describe('data "Financeiro" exige anexos da própria movimentação', () => {
  const db = new PGlite();
  beforeAll(async () => {
    await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated;
      CREATE TABLE movimentacoes(id text PRIMARY KEY, empresa_id text, data_envio_financeiro date, observacoes text);
      CREATE TABLE anexos_movimentacao(movimentacao_id text, empresa_id text, storage_path text);
      INSERT INTO movimentacoes VALUES ('sem','A',NULL,NULL),('com','B',NULL,NULL),('antigo','C','2026-12-02',NULL);
      INSERT INTO anexos_movimentacao VALUES ('com','B','B/com/relatorio.pdf');`);
    await db.exec(readFileSync(new URL('../../drizzle/migrations/0133_financeiro_exige_anexos_movimentacao.sql', import.meta.url), 'utf8'));
  });
  afterAll(async () => { await db.close(); });
  it('recusa preencher 03/12/2026 sem anexos', async () => {
    await expect(db.exec("UPDATE movimentacoes SET data_envio_financeiro='2026-12-03' WHERE id='sem'")).rejects.toThrow(/Anexe os relatórios/);
    expect((await db.query("SELECT data_envio_financeiro FROM movimentacoes WHERE id='sem'")).rows).toEqual([{ data_envio_financeiro: null }]);
  });
  it('recusa criar movimentação já fechada sem anexos', async () => {
    await expect(db.exec("INSERT INTO movimentacoes VALUES ('nova','A','2026-12-03',NULL)")).rejects.toThrow(/Anexe os relatórios/);
  });
  it('aceita a data depois de anexar no próprio contrato', async () => {
    await db.exec("UPDATE movimentacoes SET data_envio_financeiro='2026-12-03' WHERE id='com'");
    expect((await db.query("SELECT data_envio_financeiro::text AS data FROM movimentacoes WHERE id='com'")).rows).toEqual([{ data: '2026-12-03' }]);
  });
  it('anexos de outra empresa não liberam a data', async () => {
    await db.exec("INSERT INTO anexos_movimentacao VALUES ('sem','B','B/sem/relatorio.pdf')");
    await expect(db.exec("UPDATE movimentacoes SET data_envio_financeiro='2026-12-03' WHERE id='sem'")).rejects.toThrow(/Anexe os relatórios/);
  });
  it('fechamento em grupo é recusado integralmente quando um membro está sem anexos', async () => {
    await expect(db.exec("UPDATE movimentacoes SET data_envio_financeiro='2026-12-04' WHERE id IN ('com','sem')")).rejects.toThrow(/Anexe os relatórios/);
    expect((await db.query("SELECT data_envio_financeiro::text AS data FROM movimentacoes WHERE id='com'")).rows).toEqual([{ data: '2026-12-03' }]);
  });
  it('preserva fechamento antigo e permite salvar outros campos sem anexos', async () => {
    await db.exec("UPDATE movimentacoes SET observacoes='preservado', data_envio_financeiro='2026-12-02' WHERE id='antigo'");
    expect((await db.query("SELECT data_envio_financeiro::text AS data FROM movimentacoes WHERE id='antigo'")).rows).toEqual([{ data: '2026-12-02' }]);
  });
  it('continua permitindo limpar a data', async () => {
    await db.exec("UPDATE movimentacoes SET data_envio_financeiro=NULL WHERE id='antigo'");
    expect((await db.query("SELECT data_envio_financeiro FROM movimentacoes WHERE id='antigo'")).rows).toEqual([{ data_envio_financeiro: null }]);
  });
});