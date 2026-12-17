import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sql = readFileSync("drizzle/migrations/0146_portal_manual_leitura.sql", "utf8");
const policies = sql.split(";").filter(s => s.includes("CREATE POLICY"));

describe("leitura do manual do Portal pelo navegador", () => {
  it("abre o manual para Administrador, Cadastro e Administradoras", () => {
    expect(policies).toHaveLength(1);
    const policy = policies[0];
    expect(policy).toContain("FOR SELECT");
    expect(policy).toContain("TO authenticated");
    expect(policy).toContain("bucket_id = 'manual-portal'");
    for (const role of ["admin", "comum", "administradoras"]) {
      expect(policy).toContain(`has_role(auth.uid(), '${role}')`);
    }
  });

  it("não deixa trocar nem apagar o manual pelo navegador", () => {
    const policy = policies[0];
    for (const command of ["INSERT", "UPDATE", "DELETE"]) {
      expect(policy).not.toContain(`FOR ${command}`);
    }
    expect(policy).not.toMatch(/TO\s+(anon|public)\b/i);
  });
});
