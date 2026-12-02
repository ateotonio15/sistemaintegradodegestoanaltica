import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ConviteConfraternizacao } from '@/components/ConviteConfraternizacao';

const auth = vi.hoisted(() => ({ role: 'comum' as string | null }));

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    user: { id: 'teste-elfo', last_sign_in_at: 'sessao' },
    role: auth.role,
    isCorretora: false,
    isAdminEmpresa: false,
  }),
}));

const CENA = () => document.querySelector('aside[aria-label="Convite de confraternização"]');

describe('convite pelo saco de presentes', () => {
  beforeEach(() => {
    sessionStorage.clear();
    auth.role = 'comum';
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
  });
  afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('abre o convite, recolhe o trenó e retorna na próxima hora, sem botão de fechar', () => {
    render(<MemoryRouter><ConviteConfraternizacao /></MemoryRouter>);
    expect(screen.queryByRole('button', { name: 'Fechar convite nesta sessão' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Abrir convite da Confraternização de Final de Ano' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    act(() => vi.advanceTimersByTime(4100));
    expect(CENA()).toBeNull();
    act(() => vi.advanceTimersByTime(3_600_000 - 4100));
    expect(CENA()).toBeTruthy();
  });

  it('mostra o elfo apenas para Executivo, Executivo externo e Cadastro', () => {
    for (const role of ['executivo', 'executivo_externo', 'comum']) {
      auth.role = role;
      const { unmount } = render(<MemoryRouter><ConviteConfraternizacao /></MemoryRouter>);
      expect(CENA()).toBeTruthy();
      unmount();
    }
  });

  it('esconde o elfo para os demais perfis', () => {
    for (const role of ['admin', 'financeiro', 'enfermeira', 'tec_enfermagem', 'visualizacao', 'diretora', 'vendas', 'administradoras', 'admin_interno', null]) {
      auth.role = role;
      const { unmount } = render(<MemoryRouter><ConviteConfraternizacao /></MemoryRouter>);
      expect(CENA()).toBeNull();
      unmount();
    }
  });
});
