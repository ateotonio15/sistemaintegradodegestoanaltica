// @vitest-environment node
import { beforeAll, afterAll, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite();
const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
beforeAll(async () => {
  await db.exec(`
    CREATE ROLE authenticated; CREATE ROLE anon;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT NULLIF(current_setting('test.uid',true),'')::uuid $$;
    CREATE TABLE profiles(user_id uuid, display_name text, username text);
    CREATE TABLE user_roles(user_id uuid, role text);
    CREATE TABLE empresa_usuarios(user_id uuid, papel text);
    CREATE TABLE corretora_usuarios(user_id uuid);
    INSERT INTO profiles VALUES ('${uid(1)}','Cadastro','cadastro'),('${uid(2)}','Empresa','empresa'),('${uid(3)}','Corretora','corretora'),('${uid(4)}','Executiva','executiva');
    INSERT INTO user_roles VALUES ('${uid(1)}','comum'),('${uid(2)}','comum'),('${uid(3)}','comum'),('${uid(4)}','executivo');
    INSERT INTO empresa_usuarios VALUES ('${uid(1)}','colaborador'),('${uid(2)}','admin_empresa');
    INSERT INTO corretora_usuarios VALUES ('${uid(3)}');
  `);
  await db.exec(readFileSync("drizzle/migrations/0160_responsaveis_cadastro_internos.sql", "utf8"));
}, 30000);
afterAll(async () => { await db.close(); });
it("oferece somente Cadastro interno, não empresa, corretora nem executiva", async () => {
  await db.query("SELECT set_config('test.uid',$1,false)", [uid(1)]);
  expect((await db.query("SELECT * FROM listar_responsaveis_cadastro()")).rows).toEqual([{ user_id: uid(1), display_name: "Cadastro", username: "cadastro" }]);
});
it("não expõe a lista a acessos externos nem sem usuário", async () => {
  for (const caller of [uid(2), uid(3), ""]) {
    await db.query("SELECT set_config('test.uid',$1,false)", [caller]);
    expect((await db.query("SELECT * FROM listar_responsaveis_cadastro()")).rows).toEqual([]);
  }
});