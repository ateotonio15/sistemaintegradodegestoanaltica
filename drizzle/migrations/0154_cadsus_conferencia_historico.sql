ALTER TABLE public.cpf_validacoes
  ADD COLUMN IF NOT EXISTS cns_anterior text,
  ADD COLUMN IF NOT EXISTS cns_encontrado text,
  ADD COLUMN IF NOT EXISTS resultado text;
COMMENT ON TABLE public.cpf_validacoes IS 'Histórico da Conferência CADSUS (CPF + nascimento) da Etapa 5: quem conferiu, quando, origem, CNS anterior, CNS encontrado e resultado. Sem credenciais.';
COMMENT ON COLUMN public.cpf_validacoes.situacao IS 'DEPRECATED: substituída por resultado';