import { describe, it, expect } from "vitest";
import { papelGrupoRelatorio, contratosAnexosDoGrupo } from "@/lib/relatorio-grupo";

describe("envio de relatórios por grupo", () => {
  it("contrato principal envia o e-mail do grupo", () => {
    expect(papelGrupoRelatorio("a", { principal_empresa_id: "a" })).toBe("principal");
  });
  it("demais contratos do grupo não enviam e-mail próprio", () => {
    expect(papelGrupoRelatorio("b", { principal_empresa_id: "a" })).toBe("membro");
  });
  it("grupo sem principal definido mantém o envio individual", () => {
    expect(papelGrupoRelatorio("b", { principal_empresa_id: null })).toBe("sem_grupo");
  });
  it("nenhum contrato do grupo sem principal exige fechamento ou replicação dos demais", () => {
    const grupo = { principal_empresa_id: null };
    for (const empresa of ["fieam", "iel", "senai", "sesi"]) {
      expect(papelGrupoRelatorio(empresa, grupo) === "principal").toBe(false);
    }
  });
  it("somente o principal definido exige conferência e replica o fechamento do grupo", () => {
    const grupo = { principal_empresa_id: "iel" };
    expect(papelGrupoRelatorio("iel", grupo) === "principal").toBe(true);
    expect(papelGrupoRelatorio("fieam", grupo) === "principal").toBe(false);
  });
  it("anexos do grupo excluem o principal e repetidos", () => {
    expect(contratosAnexosDoGrupo("2192", [{ contrato: "2192" }, { contrato: "2500" }, { contrato: "147" }, { contrato: "2500" }])).toEqual([147, 2500]);
  });
});
