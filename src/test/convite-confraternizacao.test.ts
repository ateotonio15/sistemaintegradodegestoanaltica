import { describe,it,expect } from 'vitest';
import { chaveSessaoConvite,conviteFechadoNaSessao,fecharConviteNaSessao,tempoAteEntradaConvite } from '@/lib/convite-confraternizacao';
describe('entrada horária do elfo',()=>{
 it('entra inicialmente e repete somente depois de uma hora',()=>{
  const inicio=1_000;
  expect(tempoAteEntradaConvite(null,inicio)).toBe(0);
  expect(tempoAteEntradaConvite(inicio,inicio)).toBe(3_600_000);
  expect(tempoAteEntradaConvite(inicio,inicio+3_599_999)).toBe(1);
  expect(tempoAteEntradaConvite(inicio,inicio+3_600_000)).toBe(0);
 });
 it('retoma uma entrada atrasada sem acumular repetições',()=>{
  expect(tempoAteEntradaConvite(1_000,1_000+7_200_000)).toBe(0);
 });
});
describe('convite por sessão',()=>{
 it('permanece fechado ao navegar durante a mesma sessão',()=>{sessionStorage.clear();const key=chaveSessaoConvite('colaborador','2026-12-02T14:00:00');expect(conviteFechadoNaSessao(sessionStorage,key)).toBe(false);fecharConviteNaSessao(sessionStorage,key);expect(conviteFechadoNaSessao(sessionStorage,chaveSessaoConvite('colaborador','2026-12-02T14:00:00'))).toBe(true);});
 it('reaparece em nova sessão e não fecha para outro colaborador',()=>{sessionStorage.clear();fecharConviteNaSessao(sessionStorage,chaveSessaoConvite('colaborador','sessao1'));expect(conviteFechadoNaSessao(sessionStorage,chaveSessaoConvite('colaborador','sessao2'))).toBe(false);expect(conviteFechadoNaSessao(sessionStorage,chaveSessaoConvite('outro','sessao1'))).toBe(false);});
});