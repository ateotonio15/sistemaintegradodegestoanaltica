// @vitest-environment node
import { it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { analisarExcelFinanceiroPorCnpj } from '../lib/excel-analysis-utils';
const f = '/mnt/user-uploads/projects/c8c4a1b8-02b1-4db6-a011-44358b0a85dd/FATURAMENTO_STANFLEX_MATERIAIS_-_DEZEMBRO2026_2.xlsx';
it.skipIf(!existsSync(f))('analisa o novo modelo STANFLEX', async () => {
  const b = readFileSync(f); const [r] = await analisarExcelFinanceiroPorCnpj(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
  expect(r.cnpj).toBe('29378574000180');
  expect(r.enfermaria).toEqual({ beneficiarios: 36, mensalidade: 259.85, total: 9354.6 });
  expect(r.apartamento).toEqual({ beneficiarios: 1, mensalidade: 363.79, total: 363.79 });
  expect(r.totalDeclaradoExcel).toBe(9718.39);
});
