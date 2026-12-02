import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ConviteConfraternizacao } from '@/components/ConviteConfraternizacao';

vi.mock('@/hooks/useAuth',()=>({useAuth:()=>({user:{id:'teste-elfo',last_sign_in_at:'sessao'},isCorretora:false,isAdminEmpresa:false})}));
describe('convite pelo saco de presentes',()=>{
 beforeEach(()=>{
  sessionStorage.clear();
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia',()=>({matches:false}));
 });
 afterEach(()=>{cleanup();vi.useRealTimers();vi.unstubAllGlobals();});
 it('abre o convite, recolhe o trenó e retorna na próxima hora, sem botão de fechar',()=>{
  render(<MemoryRouter><ConviteConfraternizacao/></MemoryRouter>);
  expect(screen.queryByRole('button',{name:'Fechar convite nesta sessão'})).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'Abrir convite da Confraternização de Final de Ano'}));
  expect(screen.getByRole('dialog')).toBeTruthy();
  act(()=>vi.advanceTimersByTime(4100));
  expect(document.querySelector('aside[aria-label="Convite de confraternização"]')).toBeNull();
  act(()=>vi.advanceTimersByTime(3_600_000-4100));
  expect(document.querySelector('aside[aria-label="Convite de confraternização"]')).toBeTruthy();
 });
});