import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sql = readFileSync("drizzle/migrations/0145_portal_email_anexos_compartilhados.sql", "utf8");
const policies = sql.split(";").filter(s => s.includes("CREATE POLICY"));
describe("permissões dos anexos compartilhados do Portal", () => {
  for (const role of ["admin", "comum", "administradoras"]) {
    it(`permite consultar, adicionar e remover para ${role}`, () => {
      for (const command of ["SELECT", "INSERT", "DELETE"]) {
        const policy = policies.find(s => s.includes(`FOR ${command}`));
        expect(policy).toBeDefined();
        expect(policy).toContain(`has_role(auth.uid(), '${role}')`);
        expect(policy).toContain("TO authenticated");
        expect(policy).toContain("bucket_id = 'portal-email-anexos'");
      }
    });
  }
  it("não libera anexos para outros perfis nem acesso anônimo", () => {
    expect(policies).toHaveLength(3);
    for (const policy of policies) {
      const roles = [...policy.matchAll(/has_role\(auth.uid\(\), '([^']+)'\)/g)].map(m => m[1]);
      expect(roles.sort()).toEqual(["admin", "administradoras", "comum"]);
      expect(policy).not.toMatch(/TO\s+(anon|public)\b/i);
    }
  });
});
