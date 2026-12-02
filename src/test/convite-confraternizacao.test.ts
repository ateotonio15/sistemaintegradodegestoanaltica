import { describe,it,expect } from 'vitest';
import { chaveSessaoConvite,conviteFechadoNaSessao,fecharConviteNaSessao } from '@/lib/convite-confraternizacao';
describe('convite por sessão',()=>{
 it('permanece fechado ao navegar durante a mesma sessão',()=>{sessionStorage.clear();const key=chaveSessaoConvite('colaborador','2026-12-02T14:00:00');expect(conviteFechadoNaSessao(sessionStorage,key)).toBe(false);fecharConviteNaSessao(sessionStorage,key);expect(conviteFechadoNaSessao(sessionStorage,chaveSessaoConvite('colaborador','2026-12-02T14:00:00'))).toBe(true);});
 it('reaparece em nova sessão e não fecha para outro colaborador',()=>{sessionStorage.clear();fecharConviteNaSessao(sessionStorage,chaveSessaoConvite('colaborador','sessao1'));expect(conviteFechadoNaSessao(sessionStorage,chaveSessaoConvite('colaborador','sessao2'))).toBe(false);expect(conviteFechadoNaSessao(sessionStorage,chaveSessaoConvite('outro','sessao1'))).toBe(false);});
});