export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      acoes_preventivas: {
        Row: {
          created_at: string
          created_by: string | null
          created_by_nome: string | null
          data: string
          empresa_id: string
          endereco: string | null
          executiva_nome: string | null
          executiva_user_id: string | null
          horario_fim: string | null
          horario_inicio: string | null
          id: string
          motivo_cancelamento: string | null
          observacao: string | null
          responsavel: string | null
          status: Database["public"]["Enums"]["acao_preventiva_status"]
          tipo: Database["public"]["Enums"]["acao_preventiva_tipo"]
          updated_at: string
          updated_by: string | null
          updated_by_nome: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          created_by_nome?: string | null
          data: string
          empresa_id: string
          endereco?: string | null
          executiva_nome?: string | null
          executiva_user_id?: string | null
          horario_fim?: string | null
          horario_inicio?: string | null
          id?: string
          motivo_cancelamento?: string | null
          observacao?: string | null
          responsavel?: string | null
          status?: Database["public"]["Enums"]["acao_preventiva_status"]
          tipo: Database["public"]["Enums"]["acao_preventiva_tipo"]
          updated_at?: string
          updated_by?: string | null
          updated_by_nome?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          created_by_nome?: string | null
          data?: string
          empresa_id?: string
          endereco?: string | null
          executiva_nome?: string | null
          executiva_user_id?: string | null
          horario_fim?: string | null
          horario_inicio?: string | null
          id?: string
          motivo_cancelamento?: string | null
          observacao?: string | null
          responsavel?: string | null
          status?: Database["public"]["Enums"]["acao_preventiva_status"]
          tipo?: Database["public"]["Enums"]["acao_preventiva_tipo"]
          updated_at?: string
          updated_by?: string | null
          updated_by_nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "acoes_preventivas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      acoes_saude: {
        Row: {
          created_at: string
          created_by: string | null
          data_acao: string
          empresa_id: string
          enfermeira_nome: string | null
          enfermeira_user_id: string | null
          hora_fim: string | null
          hora_inicio: string | null
          id: string
          local: string | null
          observacoes: string | null
          status: Database["public"]["Enums"]["acao_saude_status"]
          tem_bioimpedancia: boolean
          tem_glicemia: boolean
          tem_pa: boolean
          tipo: Database["public"]["Enums"]["acao_saude_tipo"]
          titulo: string | null
          total_atendidos: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          data_acao: string
          empresa_id: string
          enfermeira_nome?: string | null
          enfermeira_user_id?: string | null
          hora_fim?: string | null
          hora_inicio?: string | null
          id?: string
          local?: string | null
          observacoes?: string | null
          status?: Database["public"]["Enums"]["acao_saude_status"]
          tem_bioimpedancia?: boolean
          tem_glicemia?: boolean
          tem_pa?: boolean
          tipo?: Database["public"]["Enums"]["acao_saude_tipo"]
          titulo?: string | null
          total_atendidos?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          data_acao?: string
          empresa_id?: string
          enfermeira_nome?: string | null
          enfermeira_user_id?: string | null
          hora_fim?: string | null
          hora_inicio?: string | null
          id?: string
          local?: string | null
          observacoes?: string | null
          status?: Database["public"]["Enums"]["acao_saude_status"]
          tem_bioimpedancia?: boolean
          tem_glicemia?: boolean
          tem_pa?: boolean
          tipo?: Database["public"]["Enums"]["acao_saude_tipo"]
          titulo?: string | null
          total_atendidos?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "acoes_saude_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      agendamentos_plantao: {
        Row: {
          created_at: string
          criado_por: string | null
          data: string
          editado_por: string | null
          empresa_id: string
          empresa_nome: string
          executiva: string | null
          hora_fim: string
          hora_inicio: string
          id: string
          motivo_cancelamento: string | null
          observacao: string | null
          status: Database["public"]["Enums"]["agendamento_plantao_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criado_por?: string | null
          data: string
          editado_por?: string | null
          empresa_id: string
          empresa_nome: string
          executiva?: string | null
          hora_fim: string
          hora_inicio: string
          id?: string
          motivo_cancelamento?: string | null
          observacao?: string | null
          status?: Database["public"]["Enums"]["agendamento_plantao_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          criado_por?: string | null
          data?: string
          editado_por?: string | null
          empresa_id?: string
          empresa_nome?: string
          executiva?: string | null
          hora_fim?: string
          hora_inicio?: string
          id?: string
          motivo_cancelamento?: string | null
          observacao?: string | null
          status?: Database["public"]["Enums"]["agendamento_plantao_status"]
          updated_at?: string
        }
        Relationships: []
      }
      alertas_financeiro: {
        Row: {
          created_at: string
          data_envio: string
          empresa_id: string
          empresa_nome: string
          enviado_por_nome: string | null
          enviado_por_user_id: string | null
          finalizado_em: string | null
          id: string
          movimentacao_id: string
          status: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_envio?: string
          empresa_id: string
          empresa_nome: string
          enviado_por_nome?: string | null
          enviado_por_user_id?: string | null
          finalizado_em?: string | null
          id?: string
          movimentacao_id: string
          status?: string
          tipo?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          data_envio?: string
          empresa_id?: string
          empresa_nome?: string
          enviado_por_nome?: string | null
          enviado_por_user_id?: string | null
          finalizado_em?: string | null
          id?: string
          movimentacao_id?: string
          status?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: []
      }
      alertas_reajuste: {
        Row: {
          created_at: string
          criado_por_nome: string | null
          criado_por_user_id: string | null
          destinatario_role: string | null
          destinatario_user_id: string | null
          empresa_id: string
          empresa_nome: string
          finalizado_em: string | null
          id: string
          reajuste_id: string
          status: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criado_por_nome?: string | null
          criado_por_user_id?: string | null
          destinatario_role?: string | null
          destinatario_user_id?: string | null
          empresa_id: string
          empresa_nome: string
          finalizado_em?: string | null
          id?: string
          reajuste_id: string
          status?: string
          tipo?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          criado_por_nome?: string | null
          criado_por_user_id?: string | null
          destinatario_role?: string | null
          destinatario_user_id?: string | null
          empresa_id?: string
          empresa_nome?: string
          finalizado_em?: string | null
          id?: string
          reajuste_id?: string
          status?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: []
      }
      anexos_financeiro: {
        Row: {
          bucket: string
          cobranca_retroativa_id: string | null
          compartilhado_grupo: boolean
          competencia_cobranca: string | null
          conteudo_sha256: string | null
          contrato_origem_id: string | null
          created_at: string
          financeiro_movimentacao_id: string
          gerado_em: string | null
          gerado_por_nome: string | null
          grupo_id: string | null
          id: string
          lote: string | null
          mime_type: string | null
          nome_arquivo: string
          origem: string
          relatorio_fonte_id: string | null
          storage_path: string
          tamanho_bytes: number | null
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          bucket?: string
          cobranca_retroativa_id?: string | null
          compartilhado_grupo?: boolean
          competencia_cobranca?: string | null
          conteudo_sha256?: string | null
          contrato_origem_id?: string | null
          created_at?: string
          financeiro_movimentacao_id: string
          gerado_em?: string | null
          gerado_por_nome?: string | null
          grupo_id?: string | null
          id?: string
          lote?: string | null
          mime_type?: string | null
          nome_arquivo: string
          origem?: string
          relatorio_fonte_id?: string | null
          storage_path: string
          tamanho_bytes?: number | null
          uploaded_by?: string | null
        }
        Update: {
          bucket?: string
          cobranca_retroativa_id?: string | null
          compartilhado_grupo?: boolean
          competencia_cobranca?: string | null
          conteudo_sha256?: string | null
          contrato_origem_id?: string | null
          created_at?: string
          financeiro_movimentacao_id?: string
          gerado_em?: string | null
          gerado_por_nome?: string | null
          grupo_id?: string | null
          id?: string
          lote?: string | null
          mime_type?: string | null
          nome_arquivo?: string
          origem?: string
          relatorio_fonte_id?: string | null
          storage_path?: string
          tamanho_bytes?: number | null
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "anexos_financeiro_financeiro_movimentacao_id_fkey"
            columns: ["financeiro_movimentacao_id"]
            isOneToOne: false
            referencedRelation: "financeiro_movimentacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anexos_financeiro_grupo_id_fkey"
            columns: ["grupo_id"]
            isOneToOne: false
            referencedRelation: "grupos_financeiros"
            referencedColumns: ["id"]
          },
        ]
      }
      anexos_movimentacao: {
        Row: {
          created_at: string
          empresa_id: string
          id: string
          mime_type: string | null
          movimentacao_id: string
          nome_arquivo: string
          origem_importacao: string | null
          repositorio_envio_id: string | null
          storage_path: string
          tamanho_bytes: number | null
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          empresa_id: string
          id?: string
          mime_type?: string | null
          movimentacao_id: string
          nome_arquivo: string
          origem_importacao?: string | null
          repositorio_envio_id?: string | null
          storage_path: string
          tamanho_bytes?: number | null
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          empresa_id?: string
          id?: string
          mime_type?: string | null
          movimentacao_id?: string
          nome_arquivo?: string
          origem_importacao?: string | null
          repositorio_envio_id?: string | null
          storage_path?: string
          tamanho_bytes?: number | null
          uploaded_by?: string | null
        }
        Relationships: []
      }
      assinantes: {
        Row: {
          assinatura_path: string | null
          ativo: boolean
          atualizado_em: string
          cargo: string | null
          criado_em: string
          criado_por: string | null
          id: string
          largura_padrao: number
          nome: string
          observacao: string | null
          rubrica_path: string | null
        }
        ComputedFields: never
        Insert: {
          assinatura_path?: string | null
          ativo?: boolean
          atualizado_em?: string
          cargo?: string | null
          criado_em?: string
          criado_por?: string | null
          id?: string
          largura_padrao?: number
          nome: string
          observacao?: string | null
          rubrica_path?: string | null
        }
        Update: {
          assinatura_path?: string | null
          ativo?: boolean
          atualizado_em?: string
          cargo?: string | null
          criado_em?: string
          criado_por?: string | null
          id?: string
          largura_padrao?: number
          nome?: string
          observacao?: string | null
          rubrica_path?: string | null
        }
        Relationships: []
      }
      assinatura_modelos: {
        Row: {
          atualizado_em: string
          criado_em: string
          criado_por: string | null
          desloc_x: number
          desloc_y: number
          id: string
          impressao: string
          largura: number
          margem_inferior: number
          margem_superior: number
          nome: string
          pagina: string
          pos_x: number
          pos_y: number
          referencia: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          criado_em?: string
          criado_por?: string | null
          desloc_x?: number
          desloc_y?: number
          id?: string
          impressao: string
          largura?: number
          margem_inferior?: number
          margem_superior?: number
          nome: string
          pagina?: string
          pos_x: number
          pos_y: number
          referencia?: string | null
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          criado_por?: string | null
          desloc_x?: number
          desloc_y?: number
          id?: string
          impressao?: string
          largura?: number
          margem_inferior?: number
          margem_superior?: number
          nome?: string
          pagina?: string
          pos_x?: number
          pos_y?: number
          referencia?: string | null
        }
        Relationships: []
      }
      assinaturas_processamentos: {
        Row: {
          arquivos: NonNullable<Json>
          assinante_id: string | null
          assinante_nome: string
          criado_em: string
          erro: number
          id: string
          nome_lote: string | null
          reprocessado_em: string | null
          status: string
          sucesso: number
          total: number
          usuario_id: string
          usuario_nome: string | null
        }
        ComputedFields: never
        Insert: {
          arquivos?: NonNullable<Json>
          assinante_id?: string | null
          assinante_nome: string
          criado_em?: string
          erro?: number
          id?: string
          nome_lote?: string | null
          reprocessado_em?: string | null
          status?: string
          sucesso?: number
          total?: number
          usuario_id?: string
          usuario_nome?: string | null
        }
        Update: {
          arquivos?: NonNullable<Json>
          assinante_id?: string | null
          assinante_nome?: string
          criado_em?: string
          erro?: number
          id?: string
          nome_lote?: string | null
          reprocessado_em?: string | null
          status?: string
          sucesso?: number
          total?: number
          usuario_id?: string
          usuario_nome?: string | null
        }
        Relationships: []
      }
      atendimento_classificacao_listas: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          lista: string
          ordem: number
          valor: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          lista: string
          ordem?: number
          valor: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          lista?: string
          ordem?: number
          valor?: string
        }
        Relationships: []
      }
      atendimentos: {
        Row: {
          atualizado_em: string
          criado_em: string
          empresa_id: string
          id: string
          mensagem_original: string
          resumo: string | null
          setor_destino: string
          setor_original: string
          status: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          criado_em?: string
          empresa_id: string
          id?: string
          mensagem_original: string
          resumo?: string | null
          setor_destino: string
          setor_original: string
          status?: string
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          empresa_id?: string
          id?: string
          mensagem_original?: string
          resumo?: string | null
          setor_destino?: string
          setor_original?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "atendimentos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      atendimentos_mensagens: {
        Row: {
          atendimento_id: string
          autor_id: string
          autor_tipo: string
          criado_em: string
          id: string
          lida_em: string | null
          mensagem: string
        }
        ComputedFields: never
        Insert: {
          atendimento_id: string
          autor_id: string
          autor_tipo: string
          criado_em?: string
          id?: string
          lida_em?: string | null
          mensagem: string
        }
        Update: {
          atendimento_id?: string
          autor_id?: string
          autor_tipo?: string
          criado_em?: string
          id?: string
          lida_em?: string | null
          mensagem?: string
        }
        Relationships: [
          {
            foreignKeyName: "atendimentos_mensagens_atendimento_id_fkey"
            columns: ["atendimento_id"]
            isOneToOne: false
            referencedRelation: "atendimentos"
            referencedColumns: ["id"]
          },
        ]
      }
      atendimentos_redirecionamentos: {
        Row: {
          atendimento_id: string
          criado_em: string
          id: string
          observacao: string | null
          redirecionado_por: string
          setor_de: string
          setor_para: string
        }
        ComputedFields: never
        Insert: {
          atendimento_id: string
          criado_em?: string
          id?: string
          observacao?: string | null
          redirecionado_por: string
          setor_de: string
          setor_para: string
        }
        Update: {
          atendimento_id?: string
          criado_em?: string
          id?: string
          observacao?: string | null
          redirecionado_por?: string
          setor_de?: string
          setor_para?: string
        }
        Relationships: [
          {
            foreignKeyName: "atendimentos_redirecionamentos_atendimento_id_fkey"
            columns: ["atendimento_id"]
            isOneToOne: false
            referencedRelation: "atendimentos"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacoes_config: {
        Row: {
          dia_envio: number
          dias_para_lembrete: number
          envio_mensal_ativo: boolean
          formulario_id: string | null
          id: string
          lembrete_ativo: boolean
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          dia_envio?: number
          dias_para_lembrete?: number
          envio_mensal_ativo?: boolean
          formulario_id?: string | null
          id?: string
          lembrete_ativo?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          dia_envio?: number
          dias_para_lembrete?: number
          envio_mensal_ativo?: boolean
          formulario_id?: string | null
          id?: string
          lembrete_ativo?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "avaliacoes_config_formulario_id_fkey"
            columns: ["formulario_id"]
            isOneToOne: false
            referencedRelation: "cs_avaliacao_formularios"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacoes_envios: {
        Row: {
          ativo: boolean
          created_at: string
          data_envio: string
          data_resposta: string | null
          email_destino: string
          empresa_id: string | null
          empresa_nome: string | null
          executiva_nome: string | null
          executiva_user_id: string | null
          fixo: boolean
          formulario_id: string | null
          id: string
          lembrete_enviado_em: string | null
          mes_referencia: string | null
          resposta_id: string | null
          status: string
          tipo: string
          token_unico: string
          unidade: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          data_envio?: string
          data_resposta?: string | null
          email_destino: string
          empresa_id?: string | null
          empresa_nome?: string | null
          executiva_nome?: string | null
          executiva_user_id?: string | null
          fixo?: boolean
          formulario_id?: string | null
          id?: string
          lembrete_enviado_em?: string | null
          mes_referencia?: string | null
          resposta_id?: string | null
          status?: string
          tipo?: string
          token_unico?: string
          unidade?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          data_envio?: string
          data_resposta?: string | null
          email_destino?: string
          empresa_id?: string | null
          empresa_nome?: string | null
          executiva_nome?: string | null
          executiva_user_id?: string | null
          fixo?: boolean
          formulario_id?: string | null
          id?: string
          lembrete_enviado_em?: string | null
          mes_referencia?: string | null
          resposta_id?: string | null
          status?: string
          tipo?: string
          token_unico?: string
          unidade?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "avaliacoes_envios_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacoes_envios_formulario_id_fkey"
            columns: ["formulario_id"]
            isOneToOne: false
            referencedRelation: "cs_avaliacao_formularios"
            referencedColumns: ["id"]
          },
        ]
      }
      bloqueios_calendario: {
        Row: {
          created_at: string
          criado_por: string | null
          data: string
          hora_fim: string | null
          hora_inicio: string | null
          id: string
          motivo: string
          periodo: Database["public"]["Enums"]["bloqueio_periodo"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criado_por?: string | null
          data: string
          hora_fim?: string | null
          hora_inicio?: string | null
          id?: string
          motivo: string
          periodo: Database["public"]["Enums"]["bloqueio_periodo"]
        }
        Update: {
          created_at?: string
          criado_por?: string | null
          data?: string
          hora_fim?: string | null
          hora_inicio?: string | null
          id?: string
          motivo?: string
          periodo?: Database["public"]["Enums"]["bloqueio_periodo"]
        }
        Relationships: []
      }
      boas_festas_envios: {
        Row: {
          ano: number
          cc: string
          destinatarios: string
          empresa_id: string
          enviado_em: string
          erro: string | null
          id: string
          movimentacao_id: string | null
          status: string
          tipo_movimentacao: string | null
        }
        ComputedFields: never
        Insert: {
          ano: number
          cc?: string
          destinatarios?: string
          empresa_id: string
          enviado_em?: string
          erro?: string | null
          id?: string
          movimentacao_id?: string | null
          status?: string
          tipo_movimentacao?: string | null
        }
        Update: {
          ano?: number
          cc?: string
          destinatarios?: string
          empresa_id?: string
          enviado_em?: string
          erro?: string | null
          id?: string
          movimentacao_id?: string | null
          status?: string
          tipo_movimentacao?: string | null
        }
        Relationships: []
      }
      catalogo_corretoras: {
        Row: {
          codigo: number
          nome: string
        }
        ComputedFields: never
        Insert: {
          codigo: number
          nome: string
        }
        Update: {
          codigo?: number
          nome?: string
        }
        Relationships: []
      }
      cobrancas: {
        Row: {
          created_at: string
          created_by: string | null
          data: string
          financeiro_movimentacao_id: string
          id: string
          motivo: string
          observacao: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          data: string
          financeiro_movimentacao_id: string
          id?: string
          motivo: string
          observacao?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          data?: string
          financeiro_movimentacao_id?: string
          id?: string
          motivo?: string
          observacao?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cobrancas_financeiro_movimentacao_id_fkey"
            columns: ["financeiro_movimentacao_id"]
            isOneToOne: false
            referencedRelation: "financeiro_movimentacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      cobrancas_retroativas: {
        Row: {
          competencia: string
          conferencia_status: string | null
          conferido_em: string | null
          confirmado: boolean
          confirmado_em: string | null
          confirmado_origem: string | null
          confirmado_por: string | null
          created_at: string
          created_by: string | null
          descricao: string | null
          empresa_id: string
          financeiro_movimentacao_id: string | null
          id: string
          lote: string | null
          motivo: string | null
          origem_retroativo: string | null
          seq_mensalidade: string | null
          status_calc: string
          tipo: string
          tipo_ajuste: string
          updated_at: string
          valor_centavos: number
          valor_planilha_centavos: number | null
          valor_total_calculado_centavos: number | null
          valor_total_manual_centavos: number | null
        }
        ComputedFields: never
        Insert: {
          competencia: string
          conferencia_status?: string | null
          conferido_em?: string | null
          confirmado?: boolean
          confirmado_em?: string | null
          confirmado_origem?: string | null
          confirmado_por?: string | null
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          empresa_id: string
          financeiro_movimentacao_id?: string | null
          id?: string
          lote?: string | null
          motivo?: string | null
          origem_retroativo?: string | null
          seq_mensalidade?: string | null
          status_calc?: string
          tipo?: string
          tipo_ajuste?: string
          updated_at?: string
          valor_centavos: number
          valor_planilha_centavos?: number | null
          valor_total_calculado_centavos?: number | null
          valor_total_manual_centavos?: number | null
        }
        Update: {
          competencia?: string
          conferencia_status?: string | null
          conferido_em?: string | null
          confirmado?: boolean
          confirmado_em?: string | null
          confirmado_origem?: string | null
          confirmado_por?: string | null
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          empresa_id?: string
          financeiro_movimentacao_id?: string | null
          id?: string
          lote?: string | null
          motivo?: string | null
          origem_retroativo?: string | null
          seq_mensalidade?: string | null
          status_calc?: string
          tipo?: string
          tipo_ajuste?: string
          updated_at?: string
          valor_centavos?: number
          valor_planilha_centavos?: number | null
          valor_total_calculado_centavos?: number | null
          valor_total_manual_centavos?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "cobrancas_retroativas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cobrancas_retroativas_financeiro_movimentacao_id_fkey"
            columns: ["financeiro_movimentacao_id"]
            isOneToOne: false
            referencedRelation: "financeiro_movimentacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      cobrancas_retroativas_itens: {
        Row: {
          alterado_manualmente: boolean
          beneficiario_nome: string
          beneficiario_titular: string | null
          cobranca_retroativa_id: string
          codigo_beneficiario: string | null
          created_at: string
          data_alteracao: string | null
          data_fim: string
          data_inicio: string
          dias_proporcionais: number
          id: string
          matricula: string | null
          mensalidade_centavos: number
          observacao: string | null
          plano_modulo: string
          tipo_beneficiario: string | null
          tipo_lancamento: string
          updated_at: string
          usuario_alteracao_id: string | null
          usuario_alteracao_nome: string | null
          valor_calculado_centavos: number
          valor_final_centavos: number
        }
        ComputedFields: never
        Insert: {
          alterado_manualmente?: boolean
          beneficiario_nome: string
          beneficiario_titular?: string | null
          cobranca_retroativa_id: string
          codigo_beneficiario?: string | null
          created_at?: string
          data_alteracao?: string | null
          data_fim: string
          data_inicio: string
          dias_proporcionais?: number
          id?: string
          matricula?: string | null
          mensalidade_centavos: number
          observacao?: string | null
          plano_modulo: string
          tipo_beneficiario?: string | null
          tipo_lancamento?: string
          updated_at?: string
          usuario_alteracao_id?: string | null
          usuario_alteracao_nome?: string | null
          valor_calculado_centavos?: number
          valor_final_centavos?: number
        }
        Update: {
          alterado_manualmente?: boolean
          beneficiario_nome?: string
          beneficiario_titular?: string | null
          cobranca_retroativa_id?: string
          codigo_beneficiario?: string | null
          created_at?: string
          data_alteracao?: string | null
          data_fim?: string
          data_inicio?: string
          dias_proporcionais?: number
          id?: string
          matricula?: string | null
          mensalidade_centavos?: number
          observacao?: string | null
          plano_modulo?: string
          tipo_beneficiario?: string | null
          tipo_lancamento?: string
          updated_at?: string
          usuario_alteracao_id?: string | null
          usuario_alteracao_nome?: string | null
          valor_calculado_centavos?: number
          valor_final_centavos?: number
        }
        Relationships: [
          {
            foreignKeyName: "cobrancas_retroativas_itens_cobranca_retroativa_id_fkey"
            columns: ["cobranca_retroativa_id"]
            isOneToOne: false
            referencedRelation: "cobrancas_retroativas"
            referencedColumns: ["id"]
          },
        ]
      }
      cobrancas_retroativas_periodos: {
        Row: {
          created_at: string
          data_fim_periodo: string
          data_inicio_periodo: string
          dias_cobrados: number
          dias_mes: number
          id: string
          item_id: string
          mensalidade_centavos: number
          mes_referencia: string
          valor_calculado_centavos: number
          valor_diario_centavos: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_fim_periodo: string
          data_inicio_periodo: string
          dias_cobrados: number
          dias_mes: number
          id?: string
          item_id: string
          mensalidade_centavos: number
          mes_referencia: string
          valor_calculado_centavos: number
          valor_diario_centavos: number
        }
        Update: {
          created_at?: string
          data_fim_periodo?: string
          data_inicio_periodo?: string
          dias_cobrados?: number
          dias_mes?: number
          id?: string
          item_id?: string
          mensalidade_centavos?: number
          mes_referencia?: string
          valor_calculado_centavos?: number
          valor_diario_centavos?: number
        }
        Relationships: [
          {
            foreignKeyName: "cobrancas_retroativas_periodos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "cobrancas_retroativas_itens"
            referencedColumns: ["id"]
          },
        ]
      }
      coleta_agendamentos: {
        Row: {
          acao_preventiva_id: string | null
          created_at: string
          created_by: string | null
          data: string
          data_limite: string | null
          empresa_id: string
          horario_fim: string | null
          horario_inicio: string | null
          id: string
          link_ativo: boolean
          local: string | null
          observacoes: string | null
          responsavel: string | null
          status: string
          token: string
          updated_at: string
          vagas: number | null
        }
        ComputedFields: never
        Insert: {
          acao_preventiva_id?: string | null
          created_at?: string
          created_by?: string | null
          data: string
          data_limite?: string | null
          empresa_id: string
          horario_fim?: string | null
          horario_inicio?: string | null
          id?: string
          link_ativo?: boolean
          local?: string | null
          observacoes?: string | null
          responsavel?: string | null
          status?: string
          token?: string
          updated_at?: string
          vagas?: number | null
        }
        Update: {
          acao_preventiva_id?: string | null
          created_at?: string
          created_by?: string | null
          data?: string
          data_limite?: string | null
          empresa_id?: string
          horario_fim?: string | null
          horario_inicio?: string | null
          id?: string
          link_ativo?: boolean
          local?: string | null
          observacoes?: string | null
          responsavel?: string | null
          status?: string
          token?: string
          updated_at?: string
          vagas?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "coleta_agendamentos_acao_preventiva_id_fkey"
            columns: ["acao_preventiva_id"]
            isOneToOne: false
            referencedRelation: "acoes_preventivas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coleta_agendamentos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      coleta_inscricoes: {
        Row: {
          agendamento_id: string
          confirmado_em: string | null
          confirmado_por: string | null
          confirmado_por_nome: string | null
          consentimento: boolean
          cpf: string
          created_at: string
          data_nascimento: string
          empresa_id: string
          id: string
          nome: string
          origem: string
          setor: string | null
          status: string
          telefone: string
        }
        ComputedFields: never
        Insert: {
          agendamento_id: string
          confirmado_em?: string | null
          confirmado_por?: string | null
          confirmado_por_nome?: string | null
          consentimento?: boolean
          cpf: string
          created_at?: string
          data_nascimento: string
          empresa_id: string
          id?: string
          nome: string
          origem?: string
          setor?: string | null
          status?: string
          telefone: string
        }
        Update: {
          agendamento_id?: string
          confirmado_em?: string | null
          confirmado_por?: string | null
          confirmado_por_nome?: string | null
          consentimento?: boolean
          cpf?: string
          created_at?: string
          data_nascimento?: string
          empresa_id?: string
          id?: string
          nome?: string
          origem?: string
          setor?: string | null
          status?: string
          telefone?: string
        }
        Relationships: [
          {
            foreignKeyName: "coleta_inscricoes_agendamento_id_fkey"
            columns: ["agendamento_id"]
            isOneToOne: false
            referencedRelation: "coleta_agendamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coleta_inscricoes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      config_convite: {
        Row: {
          ativo: boolean
          atualizado_em: string
          avatar: string
          avatar_path: string | null
          dia_evento: string | null
          fim: string
          id: boolean
          imagem_path: string | null
          inicio: string
          local_evento: string
          mensagem: string
          perfis: Database["public"]["Enums"]["app_role"][]
          titulo: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          avatar?: string
          avatar_path?: string | null
          dia_evento?: string | null
          fim: string
          id?: boolean
          imagem_path?: string | null
          inicio: string
          local_evento?: string
          mensagem?: string
          perfis?: Database["public"]["Enums"]["app_role"][]
          titulo: string
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          avatar?: string
          avatar_path?: string | null
          dia_evento?: string | null
          fim?: string
          id?: boolean
          imagem_path?: string | null
          inicio?: string
          local_evento?: string
          mensagem?: string
          perfis?: Database["public"]["Enums"]["app_role"][]
          titulo?: string
        }
        Relationships: []
      }
      config_email_relatorios: {
        Row: {
          atualizado_em: string
          atualizado_por: string
          dominio: string
          email_remetente: string
          email_resposta: string | null
          id: number
          nome_remetente: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por?: string
          dominio: string
          email_remetente: string
          email_resposta?: string | null
          id?: number
          nome_remetente: string
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string
          dominio?: string
          email_remetente?: string
          email_resposta?: string | null
          id?: number
          nome_remetente?: string
        }
        Relationships: []
      }
      config_email_remetente_usuario: {
        Row: {
          assinatura_path: string | null
          atualizado_em: string
          email_remetente: string
          email_resposta: string | null
          nome_remetente: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assinatura_path?: string | null
          atualizado_em?: string
          email_remetente: string
          email_resposta?: string | null
          nome_remetente: string
          user_id: string
        }
        Update: {
          assinatura_path?: string | null
          atualizado_em?: string
          email_remetente?: string
          email_resposta?: string | null
          nome_remetente?: string
          user_id?: string
        }
        Relationships: []
      }
      config_emails_financeiro: {
        Row: {
          atualizado_em: string
          cc: string[]
          id: number
          para: string[]
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          cc?: string[]
          id?: number
          para?: string[]
        }
        Update: {
          atualizado_em?: string
          cc?: string[]
          id?: number
          para?: string[]
        }
        Relationships: []
      }
      config_sync: {
        Row: {
          chave: string
          valor: string
        }
        ComputedFields: never
        Insert: {
          chave: string
          valor: string
        }
        Update: {
          chave?: string
          valor?: string
        }
        Relationships: []
      }
      contrato_processo_movimentacoes: {
        Row: {
          acao: string
          created_at: string
          detalhes: NonNullable<Json>
          id: string
          observacao: string | null
          processo_id: string
          responsavel_id: string | null
          responsavel_nome: string | null
          resultado_anterior: string | null
          resultado_novo: string | null
          setor_destino: string | null
          setor_origem: string | null
          status_anterior: string | null
          status_detalhado_anterior: string | null
          status_detalhado_novo: string | null
          status_novo: string | null
          user_id: string | null
          user_nome: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          created_at?: string
          detalhes?: NonNullable<Json>
          id?: string
          observacao?: string | null
          processo_id: string
          responsavel_id?: string | null
          responsavel_nome?: string | null
          resultado_anterior?: string | null
          resultado_novo?: string | null
          setor_destino?: string | null
          setor_origem?: string | null
          status_anterior?: string | null
          status_detalhado_anterior?: string | null
          status_detalhado_novo?: string | null
          status_novo?: string | null
          user_id?: string | null
          user_nome?: string | null
        }
        Update: {
          acao?: string
          created_at?: string
          detalhes?: NonNullable<Json>
          id?: string
          observacao?: string | null
          processo_id?: string
          responsavel_id?: string | null
          responsavel_nome?: string | null
          resultado_anterior?: string | null
          resultado_novo?: string | null
          setor_destino?: string | null
          setor_origem?: string | null
          status_anterior?: string | null
          status_detalhado_anterior?: string | null
          status_detalhado_novo?: string | null
          status_novo?: string | null
          user_id?: string | null
          user_nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contrato_processo_movimentacoes_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "contrato_processos"
            referencedColumns: ["id"]
          },
        ]
      }
      contrato_processo_pendencias: {
        Row: {
          categoria: string
          created_at: string
          created_by: string | null
          created_by_nome: string | null
          criticidade: string
          descricao: string
          id: string
          observacao_resolucao: string | null
          prazo: string | null
          processo_id: string
          resolvida: boolean
          resolvida_em: string | null
          resolvida_por: string | null
          resolvida_por_nome: string | null
          responsavel_id: string | null
          responsavel_nome: string | null
          setor: string
          status: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          categoria?: string
          created_at?: string
          created_by?: string | null
          created_by_nome?: string | null
          criticidade?: string
          descricao: string
          id?: string
          observacao_resolucao?: string | null
          prazo?: string | null
          processo_id: string
          resolvida?: boolean
          resolvida_em?: string | null
          resolvida_por?: string | null
          resolvida_por_nome?: string | null
          responsavel_id?: string | null
          responsavel_nome?: string | null
          setor?: string
          status?: string
          titulo: string
          updated_at?: string
        }
        Update: {
          categoria?: string
          created_at?: string
          created_by?: string | null
          created_by_nome?: string | null
          criticidade?: string
          descricao?: string
          id?: string
          observacao_resolucao?: string | null
          prazo?: string | null
          processo_id?: string
          resolvida?: boolean
          resolvida_em?: string | null
          resolvida_por?: string | null
          resolvida_por_nome?: string | null
          responsavel_id?: string | null
          responsavel_nome?: string | null
          setor?: string
          status?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contrato_processo_pendencias_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "contrato_processos"
            referencedColumns: ["id"]
          },
        ]
      }
      contrato_processos: {
        Row: {
          cnpj: string | null
          codigo: string
          created_at: string
          created_by: string | null
          created_by_nome: string | null
          data_entrada_setor: string
          empresa_id: string | null
          id: string
          implantacao_id: string | null
          nome_empresa: string | null
          observacao: string | null
          pendencias_abertas: number
          proxima_acao: string | null
          responsavel_atual_id: string | null
          responsavel_atual_nome: string | null
          resultado_final: string
          setor_atual: string
          status: string
          status_geral: string
          ultima_movimentacao_em: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cnpj?: string | null
          codigo?: string
          created_at?: string
          created_by?: string | null
          created_by_nome?: string | null
          data_entrada_setor?: string
          empresa_id?: string | null
          id?: string
          implantacao_id?: string | null
          nome_empresa?: string | null
          observacao?: string | null
          pendencias_abertas?: number
          proxima_acao?: string | null
          responsavel_atual_id?: string | null
          responsavel_atual_nome?: string | null
          resultado_final?: string
          setor_atual?: string
          status?: string
          status_geral?: string
          ultima_movimentacao_em?: string
          updated_at?: string
        }
        Update: {
          cnpj?: string | null
          codigo?: string
          created_at?: string
          created_by?: string | null
          created_by_nome?: string | null
          data_entrada_setor?: string
          empresa_id?: string | null
          id?: string
          implantacao_id?: string | null
          nome_empresa?: string | null
          observacao?: string | null
          pendencias_abertas?: number
          proxima_acao?: string | null
          responsavel_atual_id?: string | null
          responsavel_atual_nome?: string | null
          resultado_final?: string
          setor_atual?: string
          status?: string
          status_geral?: string
          ultima_movimentacao_em?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contrato_processos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contrato_processos_implantacao_id_fkey"
            columns: ["implantacao_id"]
            isOneToOne: false
            referencedRelation: "implantacoes_contratos"
            referencedColumns: ["id"]
          },
        ]
      }
      contrato_validacoes_cruzadas: {
        Row: {
          campo: string
          created_at: string
          criticidade: string
          executado_por: string | null
          executado_por_nome: string | null
          id: string
          implantacao_id: string | null
          justificativa: string | null
          pendencia_id: string | null
          processo_id: string
          resultado: string
          rotulo: string | null
          setor_destino: string | null
          updated_at: string
          valor_anexo: string | null
          valor_contrato: string | null
        }
        ComputedFields: never
        Insert: {
          campo: string
          created_at?: string
          criticidade?: string
          executado_por?: string | null
          executado_por_nome?: string | null
          id?: string
          implantacao_id?: string | null
          justificativa?: string | null
          pendencia_id?: string | null
          processo_id: string
          resultado?: string
          rotulo?: string | null
          setor_destino?: string | null
          updated_at?: string
          valor_anexo?: string | null
          valor_contrato?: string | null
        }
        Update: {
          campo?: string
          created_at?: string
          criticidade?: string
          executado_por?: string | null
          executado_por_nome?: string | null
          id?: string
          implantacao_id?: string | null
          justificativa?: string | null
          pendencia_id?: string | null
          processo_id?: string
          resultado?: string
          rotulo?: string | null
          setor_destino?: string | null
          updated_at?: string
          valor_anexo?: string | null
          valor_contrato?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contrato_validacoes_cruzadas_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "contrato_processos"
            referencedColumns: ["id"]
          },
        ]
      }
      contratos: {
        Row: {
          created_at: string
          data_fim: string | null
          data_inicio: string | null
          empresa_id: string
          id: string
          status: string
          valor_mensal: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_fim?: string | null
          data_inicio?: string | null
          empresa_id: string
          id?: string
          status?: string
          valor_mensal?: number | null
        }
        Update: {
          created_at?: string
          data_fim?: string | null
          data_inicio?: string | null
          empresa_id?: string
          id?: string
          status?: string
          valor_mensal?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "contratos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      corretora_empresas: {
        Row: {
          corretora_id: string
          created_at: string
          empresa_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          corretora_id: string
          created_at?: string
          empresa_id: string
          id?: string
        }
        Update: {
          corretora_id?: string
          created_at?: string
          empresa_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "corretora_empresas_corretora_id_fkey"
            columns: ["corretora_id"]
            isOneToOne: false
            referencedRelation: "corretoras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "corretora_empresas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      corretora_usuarios: {
        Row: {
          corretora_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          corretora_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          corretora_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "corretora_usuarios_corretora_id_fkey"
            columns: ["corretora_id"]
            isOneToOne: false
            referencedRelation: "corretoras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "corretora_usuarios_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      corretoras: {
        Row: {
          cnpj: string | null
          created_at: string
          email: string | null
          id: string
          nome: string
          portal_ativo: boolean
          portal_secoes: NonNullable<Json>
          responsavel: string | null
          telefone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cnpj?: string | null
          created_at?: string
          email?: string | null
          id?: string
          nome: string
          portal_ativo?: boolean
          portal_secoes?: NonNullable<Json>
          responsavel?: string | null
          telefone?: string | null
          updated_at?: string
        }
        Update: {
          cnpj?: string | null
          created_at?: string
          email?: string | null
          id?: string
          nome?: string
          portal_ativo?: boolean
          portal_secoes?: NonNullable<Json>
          responsavel?: string | null
          telefone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      cpf_validacoes: {
        Row: {
          beneficiario: string | null
          chave_consulta: string
          cns_anterior: string | null
          cns_encontrado: string | null
          consultado_em: string
          cpf_mascarado: string
          id: string
          implantacao_id: string | null
          linha: number | null
          origem: string
          resultado: string | null
          situacao: string | null
          status: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          beneficiario?: string | null
          chave_consulta: string
          cns_anterior?: string | null
          cns_encontrado?: string | null
          consultado_em?: string
          cpf_mascarado: string
          id?: string
          implantacao_id?: string | null
          linha?: number | null
          origem: string
          resultado?: string | null
          situacao?: string | null
          status: string
          usuario_id: string
        }
        Update: {
          beneficiario?: string | null
          chave_consulta?: string
          cns_anterior?: string | null
          cns_encontrado?: string | null
          consultado_em?: string
          cpf_mascarado?: string
          id?: string
          implantacao_id?: string | null
          linha?: number | null
          origem?: string
          resultado?: string | null
          situacao?: string | null
          status?: string
          usuario_id?: string
        }
        Relationships: []
      }
      cs_avaliacao_formularios: {
        Row: {
          created_at: string
          id: string
          instrucoes: string | null
          perguntas: NonNullable<Json>
          tipo: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          instrucoes?: string | null
          perguntas?: NonNullable<Json>
          tipo?: string
          titulo: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          instrucoes?: string | null
          perguntas?: NonNullable<Json>
          tipo?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: []
      }
      cs_avaliacao_respostas: {
        Row: {
          comentario: string | null
          compartilhamento_id: string | null
          created_at: string
          data_atendimento: string | null
          envio_id: string | null
          formulario_id: string
          id: string
          nome_empresa: string | null
          nome_executiva: string | null
          nota_media: number | null
          respondente: string | null
          respostas: NonNullable<Json>
          tipo: string
          unidade: string | null
        }
        ComputedFields: never
        Insert: {
          comentario?: string | null
          compartilhamento_id?: string | null
          created_at?: string
          data_atendimento?: string | null
          envio_id?: string | null
          formulario_id: string
          id?: string
          nome_empresa?: string | null
          nome_executiva?: string | null
          nota_media?: number | null
          respondente?: string | null
          respostas?: NonNullable<Json>
          tipo?: string
          unidade?: string | null
        }
        Update: {
          comentario?: string | null
          compartilhamento_id?: string | null
          created_at?: string
          data_atendimento?: string | null
          envio_id?: string | null
          formulario_id?: string
          id?: string
          nome_empresa?: string | null
          nome_executiva?: string | null
          nota_media?: number | null
          respondente?: string | null
          respostas?: NonNullable<Json>
          tipo?: string
          unidade?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cs_avaliacao_respostas_envio_id_fkey"
            columns: ["envio_id"]
            isOneToOne: false
            referencedRelation: "avaliacoes_envios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cs_avaliacao_respostas_formulario_id_fkey"
            columns: ["formulario_id"]
            isOneToOne: false
            referencedRelation: "cs_avaliacao_formularios"
            referencedColumns: ["id"]
          },
        ]
      }
      cs_avaliacao_risco: {
        Row: {
          classificacao_final: string | null
          created_at: string
          data_avaliacao: string
          empresa_id: string
          id: string
          pontuacao_total: number | null
          reclamacoes: string | null
          relacionamento: string | null
          renovacao_proximidade: string | null
          satisfacao: string | null
          semaforo: string | null
          sinistralidade_classificacao: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          classificacao_final?: string | null
          created_at?: string
          data_avaliacao?: string
          empresa_id: string
          id?: string
          pontuacao_total?: number | null
          reclamacoes?: string | null
          relacionamento?: string | null
          renovacao_proximidade?: string | null
          satisfacao?: string | null
          semaforo?: string | null
          sinistralidade_classificacao?: string | null
          updated_at?: string
        }
        Update: {
          classificacao_final?: string | null
          created_at?: string
          data_avaliacao?: string
          empresa_id?: string
          id?: string
          pontuacao_total?: number | null
          reclamacoes?: string | null
          relacionamento?: string | null
          renovacao_proximidade?: string | null
          satisfacao?: string | null
          semaforo?: string | null
          sinistralidade_classificacao?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      cs_avaliacoes_executiva: {
        Row: {
          contrato: string | null
          created_at: string
          created_by: string | null
          empresa: string
          id: string
          observacao: string | null
          relacionamento: string | null
          satisfacao: string | null
        }
        ComputedFields: never
        Insert: {
          contrato?: string | null
          created_at?: string
          created_by?: string | null
          empresa: string
          id?: string
          observacao?: string | null
          relacionamento?: string | null
          satisfacao?: string | null
        }
        Update: {
          contrato?: string | null
          created_at?: string
          created_by?: string | null
          empresa?: string
          id?: string
          observacao?: string | null
          relacionamento?: string | null
          satisfacao?: string | null
        }
        Relationships: []
      }
      cs_carteira_config: {
        Row: {
          created_at: string
          empresa_id: string
          meta_sinistralidade: number
          updated_at: string
          usa_in_company: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          empresa_id: string
          meta_sinistralidade?: number
          updated_at?: string
          usa_in_company?: boolean
        }
        Update: {
          created_at?: string
          empresa_id?: string
          meta_sinistralidade?: number
          updated_at?: string
          usa_in_company?: boolean
        }
        Relationships: []
      }
      cs_score_empresas: {
        Row: {
          empresa_id: string
          incluida_em: string
          incluida_por: string | null
        }
        ComputedFields: never
        Insert: {
          empresa_id: string
          incluida_em?: string
          incluida_por?: string | null
        }
        Update: {
          empresa_id?: string
          incluida_em?: string
          incluida_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cs_score_empresas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: true
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      cs_sinistralidade_historico: {
        Row: {
          ano: number
          contrato: string | null
          created_at: string
          created_by: string | null
          empresa: string
          id: string
          indexador: string | null
          mes: string
          observacao: string | null
          percentual_reajuste: number | null
          sinistralidade: number | null
        }
        ComputedFields: never
        Insert: {
          ano: number
          contrato?: string | null
          created_at?: string
          created_by?: string | null
          empresa: string
          id?: string
          indexador?: string | null
          mes: string
          observacao?: string | null
          percentual_reajuste?: number | null
          sinistralidade?: number | null
        }
        Update: {
          ano?: number
          contrato?: string | null
          created_at?: string
          created_by?: string | null
          empresa?: string
          id?: string
          indexador?: string | null
          mes?: string
          observacao?: string | null
          percentual_reajuste?: number | null
          sinistralidade?: number | null
        }
        Relationships: []
      }
      cs_sinistralidade_mensal: {
        Row: {
          ano_referencia: number
          created_at: string
          data_registro: string
          empresa_id: string
          id: string
          mes_referencia: number
          reajuste_percentual: number | null
          sinistralidade_percentual: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ano_referencia: number
          created_at?: string
          data_registro?: string
          empresa_id: string
          id?: string
          mes_referencia: number
          reajuste_percentual?: number | null
          sinistralidade_percentual?: number | null
          updated_at?: string
        }
        Update: {
          ano_referencia?: number
          created_at?: string
          data_registro?: string
          empresa_id?: string
          id?: string
          mes_referencia?: number
          reajuste_percentual?: number | null
          sinistralidade_percentual?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      demandas: {
        Row: {
          colaborador: string | null
          corretora: string | null
          cpf: string | null
          created_at: string
          created_by: string | null
          data_entrada: string | null
          data_reclamacao: string
          data_resolucao_executiva: string | null
          data_resolucao_setor: string | null
          detalhamento: string | null
          empresa: string | null
          encaminhado_setor: boolean
          executiva: string | null
          hora_acionamento: string | null
          id: string
          importacao_id: string | null
          nome_cliente: string
          nome_medico: string | null
          nome_procedimento: string | null
          observacao: string | null
          origem: string | null
          reclamacao: string | null
          resolvido_executiva: boolean
          resolvido_setor: boolean
          rh: string | null
          setor_responsavel: string | null
          status: string | null
          tipo_reclamacao: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          colaborador?: string | null
          corretora?: string | null
          cpf?: string | null
          created_at?: string
          created_by?: string | null
          data_entrada?: string | null
          data_reclamacao: string
          data_resolucao_executiva?: string | null
          data_resolucao_setor?: string | null
          detalhamento?: string | null
          empresa?: string | null
          encaminhado_setor?: boolean
          executiva?: string | null
          hora_acionamento?: string | null
          id?: string
          importacao_id?: string | null
          nome_cliente: string
          nome_medico?: string | null
          nome_procedimento?: string | null
          observacao?: string | null
          origem?: string | null
          reclamacao?: string | null
          resolvido_executiva?: boolean
          resolvido_setor?: boolean
          rh?: string | null
          setor_responsavel?: string | null
          status?: string | null
          tipo_reclamacao?: string | null
          updated_at?: string
        }
        Update: {
          colaborador?: string | null
          corretora?: string | null
          cpf?: string | null
          created_at?: string
          created_by?: string | null
          data_entrada?: string | null
          data_reclamacao?: string
          data_resolucao_executiva?: string | null
          data_resolucao_setor?: string | null
          detalhamento?: string | null
          empresa?: string | null
          encaminhado_setor?: boolean
          executiva?: string | null
          hora_acionamento?: string | null
          id?: string
          importacao_id?: string | null
          nome_cliente?: string
          nome_medico?: string | null
          nome_procedimento?: string | null
          observacao?: string | null
          origem?: string | null
          reclamacao?: string | null
          resolvido_executiva?: boolean
          resolvido_setor?: boolean
          rh?: string | null
          setor_responsavel?: string | null
          status?: string | null
          tipo_reclamacao?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "demandas_importacao_id_fkey"
            columns: ["importacao_id"]
            isOneToOne: false
            referencedRelation: "importacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      demandas_cirurgia_ciencias: {
        Row: {
          created_at: string
          notificacao_id: string
          observacao: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          notificacao_id: string
          observacao: string
          user_id: string
        }
        Update: {
          created_at?: string
          notificacao_id?: string
          observacao?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "demandas_cirurgia_ciencias_notificacao_id_fkey"
            columns: ["notificacao_id"]
            isOneToOne: false
            referencedRelation: "demandas_cirurgia_notificacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      demandas_cirurgia_lidas: {
        Row: {
          lida_em: string
          notificacao_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          lida_em?: string
          notificacao_id: string
          user_id: string
        }
        Update: {
          lida_em?: string
          notificacao_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "demandas_cirurgia_lidas_notificacao_id_fkey"
            columns: ["notificacao_id"]
            isOneToOne: false
            referencedRelation: "demandas_cirurgia_notificacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      demandas_cirurgia_notificacoes: {
        Row: {
          agendamento_id: string
          created_at: string
          data_cirurgia: string
          demanda_id: string
          destinatario_id: string | null
          id: string
          nome_medico: string
          nome_paciente: string
        }
        ComputedFields: never
        Insert: {
          agendamento_id: string
          created_at?: string
          data_cirurgia: string
          demanda_id: string
          destinatario_id?: string | null
          id?: string
          nome_medico: string
          nome_paciente: string
        }
        Update: {
          agendamento_id?: string
          created_at?: string
          data_cirurgia?: string
          demanda_id?: string
          destinatario_id?: string | null
          id?: string
          nome_medico?: string
          nome_paciente?: string
        }
        Relationships: [
          {
            foreignKeyName: "demandas_cirurgia_notificacoes_demanda_id_fkey"
            columns: ["demanda_id"]
            isOneToOne: false
            referencedRelation: "demandas"
            referencedColumns: ["id"]
          },
        ]
      }
      demandas_cirurgia_situacao: {
        Row: {
          agendamento_id: string | null
          alterado_em: string
          assinatura: string | null
          consultado_em: string
          data_procedimento: string | null
          demanda_id: string
          nome_medico: string | null
          nome_procedimento: string | null
          situacao: string
          status_api: string | null
        }
        ComputedFields: never
        Insert: {
          agendamento_id?: string | null
          alterado_em?: string
          assinatura?: string | null
          consultado_em?: string
          data_procedimento?: string | null
          demanda_id: string
          nome_medico?: string | null
          nome_procedimento?: string | null
          situacao: string
          status_api?: string | null
        }
        Update: {
          agendamento_id?: string | null
          alterado_em?: string
          assinatura?: string | null
          consultado_em?: string
          data_procedimento?: string | null
          demanda_id?: string
          nome_medico?: string | null
          nome_procedimento?: string | null
          situacao?: string
          status_api?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "demandas_cirurgia_situacao_demanda_id_fkey"
            columns: ["demanda_id"]
            isOneToOne: true
            referencedRelation: "demandas"
            referencedColumns: ["id"]
          },
        ]
      }
      demandas_cirurgia_sync: {
        Row: {
          erro: string | null
          id: boolean
          reservado_ate: string | null
          ultima_consulta_em: string | null
          ultimo_sucesso_em: string | null
        }
        ComputedFields: never
        Insert: {
          erro?: string | null
          id?: boolean
          reservado_ate?: string | null
          ultima_consulta_em?: string | null
          ultimo_sucesso_em?: string | null
        }
        Update: {
          erro?: string | null
          id?: boolean
          reservado_ate?: string | null
          ultima_consulta_em?: string | null
          ultimo_sucesso_em?: string | null
        }
        Relationships: []
      }
      demandas_cirurgia_varreduras: {
        Row: {
          agendadas: number
          aguardando: number
          analisadas: number
          atualizadas: number
          cancelados: number
          concluido_em: string | null
          erro: string | null
          erros: number
          id: string
          ignoradas: number
          iniciado_em: string
          origem: string
          realizados: number
          usuario_id: string | null
          validar: number
        }
        ComputedFields: never
        Insert: {
          agendadas?: number
          aguardando?: number
          analisadas?: number
          atualizadas?: number
          cancelados?: number
          concluido_em?: string | null
          erro?: string | null
          erros?: number
          id?: string
          ignoradas?: number
          iniciado_em?: string
          origem: string
          realizados?: number
          usuario_id?: string | null
          validar?: number
        }
        Update: {
          agendadas?: number
          aguardando?: number
          analisadas?: number
          atualizadas?: number
          cancelados?: number
          concluido_em?: string | null
          erro?: string | null
          erros?: number
          id?: string
          ignoradas?: number
          iniciado_em?: string
          origem?: string
          realizados?: number
          usuario_id?: string | null
          validar?: number
        }
        Relationships: []
      }
      email_modelo_versoes: {
        Row: {
          alterado_em: string
          alterado_por: string | null
          alterado_por_nome: string | null
          dados: NonNullable<Json>
          id: string
          modelo_id: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          alterado_em?: string
          alterado_por?: string | null
          alterado_por_nome?: string | null
          dados: NonNullable<Json>
          id?: string
          modelo_id: string
          versao: number
        }
        Update: {
          alterado_em?: string
          alterado_por?: string | null
          alterado_por_nome?: string | null
          dados?: NonNullable<Json>
          id?: string
          modelo_id?: string
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "email_modelo_versoes_modelo_id_fkey"
            columns: ["modelo_id"]
            isOneToOne: false
            referencedRelation: "email_modelos"
            referencedColumns: ["id"]
          },
        ]
      }
      email_modelos: {
        Row: {
          anexos_esperados: string[]
          assinatura_texto: string | null
          assinatura_tipo: string
          assunto: string
          atualizado_em: string
          atualizado_por: string | null
          atualizado_por_nome: string | null
          cc_padrao: string | null
          cenario: string
          corpo: string
          criado_em: string
          criado_por: string | null
          criado_por_nome: string | null
          descricao: string | null
          destino: string
          fechamento: string | null
          fonte: string
          id: string
          nome: string
          status: string
          utilizado: boolean
          versao: number
        }
        ComputedFields: never
        Insert: {
          anexos_esperados?: string[]
          assinatura_texto?: string | null
          assinatura_tipo?: string
          assunto: string
          atualizado_em?: string
          atualizado_por?: string | null
          atualizado_por_nome?: string | null
          cc_padrao?: string | null
          cenario: string
          corpo: string
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          descricao?: string | null
          destino?: string
          fechamento?: string | null
          fonte?: string
          id?: string
          nome: string
          status?: string
          utilizado?: boolean
          versao?: number
        }
        Update: {
          anexos_esperados?: string[]
          assinatura_texto?: string | null
          assinatura_tipo?: string
          assunto?: string
          atualizado_em?: string
          atualizado_por?: string | null
          atualizado_por_nome?: string | null
          cc_padrao?: string | null
          cenario?: string
          corpo?: string
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          descricao?: string | null
          destino?: string
          fechamento?: string | null
          fonte?: string
          id?: string
          nome?: string
          status?: string
          utilizado?: boolean
          versao?: number
        }
        Relationships: []
      }
      email_rastreamentos: {
        Row: {
          aberto_em: string | null
          aberto_vezes: number
          assunto: string | null
          cliques: number
          competencia: string | null
          contrato: string | null
          criado_em: string
          destinatarios: string
          empresa_id: string | null
          envio_id: string | null
          id: string
          link: string | null
          movimentacao_id: string | null
          periodo: string | null
          primeiro_user_agent: string | null
          suspeito: boolean
          ultimo_evento_em: string | null
          ultimo_user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          aberto_em?: string | null
          aberto_vezes?: number
          assunto?: string | null
          cliques?: number
          competencia?: string | null
          contrato?: string | null
          criado_em?: string
          destinatarios?: string
          empresa_id?: string | null
          envio_id?: string | null
          id?: string
          link?: string | null
          movimentacao_id?: string | null
          periodo?: string | null
          primeiro_user_agent?: string | null
          suspeito?: boolean
          ultimo_evento_em?: string | null
          ultimo_user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          aberto_em?: string | null
          aberto_vezes?: number
          assunto?: string | null
          cliques?: number
          competencia?: string | null
          contrato?: string | null
          criado_em?: string
          destinatarios?: string
          empresa_id?: string | null
          envio_id?: string | null
          id?: string
          link?: string | null
          movimentacao_id?: string | null
          periodo?: string | null
          primeiro_user_agent?: string | null
          suspeito?: boolean
          ultimo_evento_em?: string | null
          ultimo_user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      empresa_cnpj_situacao: {
        Row: {
          cnpj: string
          consultado_em: string
          empresa_id: string
          endereco: Json | null
          erro: string | null
          situacao: string
          situacao_desde: string
        }
        ComputedFields: never
        Insert: {
          cnpj: string
          consultado_em?: string
          empresa_id: string
          endereco?: Json | null
          erro?: string | null
          situacao?: string
          situacao_desde?: string
        }
        Update: {
          cnpj?: string
          consultado_em?: string
          empresa_id?: string
          endereco?: Json | null
          erro?: string | null
          situacao?: string
          situacao_desde?: string
        }
        Relationships: [
          {
            foreignKeyName: "empresa_cnpj_situacao_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: true
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      empresa_historico: {
        Row: {
          acao: string
          alteracoes: NonNullable<Json>
          categoria: string
          codigo_contrato: string | null
          created_at: string
          empresa_id: string
          id: string
          motivo: string | null
          origem: string
          usuario_id: string | null
          usuario_nome: string | null
          usuario_perfil: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          alteracoes?: NonNullable<Json>
          categoria: string
          codigo_contrato?: string | null
          created_at?: string
          empresa_id: string
          id?: string
          motivo?: string | null
          origem: string
          usuario_id?: string | null
          usuario_nome?: string | null
          usuario_perfil?: string | null
        }
        Update: {
          acao?: string
          alteracoes?: NonNullable<Json>
          categoria?: string
          codigo_contrato?: string | null
          created_at?: string
          empresa_id?: string
          id?: string
          motivo?: string | null
          origem?: string
          usuario_id?: string | null
          usuario_nome?: string | null
          usuario_perfil?: string | null
        }
        Relationships: []
      }
      empresa_implantacao_historico: {
        Row: {
          created_at: string
          data_implantacao: string | null
          detalhes: Json | null
          empresa_id: string
          evento: string
          id: string
          primeira_competencia: string | null
          primeiro_fechamento_em: string | null
          primeiro_processamento_em: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_implantacao?: string | null
          detalhes?: Json | null
          empresa_id: string
          evento: string
          id?: string
          primeira_competencia?: string | null
          primeiro_fechamento_em?: string | null
          primeiro_processamento_em?: string | null
        }
        Update: {
          created_at?: string
          data_implantacao?: string | null
          detalhes?: Json | null
          empresa_id?: string
          evento?: string
          id?: string
          primeira_competencia?: string | null
          primeiro_fechamento_em?: string | null
          primeiro_processamento_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "empresa_implantacao_historico_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      empresa_prioridade_maxima: {
        Row: {
          ativo: boolean | null
          created_at: string
          criado_em: string
          criado_por_nome: string | null
          criado_por_user_id: string
          empresa_id: string
          id: string
          motivo: string
          motivo_remocao: string | null
          observacoes: string | null
          removido_em: string | null
          removido_por_nome: string | null
          removido_por_user_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: never
          created_at?: string
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_user_id: string
          empresa_id: string
          id?: string
          motivo: string
          motivo_remocao?: string | null
          observacoes?: string | null
          removido_em?: string | null
          removido_por_nome?: string | null
          removido_por_user_id?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: never
          created_at?: string
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_user_id?: string
          empresa_id?: string
          id?: string
          motivo?: string
          motivo_remocao?: string | null
          observacoes?: string | null
          removido_em?: string | null
          removido_por_nome?: string | null
          removido_por_user_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "empresa_prioridade_maxima_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      empresa_suspensoes: {
        Row: {
          created_at: string
          data_fim: string | null
          data_inicio: string
          empresa_id: string
          id: string
          motivo: string
          observacao: string | null
          observacao_reativacao: string | null
          reativado_em: string | null
          reativado_por: string | null
          suspenso_por: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_fim?: string | null
          data_inicio: string
          empresa_id: string
          id?: string
          motivo: string
          observacao?: string | null
          observacao_reativacao?: string | null
          reativado_em?: string | null
          reativado_por?: string | null
          suspenso_por?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          data_fim?: string | null
          data_inicio?: string
          empresa_id?: string
          id?: string
          motivo?: string
          observacao?: string | null
          observacao_reativacao?: string | null
          reativado_em?: string | null
          reativado_por?: string | null
          suspenso_por?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "empresa_suspensoes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      empresa_usuarios: {
        Row: {
          created_at: string
          empresa_id: string
          id: string
          papel: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          empresa_id: string
          id?: string
          papel?: string
          user_id: string
        }
        Update: {
          created_at?: string
          empresa_id?: string
          id?: string
          papel?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "empresa_usuarios_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "empresa_usuarios_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      empresas: {
        Row: {
          aguarda_faturamento_excel: boolean
          classificacao: string | null
          cnpj: string | null
          codigo_contrato: string | null
          config_financeira_confirmada: boolean
          contato_empresa: string | null
          contrato_faixa_etaria: boolean
          contrato_suspenso: boolean
          contrato_via_portal: boolean
          created_at: string
          data_corte: number | null
          data_emissao_fatura: number | null
          data_implantacao: string | null
          data_rescisao: string | null
          data_suspensao: string | null
          data_vencimento_fatura: number | null
          dia_movimentacao: number | null
          email_empresa: string | null
          email_financeiro_cliente: string | null
          endereco: string | null
          enderecos: Json | null
          envio_boleto_com_nota: boolean
          executiva_user_id: string | null
          exige_po_pc: boolean
          exige_relatorio_antes_nota: boolean
          faixas_etarias: Json | null
          grupo_contrato: string | null
          id: string
          isento_reajuste: boolean
          motivo_suspensao: string | null
          nao_faturado_financeiro: boolean
          nao_reajustado: boolean
          nome: string
          nome_fantasia: string | null
          observacao_padrao_financeiro: string | null
          observacoes: string | null
          operadora_plano: string | null
          pagamento_via_deposito: boolean
          periodo_cobranca_inicio: string | null
          periodo_especifico_cobranca: boolean
          periodo_movimentacao: string | null
          plano: string | null
          portal_ativo: boolean
          portal_secoes: NonNullable<Json>
          prazo: string | null
          primeira_competencia_financeira: string | null
          primeiro_fechamento_em: string | null
          primeiro_processamento_financeiro_em: string | null
          prioridade_maxima_id: string | null
          produto_apartamento_codigo: number | null
          produto_enfermaria_codigo: number | null
          produto_nao_definido_codigo: number | null
          razao_social: string | null
          regra_prorrogacao: string | null
          responsavel_contrato: string | null
          responsavel_user_id: string | null
          sem_executiva_vinculada: boolean
          status_empresa: string | null
          status_implantacao: string
          telefone_empresa: string | null
          tem_coparticipacao: boolean
          tipo_contrato: string
          tipo_financeiro: string | null
          tipo_movimentacao: string | null
          ultima_alteracao_em: string | null
          ultima_alteracao_nome: string | null
          ultima_alteracao_user_id: string | null
          updated_at: string
          valor_apartamento_centavos: number | null
          valor_enfermaria_centavos: number | null
          vencimento_competencia: string
          vidas: number
          _periodo_para_empresa: string | null
        }
        ComputedFields: "_periodo_para_empresa"
        Insert: {
          aguarda_faturamento_excel?: boolean
          classificacao?: string | null
          cnpj?: string | null
          codigo_contrato?: string | null
          config_financeira_confirmada?: boolean
          contato_empresa?: string | null
          contrato_faixa_etaria?: boolean
          contrato_suspenso?: boolean
          contrato_via_portal?: boolean
          created_at?: string
          data_corte?: number | null
          data_emissao_fatura?: number | null
          data_implantacao?: string | null
          data_rescisao?: string | null
          data_suspensao?: string | null
          data_vencimento_fatura?: number | null
          dia_movimentacao?: number | null
          email_empresa?: string | null
          email_financeiro_cliente?: string | null
          endereco?: string | null
          enderecos?: Json | null
          envio_boleto_com_nota?: boolean
          executiva_user_id?: string | null
          exige_po_pc?: boolean
          exige_relatorio_antes_nota?: boolean
          faixas_etarias?: Json | null
          grupo_contrato?: string | null
          id?: string
          isento_reajuste?: boolean
          motivo_suspensao?: string | null
          nao_faturado_financeiro?: boolean
          nao_reajustado?: boolean
          nome: string
          nome_fantasia?: string | null
          observacao_padrao_financeiro?: string | null
          observacoes?: string | null
          operadora_plano?: string | null
          pagamento_via_deposito?: boolean
          periodo_cobranca_inicio?: string | null
          periodo_especifico_cobranca?: boolean
          periodo_movimentacao?: string | null
          plano?: string | null
          portal_ativo?: boolean
          portal_secoes?: NonNullable<Json>
          prazo?: string | null
          primeira_competencia_financeira?: string | null
          primeiro_fechamento_em?: string | null
          primeiro_processamento_financeiro_em?: string | null
          prioridade_maxima_id?: string | null
          produto_apartamento_codigo?: number | null
          produto_enfermaria_codigo?: number | null
          produto_nao_definido_codigo?: number | null
          razao_social?: string | null
          regra_prorrogacao?: string | null
          responsavel_contrato?: string | null
          responsavel_user_id?: string | null
          sem_executiva_vinculada?: boolean
          status_empresa?: string | null
          status_implantacao?: string
          telefone_empresa?: string | null
          tem_coparticipacao?: boolean
          tipo_contrato?: string
          tipo_financeiro?: string | null
          tipo_movimentacao?: string | null
          ultima_alteracao_em?: string | null
          ultima_alteracao_nome?: string | null
          ultima_alteracao_user_id?: string | null
          updated_at?: string
          valor_apartamento_centavos?: number | null
          valor_enfermaria_centavos?: number | null
          vencimento_competencia?: string
          vidas?: number
        }
        Update: {
          aguarda_faturamento_excel?: boolean
          classificacao?: string | null
          cnpj?: string | null
          codigo_contrato?: string | null
          config_financeira_confirmada?: boolean
          contato_empresa?: string | null
          contrato_faixa_etaria?: boolean
          contrato_suspenso?: boolean
          contrato_via_portal?: boolean
          created_at?: string
          data_corte?: number | null
          data_emissao_fatura?: number | null
          data_implantacao?: string | null
          data_rescisao?: string | null
          data_suspensao?: string | null
          data_vencimento_fatura?: number | null
          dia_movimentacao?: number | null
          email_empresa?: string | null
          email_financeiro_cliente?: string | null
          endereco?: string | null
          enderecos?: Json | null
          envio_boleto_com_nota?: boolean
          executiva_user_id?: string | null
          exige_po_pc?: boolean
          exige_relatorio_antes_nota?: boolean
          faixas_etarias?: Json | null
          grupo_contrato?: string | null
          id?: string
          isento_reajuste?: boolean
          motivo_suspensao?: string | null
          nao_faturado_financeiro?: boolean
          nao_reajustado?: boolean
          nome?: string
          nome_fantasia?: string | null
          observacao_padrao_financeiro?: string | null
          observacoes?: string | null
          operadora_plano?: string | null
          pagamento_via_deposito?: boolean
          periodo_cobranca_inicio?: string | null
          periodo_especifico_cobranca?: boolean
          periodo_movimentacao?: string | null
          plano?: string | null
          portal_ativo?: boolean
          portal_secoes?: NonNullable<Json>
          prazo?: string | null
          primeira_competencia_financeira?: string | null
          primeiro_fechamento_em?: string | null
          primeiro_processamento_financeiro_em?: string | null
          prioridade_maxima_id?: string | null
          produto_apartamento_codigo?: number | null
          produto_enfermaria_codigo?: number | null
          produto_nao_definido_codigo?: number | null
          razao_social?: string | null
          regra_prorrogacao?: string | null
          responsavel_contrato?: string | null
          responsavel_user_id?: string | null
          sem_executiva_vinculada?: boolean
          status_empresa?: string | null
          status_implantacao?: string
          telefone_empresa?: string | null
          tem_coparticipacao?: boolean
          tipo_contrato?: string
          tipo_financeiro?: string | null
          tipo_movimentacao?: string | null
          ultima_alteracao_em?: string | null
          ultima_alteracao_nome?: string | null
          ultima_alteracao_user_id?: string | null
          updated_at?: string
          valor_apartamento_centavos?: number | null
          valor_enfermaria_centavos?: number | null
          vencimento_competencia?: string
          vidas?: number
        }
        Relationships: [
          {
            foreignKeyName: "empresas_prioridade_maxima_id_fkey"
            columns: ["prioridade_maxima_id"]
            isOneToOne: false
            referencedRelation: "empresa_prioridade_maxima"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "empresas_produto_apartamento_codigo_fkey"
            columns: ["produto_apartamento_codigo"]
            isOneToOne: false
            referencedRelation: "produtos_planos"
            referencedColumns: ["codigo_produto"]
          },
          {
            foreignKeyName: "empresas_produto_enfermaria_codigo_fkey"
            columns: ["produto_enfermaria_codigo"]
            isOneToOne: false
            referencedRelation: "produtos_planos"
            referencedColumns: ["codigo_produto"]
          },
          {
            foreignKeyName: "empresas_produto_nao_definido_codigo_fkey"
            columns: ["produto_nao_definido_codigo"]
            isOneToOne: false
            referencedRelation: "produtos_planos"
            referencedColumns: ["codigo_produto"]
          },
          {
            foreignKeyName: "empresas_responsavel_user_id_fkey"
            columns: ["responsavel_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      envios_empresa_arquivos: {
        Row: {
          bucket: string
          competencia: string
          contrato: string
          empresa_id: string
          enviado_em: string
          enviado_nome: string | null
          enviado_por: string
          envio_id: string
          id: string
          mime_type: string | null
          movimentacao_id: string
          nome_arquivo: string
          origem: string
          periodo: string | null
          status: string
          storage_path: string
          tamanho_bytes: number | null
          tipo_relatorio: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          bucket?: string
          competencia: string
          contrato: string
          empresa_id: string
          enviado_em?: string
          enviado_nome?: string | null
          enviado_por: string
          envio_id: string
          id?: string
          mime_type?: string | null
          movimentacao_id: string
          nome_arquivo: string
          origem?: string
          periodo?: string | null
          status?: string
          storage_path: string
          tamanho_bytes?: number | null
          tipo_relatorio: string
          versao?: number
        }
        Update: {
          bucket?: string
          competencia?: string
          contrato?: string
          empresa_id?: string
          enviado_em?: string
          enviado_nome?: string | null
          enviado_por?: string
          envio_id?: string
          id?: string
          mime_type?: string | null
          movimentacao_id?: string
          nome_arquivo?: string
          origem?: string
          periodo?: string | null
          status?: string
          storage_path?: string
          tamanho_bytes?: number | null
          tipo_relatorio?: string
          versao?: number
        }
        Relationships: []
      }
      feriados: {
        Row: {
          abrangencia: string | null
          ano: number
          ativo: boolean
          created_at: string
          data: string
          id: string
          nome: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          abrangencia?: string | null
          ano: number
          ativo?: boolean
          created_at?: string
          data: string
          id?: string
          nome: string
          tipo: string
          updated_at?: string
        }
        Update: {
          abrangencia?: string | null
          ano?: number
          ativo?: boolean
          created_at?: string
          data?: string
          id?: string
          nome?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: []
      }
      ferias_cadastro: {
        Row: {
          created_at: string
          criado_por_nome: string | null
          criado_por_user_id: string | null
          data_fim: string
          data_inicio: string
          encerrada_em: string | null
          id: string
          iniciada_em: string | null
          observacao: string | null
          responsavel_original_nome: string
          responsavel_original_user_id: string
          status: Database["public"]["Enums"]["ferias_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criado_por_nome?: string | null
          criado_por_user_id?: string | null
          data_fim: string
          data_inicio: string
          encerrada_em?: string | null
          id?: string
          iniciada_em?: string | null
          observacao?: string | null
          responsavel_original_nome: string
          responsavel_original_user_id: string
          status?: Database["public"]["Enums"]["ferias_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          criado_por_nome?: string | null
          criado_por_user_id?: string | null
          data_fim?: string
          data_inicio?: string
          encerrada_em?: string | null
          id?: string
          iniciada_em?: string | null
          observacao?: string | null
          responsavel_original_nome?: string
          responsavel_original_user_id?: string
          status?: Database["public"]["Enums"]["ferias_status"]
          updated_at?: string
        }
        Relationships: []
      }
      ferias_cadastro_empresas: {
        Row: {
          created_at: string
          empresa_id: string
          ferias_id: string
          id: string
          motivo_retencao: string | null
          redistribuida_em: string | null
          responsavel_original_user_id: string
          responsavel_temporario_nome: string | null
          responsavel_temporario_user_id: string
          retornada_em: string | null
          status: Database["public"]["Enums"]["ferias_empresa_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          empresa_id: string
          ferias_id: string
          id?: string
          motivo_retencao?: string | null
          redistribuida_em?: string | null
          responsavel_original_user_id: string
          responsavel_temporario_nome?: string | null
          responsavel_temporario_user_id: string
          retornada_em?: string | null
          status?: Database["public"]["Enums"]["ferias_empresa_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          empresa_id?: string
          ferias_id?: string
          id?: string
          motivo_retencao?: string | null
          redistribuida_em?: string | null
          responsavel_original_user_id?: string
          responsavel_temporario_nome?: string | null
          responsavel_temporario_user_id?: string
          retornada_em?: string | null
          status?: Database["public"]["Enums"]["ferias_empresa_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ferias_cadastro_empresas_ferias_id_fkey"
            columns: ["ferias_id"]
            isOneToOne: false
            referencedRelation: "ferias_cadastro"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_analise_execucao_itens: {
        Row: {
          comparado: boolean
          created_at: string
          diferenca: number | null
          divergencias: NonNullable<Json>
          empresa_cnpj: string | null
          empresa_codigo: string | null
          empresa_id: string
          empresa_nome: string | null
          erros: NonNullable<Json>
          excel_encontrado: boolean
          execucao_id: string
          financeiro_movimentacao_id: string | null
          hash_excel: string | null
          hash_pdf: string | null
          id: string
          mes_referencia: string
          nome_arquivo_excel: string | null
          nome_arquivo_pdf: string | null
          pagador_cnpj: string | null
          pagador_id: string | null
          pagador_nome: string | null
          pdf_encontrado: boolean
          periodo: string
          proxima_acao: string | null
          resultado_completo: Json | null
          status: string
          valor_excel: number | null
          valor_pdf: number | null
        }
        ComputedFields: never
        Insert: {
          comparado?: boolean
          created_at?: string
          diferenca?: number | null
          divergencias?: NonNullable<Json>
          empresa_cnpj?: string | null
          empresa_codigo?: string | null
          empresa_id: string
          empresa_nome?: string | null
          erros?: NonNullable<Json>
          excel_encontrado?: boolean
          execucao_id: string
          financeiro_movimentacao_id?: string | null
          hash_excel?: string | null
          hash_pdf?: string | null
          id?: string
          mes_referencia: string
          nome_arquivo_excel?: string | null
          nome_arquivo_pdf?: string | null
          pagador_cnpj?: string | null
          pagador_id?: string | null
          pagador_nome?: string | null
          pdf_encontrado?: boolean
          periodo: string
          proxima_acao?: string | null
          resultado_completo?: Json | null
          status: string
          valor_excel?: number | null
          valor_pdf?: number | null
        }
        Update: {
          comparado?: boolean
          created_at?: string
          diferenca?: number | null
          divergencias?: NonNullable<Json>
          empresa_cnpj?: string | null
          empresa_codigo?: string | null
          empresa_id?: string
          empresa_nome?: string | null
          erros?: NonNullable<Json>
          excel_encontrado?: boolean
          execucao_id?: string
          financeiro_movimentacao_id?: string | null
          hash_excel?: string | null
          hash_pdf?: string | null
          id?: string
          mes_referencia?: string
          nome_arquivo_excel?: string | null
          nome_arquivo_pdf?: string | null
          pagador_cnpj?: string | null
          pagador_id?: string | null
          pagador_nome?: string | null
          pdf_encontrado?: boolean
          periodo?: string
          proxima_acao?: string | null
          resultado_completo?: Json | null
          status?: string
          valor_excel?: number | null
          valor_pdf?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_analise_execucao_itens_execucao_id_fkey"
            columns: ["execucao_id"]
            isOneToOne: false
            referencedRelation: "financeiro_analise_execucoes"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_analise_execucoes: {
        Row: {
          aguardando_faturamento: number
          created_at: string
          divergentes: number
          erro_leitura: number
          executado_por: string | null
          executado_por_nome: string | null
          finalizada_em: string | null
          id: string
          iniciada_em: string
          mes_referencia: string
          ok: number
          periodo: string
          sem_ambos: number
          sem_excel: number
          sem_movimentacao: number
          sem_pdf: number
          status: string
          total: number
          updated_at: string
          valor_total_analisado: number
          valor_total_divergente: number
        }
        ComputedFields: never
        Insert: {
          aguardando_faturamento?: number
          created_at?: string
          divergentes?: number
          erro_leitura?: number
          executado_por?: string | null
          executado_por_nome?: string | null
          finalizada_em?: string | null
          id?: string
          iniciada_em?: string
          mes_referencia: string
          ok?: number
          periodo: string
          sem_ambos?: number
          sem_excel?: number
          sem_movimentacao?: number
          sem_pdf?: number
          status?: string
          total?: number
          updated_at?: string
          valor_total_analisado?: number
          valor_total_divergente?: number
        }
        Update: {
          aguardando_faturamento?: number
          created_at?: string
          divergentes?: number
          erro_leitura?: number
          executado_por?: string | null
          executado_por_nome?: string | null
          finalizada_em?: string | null
          id?: string
          iniciada_em?: string
          mes_referencia?: string
          ok?: number
          periodo?: string
          sem_ambos?: number
          sem_excel?: number
          sem_movimentacao?: number
          sem_pdf?: number
          status?: string
          total?: number
          updated_at?: string
          valor_total_analisado?: number
          valor_total_divergente?: number
        }
        Relationships: []
      }
      financeiro_analises: {
        Row: {
          analisado_por: string | null
          analisado_por_nome: string | null
          created_at: string
          data_analise: string
          divergencias: NonNullable<Json>
          empresa_id: string
          financeiro_movimentacao_id: string | null
          hash_excel: string | null
          hash_pdf: string | null
          id: string
          mensagem_final: string | null
          mes_referencia: string
          nome_arquivo_excel: string | null
          nome_arquivo_pdf: string | null
          pagador_cnpj: string | null
          pagador_id: string | null
          pagador_nome: string | null
          periodo: string
          qtd_excel_apartamento: number | null
          qtd_excel_enfermaria: number | null
          qtd_pdf_apartamento: number | null
          qtd_pdf_enfermaria: number | null
          resultado_completo: Json | null
          status_analise: string
          tipo_analise: string | null
          updated_at: string
          valor_excel_apartamento: number | null
          valor_excel_enfermaria: number | null
          valor_excel_exclusoes: number | null
          valor_excel_inclusoes: number | null
          valor_pdf_apartamento: number | null
          valor_pdf_enfermaria: number | null
          valor_pdf_exclusoes: number | null
          valor_pdf_inclusoes: number | null
        }
        ComputedFields: never
        Insert: {
          analisado_por?: string | null
          analisado_por_nome?: string | null
          created_at?: string
          data_analise?: string
          divergencias?: NonNullable<Json>
          empresa_id: string
          financeiro_movimentacao_id?: string | null
          hash_excel?: string | null
          hash_pdf?: string | null
          id?: string
          mensagem_final?: string | null
          mes_referencia: string
          nome_arquivo_excel?: string | null
          nome_arquivo_pdf?: string | null
          pagador_cnpj?: string | null
          pagador_id?: string | null
          pagador_nome?: string | null
          periodo: string
          qtd_excel_apartamento?: number | null
          qtd_excel_enfermaria?: number | null
          qtd_pdf_apartamento?: number | null
          qtd_pdf_enfermaria?: number | null
          resultado_completo?: Json | null
          status_analise?: string
          tipo_analise?: string | null
          updated_at?: string
          valor_excel_apartamento?: number | null
          valor_excel_enfermaria?: number | null
          valor_excel_exclusoes?: number | null
          valor_excel_inclusoes?: number | null
          valor_pdf_apartamento?: number | null
          valor_pdf_enfermaria?: number | null
          valor_pdf_exclusoes?: number | null
          valor_pdf_inclusoes?: number | null
        }
        Update: {
          analisado_por?: string | null
          analisado_por_nome?: string | null
          created_at?: string
          data_analise?: string
          divergencias?: NonNullable<Json>
          empresa_id?: string
          financeiro_movimentacao_id?: string | null
          hash_excel?: string | null
          hash_pdf?: string | null
          id?: string
          mensagem_final?: string | null
          mes_referencia?: string
          nome_arquivo_excel?: string | null
          nome_arquivo_pdf?: string | null
          pagador_cnpj?: string | null
          pagador_id?: string | null
          pagador_nome?: string | null
          periodo?: string
          qtd_excel_apartamento?: number | null
          qtd_excel_enfermaria?: number | null
          qtd_pdf_apartamento?: number | null
          qtd_pdf_enfermaria?: number | null
          resultado_completo?: Json | null
          status_analise?: string
          tipo_analise?: string | null
          updated_at?: string
          valor_excel_apartamento?: number | null
          valor_excel_enfermaria?: number | null
          valor_excel_exclusoes?: number | null
          valor_excel_inclusoes?: number | null
          valor_pdf_apartamento?: number | null
          valor_pdf_enfermaria?: number | null
          valor_pdf_exclusoes?: number | null
          valor_pdf_inclusoes?: number | null
        }
        Relationships: []
      }
      financeiro_aporte_parcelas: {
        Row: {
          aporte_id: string
          competencia: string
          empresa_id: string
          id: string
          numero: number
          valor: number
        }
        ComputedFields: never
        Insert: {
          aporte_id: string
          competencia: string
          empresa_id: string
          id?: string
          numero: number
          valor: number
        }
        Update: {
          aporte_id?: string
          competencia?: string
          empresa_id?: string
          id?: string
          numero?: number
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_aporte_parcelas_aporte_id_fkey"
            columns: ["aporte_id"]
            isOneToOne: false
            referencedRelation: "financeiro_aportes"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_aportes: {
        Row: {
          arquivo_id: string
          competencia_inicial: string
          created_at: string
          created_by: string | null
          empresa_id: string
          id: string
          parcelas: number
          valor_total: number
        }
        ComputedFields: never
        Insert: {
          arquivo_id: string
          competencia_inicial: string
          created_at?: string
          created_by?: string | null
          empresa_id: string
          id?: string
          parcelas: number
          valor_total: number
        }
        Update: {
          arquivo_id?: string
          competencia_inicial?: string
          created_at?: string
          created_by?: string | null
          empresa_id?: string
          id?: string
          parcelas?: number
          valor_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_aportes_arquivo_id_fkey"
            columns: ["arquivo_id"]
            isOneToOne: false
            referencedRelation: "financeiro_arquivos"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_arquivos: {
        Row: {
          anexo_financeiro_id: string | null
          bucket: string
          categoria: string
          cobranca_confirmada: boolean
          cobranca_confirmada_em: string | null
          cobranca_confirmada_por: string | null
          competencia: string
          created_at: string
          empresa_id: string
          extensao: string | null
          financeiro_movimentacao_id: string | null
          hash_arquivo: string | null
          id: string
          mime_type: string | null
          nome_armazenado: string
          nome_original: string
          observacao: string | null
          origem: string
          status: string
          storage_path: string
          tamanho_bytes: number | null
          updated_at: string
          uploaded_by: string | null
          uploaded_by_nome: string | null
          versao: number
          versao_de: string | null
        }
        ComputedFields: never
        Insert: {
          anexo_financeiro_id?: string | null
          bucket?: string
          categoria: string
          cobranca_confirmada?: boolean
          cobranca_confirmada_em?: string | null
          cobranca_confirmada_por?: string | null
          competencia: string
          created_at?: string
          empresa_id: string
          extensao?: string | null
          financeiro_movimentacao_id?: string | null
          hash_arquivo?: string | null
          id?: string
          mime_type?: string | null
          nome_armazenado: string
          nome_original: string
          observacao?: string | null
          origem?: string
          status?: string
          storage_path: string
          tamanho_bytes?: number | null
          updated_at?: string
          uploaded_by?: string | null
          uploaded_by_nome?: string | null
          versao?: number
          versao_de?: string | null
        }
        Update: {
          anexo_financeiro_id?: string | null
          bucket?: string
          categoria?: string
          cobranca_confirmada?: boolean
          cobranca_confirmada_em?: string | null
          cobranca_confirmada_por?: string | null
          competencia?: string
          created_at?: string
          empresa_id?: string
          extensao?: string | null
          financeiro_movimentacao_id?: string | null
          hash_arquivo?: string | null
          id?: string
          mime_type?: string | null
          nome_armazenado?: string
          nome_original?: string
          observacao?: string | null
          origem?: string
          status?: string
          storage_path?: string
          tamanho_bytes?: number | null
          updated_at?: string
          uploaded_by?: string | null
          uploaded_by_nome?: string | null
          versao?: number
          versao_de?: string | null
        }
        Relationships: []
      }
      financeiro_chip_grupos: {
        Row: {
          competencia: string
          created_at: string
          created_by: string | null
          empresa_ids: string[]
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          competencia: string
          created_at?: string
          created_by?: string | null
          empresa_ids?: string[]
          id?: string
          updated_at?: string
        }
        Update: {
          competencia?: string
          created_at?: string
          created_by?: string | null
          empresa_ids?: string[]
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      financeiro_chips_ocultos: {
        Row: {
          competencia: string
          empresa_id: string
          id: string
          ocultado_em: string
          status: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          competencia: string
          empresa_id: string
          id?: string
          ocultado_em?: string
          status?: string | null
          user_id: string
        }
        Update: {
          competencia?: string
          empresa_id?: string
          id?: string
          ocultado_em?: string
          status?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_chips_ocultos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_movimentacoes: {
        Row: {
          aguardando_nota_em: string | null
          boleto_confirmado_em: string | null
          boleto_confirmado_por: string | null
          boleto_dda: boolean
          cobranca_registrada: boolean
          created_at: string
          data_envio_nota: string | null
          data_prorrogacao: string | null
          data_vencimento: string | null
          dentro_prazo: boolean
          dia_emissao: number | null
          empresa_id: string
          enviado_por_user_id: string | null
          faturamento_iniciado_em: string | null
          faturamento_iniciado_por: string | null
          faturamento_iniciado_por_nome: string | null
          id: string
          mes_referencia: string
          motivo_prorrogacao: string | null
          observacao_prorrogacao: string | null
          observacoes: string | null
          periodo: string
          possui_prorrogacao: boolean
          responsavel: string | null
          tipo_analise: string
          tipo_cobranca: string | null
          tipo_lancamento: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aguardando_nota_em?: string | null
          boleto_confirmado_em?: string | null
          boleto_confirmado_por?: string | null
          boleto_dda?: boolean
          cobranca_registrada?: boolean
          created_at?: string
          data_envio_nota?: string | null
          data_prorrogacao?: string | null
          data_vencimento?: string | null
          dentro_prazo?: boolean
          dia_emissao?: number | null
          empresa_id: string
          enviado_por_user_id?: string | null
          faturamento_iniciado_em?: string | null
          faturamento_iniciado_por?: string | null
          faturamento_iniciado_por_nome?: string | null
          id?: string
          mes_referencia: string
          motivo_prorrogacao?: string | null
          observacao_prorrogacao?: string | null
          observacoes?: string | null
          periodo: string
          possui_prorrogacao?: boolean
          responsavel?: string | null
          tipo_analise?: string
          tipo_cobranca?: string | null
          tipo_lancamento?: string
          updated_at?: string
        }
        Update: {
          aguardando_nota_em?: string | null
          boleto_confirmado_em?: string | null
          boleto_confirmado_por?: string | null
          boleto_dda?: boolean
          cobranca_registrada?: boolean
          created_at?: string
          data_envio_nota?: string | null
          data_prorrogacao?: string | null
          data_vencimento?: string | null
          dentro_prazo?: boolean
          dia_emissao?: number | null
          empresa_id?: string
          enviado_por_user_id?: string | null
          faturamento_iniciado_em?: string | null
          faturamento_iniciado_por?: string | null
          faturamento_iniciado_por_nome?: string | null
          id?: string
          mes_referencia?: string
          motivo_prorrogacao?: string | null
          observacao_prorrogacao?: string | null
          observacoes?: string | null
          periodo?: string
          possui_prorrogacao?: boolean
          responsavel?: string | null
          tipo_analise?: string
          tipo_cobranca?: string | null
          tipo_lancamento?: string
          updated_at?: string
        }
        Relationships: []
      }
      financeiro_pagadores: {
        Row: {
          ativo: boolean
          cnpj: string | null
          created_at: string
          empresa_id: string
          id: string
          inativo_a_partir_de: string | null
          nome_pagador: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cnpj?: string | null
          created_at?: string
          empresa_id: string
          id?: string
          inativo_a_partir_de?: string | null
          nome_pagador: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          cnpj?: string | null
          created_at?: string
          empresa_id?: string
          id?: string
          inativo_a_partir_de?: string | null
          nome_pagador?: string
          updated_at?: string
        }
        Relationships: []
      }
      fora_prazo_exclusoes: {
        Row: {
          created_at: string
          empresa_id: string
          id: string
          mes_referencia: string
          motivo: string | null
          periodo: string
          removido_por: string | null
          removido_por_nome: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          empresa_id: string
          id?: string
          mes_referencia: string
          motivo?: string | null
          periodo: string
          removido_por?: string | null
          removido_por_nome?: string | null
        }
        Update: {
          created_at?: string
          empresa_id?: string
          id?: string
          mes_referencia?: string
          motivo?: string | null
          periodo?: string
          removido_por?: string | null
          removido_por_nome?: string | null
        }
        Relationships: []
      }
      grupos_financeiros: {
        Row: {
          atualizado_por_id: string | null
          atualizado_por_nome: string | null
          contrato_principal_empresa_id: string | null
          created_at: string
          criado_por_id: string | null
          criado_por_nome: string | null
          dia_vencimento: number | null
          forma_pagamento: string | null
          forma_pagamento_compartilhada: boolean
          id: string
          nome_grupo: string
          observacao: string | null
          status: string
          updated_at: string
          vencimento_compartilhado: boolean
        }
        ComputedFields: never
        Insert: {
          atualizado_por_id?: string | null
          atualizado_por_nome?: string | null
          contrato_principal_empresa_id?: string | null
          created_at?: string
          criado_por_id?: string | null
          criado_por_nome?: string | null
          dia_vencimento?: number | null
          forma_pagamento?: string | null
          forma_pagamento_compartilhada?: boolean
          id?: string
          nome_grupo: string
          observacao?: string | null
          status?: string
          updated_at?: string
          vencimento_compartilhado?: boolean
        }
        Update: {
          atualizado_por_id?: string | null
          atualizado_por_nome?: string | null
          contrato_principal_empresa_id?: string | null
          created_at?: string
          criado_por_id?: string | null
          criado_por_nome?: string | null
          dia_vencimento?: number | null
          forma_pagamento?: string | null
          forma_pagamento_compartilhada?: boolean
          id?: string
          nome_grupo?: string
          observacao?: string | null
          status?: string
          updated_at?: string
          vencimento_compartilhado?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "grupos_financeiros_contrato_principal_empresa_id_fkey"
            columns: ["contrato_principal_empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      grupos_financeiros_auditoria: {
        Row: {
          acao: string
          contrato_origem_id: string | null
          contratos_impactados: string[] | null
          dados_anteriores: Json | null
          dados_novos: Json | null
          data_hora: string
          descricao: string | null
          grupo_id: string | null
          id: string
          usuario_id: string | null
          usuario_nome: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          contrato_origem_id?: string | null
          contratos_impactados?: string[] | null
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          data_hora?: string
          descricao?: string | null
          grupo_id?: string | null
          id?: string
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Update: {
          acao?: string
          contrato_origem_id?: string | null
          contratos_impactados?: string[] | null
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          data_hora?: string
          descricao?: string | null
          grupo_id?: string | null
          id?: string
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "grupos_financeiros_auditoria_grupo_id_fkey"
            columns: ["grupo_id"]
            isOneToOne: false
            referencedRelation: "grupos_financeiros"
            referencedColumns: ["id"]
          },
        ]
      }
      grupos_financeiros_contratos: {
        Row: {
          adicionado_em: string
          adicionado_por_id: string | null
          adicionado_por_nome: string | null
          ativo: boolean
          cnpj: string | null
          codigo_contrato: string | null
          created_at: string
          empresa_id: string
          grupo_id: string
          id: string
          nome_empresa: string | null
          removido_em: string | null
          removido_por_id: string | null
          removido_por_nome: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          adicionado_em?: string
          adicionado_por_id?: string | null
          adicionado_por_nome?: string | null
          ativo?: boolean
          cnpj?: string | null
          codigo_contrato?: string | null
          created_at?: string
          empresa_id: string
          grupo_id: string
          id?: string
          nome_empresa?: string | null
          removido_em?: string | null
          removido_por_id?: string | null
          removido_por_nome?: string | null
          updated_at?: string
        }
        Update: {
          adicionado_em?: string
          adicionado_por_id?: string | null
          adicionado_por_nome?: string | null
          ativo?: boolean
          cnpj?: string | null
          codigo_contrato?: string | null
          created_at?: string
          empresa_id?: string
          grupo_id?: string
          id?: string
          nome_empresa?: string | null
          removido_em?: string | null
          removido_por_id?: string | null
          removido_por_nome?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "grupos_financeiros_contratos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grupos_financeiros_contratos_grupo_id_fkey"
            columns: ["grupo_id"]
            isOneToOne: false
            referencedRelation: "grupos_financeiros"
            referencedColumns: ["id"]
          },
        ]
      }
      historicos_financeiros: {
        Row: {
          competencia: string
          created_at: string
          data_geracao: string
          empresa_id: string
          financeiro_movimentacao_id: string
          id: string
          motivo_prorrogacao: string | null
          periodo: string
          prorrogado: boolean
          texto_historico: string
          updated_at: string
          usuario_geracao: string | null
          usuario_geracao_nome: string | null
          vencimento_utilizado: string | null
        }
        ComputedFields: never
        Insert: {
          competencia: string
          created_at?: string
          data_geracao?: string
          empresa_id: string
          financeiro_movimentacao_id: string
          id?: string
          motivo_prorrogacao?: string | null
          periodo: string
          prorrogado?: boolean
          texto_historico: string
          updated_at?: string
          usuario_geracao?: string | null
          usuario_geracao_nome?: string | null
          vencimento_utilizado?: string | null
        }
        Update: {
          competencia?: string
          created_at?: string
          data_geracao?: string
          empresa_id?: string
          financeiro_movimentacao_id?: string
          id?: string
          motivo_prorrogacao?: string | null
          periodo?: string
          prorrogado?: boolean
          texto_historico?: string
          updated_at?: string
          usuario_geracao?: string | null
          usuario_geracao_nome?: string | null
          vencimento_utilizado?: string | null
        }
        Relationships: []
      }
      honda_exclusoes: {
        Row: {
          concluido: boolean
          cpf: string
          created_at: string
          data_demissao: string
          id: string
          importado_em: string
          importado_por: string | null
          motivo: string | null
          nome_beneficiario: string
          sequencia: string | null
          tipo_operacao: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          concluido?: boolean
          cpf: string
          created_at?: string
          data_demissao: string
          id?: string
          importado_em?: string
          importado_por?: string | null
          motivo?: string | null
          nome_beneficiario: string
          sequencia?: string | null
          tipo_operacao?: string | null
          updated_at?: string
        }
        Update: {
          concluido?: boolean
          cpf?: string
          created_at?: string
          data_demissao?: string
          id?: string
          importado_em?: string
          importado_por?: string | null
          motivo?: string | null
          nome_beneficiario?: string
          sequencia?: string | null
          tipo_operacao?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      implantacao_alertas: {
        Row: {
          created_at: string
          criado_por: string | null
          criado_por_nome: string | null
          destinatario_role: string
          destinatario_user_id: string | null
          empresa_nome: string | null
          finalizado_em: string | null
          id: string
          implantacao_id: string
          mensagem: string | null
          status: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          destinatario_role: string
          destinatario_user_id?: string | null
          empresa_nome?: string | null
          finalizado_em?: string | null
          id?: string
          implantacao_id: string
          mensagem?: string | null
          status?: string
          tipo: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          destinatario_role?: string
          destinatario_user_id?: string | null
          empresa_nome?: string | null
          finalizado_em?: string | null
          id?: string
          implantacao_id?: string
          mensagem?: string | null
          status?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: []
      }
      implantacao_anexos: {
        Row: {
          created_at: string
          empresa_id: string | null
          id: string
          implantacao_id: string | null
          mime_type: string | null
          nome_arquivo: string
          storage_path: string
          tamanho_bytes: number | null
          tipo: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          empresa_id?: string | null
          id?: string
          implantacao_id?: string | null
          mime_type?: string | null
          nome_arquivo: string
          storage_path: string
          tamanho_bytes?: number | null
          tipo?: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          empresa_id?: string | null
          id?: string
          implantacao_id?: string | null
          mime_type?: string | null
          nome_arquivo?: string
          storage_path?: string
          tamanho_bytes?: number | null
          tipo?: string
          uploaded_by?: string | null
        }
        Relationships: []
      }
      implantacao_logs: {
        Row: {
          acao: string
          created_at: string
          detalhes: Json | null
          id: string
          implantacao_id: string
          user_id: string | null
          user_nome: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          created_at?: string
          detalhes?: Json | null
          id?: string
          implantacao_id: string
          user_id?: string | null
          user_nome?: string | null
        }
        Update: {
          acao?: string
          created_at?: string
          detalhes?: Json | null
          id?: string
          implantacao_id?: string
          user_id?: string | null
          user_nome?: string | null
        }
        Relationships: []
      }
      implantacoes_contratos: {
        Row: {
          acomodacao: string | null
          analise_contrato: Json | null
          analise_contrato_em: string | null
          aprovado_em: string | null
          aprovado_por: string | null
          aprovado_por_nome: string | null
          cep: string | null
          cnpj: string | null
          codigo_contrato: string | null
          corretora: string | null
          created_at: string
          created_by: string | null
          created_by_nome: string | null
          data_corte: number | null
          data_vencimento: string | null
          data_vigencia: string | null
          dia_movimentacao: number | null
          emails_contrato: string | null
          empresa_id: string | null
          endereco: string | null
          enviado_cadastro_em: string | null
          enviado_diretoria_em: string | null
          enviado_diretoria_por: string | null
          enviado_diretoria_por_nome: string | null
          etapa_atual: number
          extracao_anexo1: Json | null
          extracao_anexo1_em: string | null
          extracao_anexo1_texto: Json | null
          extracao_anexo1_texto_em: string | null
          faixas_etarias: Json | null
          grupo_contrato: string | null
          id: string
          implantado_em: string | null
          implantado_por: string | null
          implantado_por_nome: string | null
          inicio_atendimento: string | null
          inscricao_estadual: string | null
          inscricao_municipal: string | null
          modalidade: string | null
          motivo_correcao: string | null
          nome_empresa: string | null
          observacao_diretoria: string | null
          percentual_agenciamento: number | null
          percentual_vitalicio: number | null
          periodo_movimentacao: string | null
          progresso: number
          relatorio_validacao: Json | null
          responsavel_cadastro_nome: string | null
          responsavel_cadastro_user_id: string | null
          status: Database["public"]["Enums"]["implantacao_status"]
          telefone: string | null
          ticket: string | null
          ticket_auto_sync: boolean
          tipo_contrato: string | null
          total_vidas: number | null
          updated_at: string
          validacao_cruzada_em: string | null
          valor_apartamento_centavos: number | null
          valor_enfermaria_centavos: number | null
          vidas_apartamento: number | null
          vidas_dependentes: number | null
          vidas_enfermaria: number | null
          vidas_titulares: number | null
        }
        ComputedFields: never
        Insert: {
          acomodacao?: string | null
          analise_contrato?: Json | null
          analise_contrato_em?: string | null
          aprovado_em?: string | null
          aprovado_por?: string | null
          aprovado_por_nome?: string | null
          cep?: string | null
          cnpj?: string | null
          codigo_contrato?: string | null
          corretora?: string | null
          created_at?: string
          created_by?: string | null
          created_by_nome?: string | null
          data_corte?: number | null
          data_vencimento?: string | null
          data_vigencia?: string | null
          dia_movimentacao?: number | null
          emails_contrato?: string | null
          empresa_id?: string | null
          endereco?: string | null
          enviado_cadastro_em?: string | null
          enviado_diretoria_em?: string | null
          enviado_diretoria_por?: string | null
          enviado_diretoria_por_nome?: string | null
          etapa_atual?: number
          extracao_anexo1?: Json | null
          extracao_anexo1_em?: string | null
          extracao_anexo1_texto?: Json | null
          extracao_anexo1_texto_em?: string | null
          faixas_etarias?: Json | null
          grupo_contrato?: string | null
          id?: string
          implantado_em?: string | null
          implantado_por?: string | null
          implantado_por_nome?: string | null
          inicio_atendimento?: string | null
          inscricao_estadual?: string | null
          inscricao_municipal?: string | null
          modalidade?: string | null
          motivo_correcao?: string | null
          nome_empresa?: string | null
          observacao_diretoria?: string | null
          percentual_agenciamento?: number | null
          percentual_vitalicio?: number | null
          periodo_movimentacao?: string | null
          progresso?: number
          relatorio_validacao?: Json | null
          responsavel_cadastro_nome?: string | null
          responsavel_cadastro_user_id?: string | null
          status?: Database["public"]["Enums"]["implantacao_status"]
          telefone?: string | null
          ticket?: string | null
          ticket_auto_sync?: boolean
          tipo_contrato?: string | null
          total_vidas?: number | null
          updated_at?: string
          validacao_cruzada_em?: string | null
          valor_apartamento_centavos?: number | null
          valor_enfermaria_centavos?: number | null
          vidas_apartamento?: number | null
          vidas_dependentes?: number | null
          vidas_enfermaria?: number | null
          vidas_titulares?: number | null
        }
        Update: {
          acomodacao?: string | null
          analise_contrato?: Json | null
          analise_contrato_em?: string | null
          aprovado_em?: string | null
          aprovado_por?: string | null
          aprovado_por_nome?: string | null
          cep?: string | null
          cnpj?: string | null
          codigo_contrato?: string | null
          corretora?: string | null
          created_at?: string
          created_by?: string | null
          created_by_nome?: string | null
          data_corte?: number | null
          data_vencimento?: string | null
          data_vigencia?: string | null
          dia_movimentacao?: number | null
          emails_contrato?: string | null
          empresa_id?: string | null
          endereco?: string | null
          enviado_cadastro_em?: string | null
          enviado_diretoria_em?: string | null
          enviado_diretoria_por?: string | null
          enviado_diretoria_por_nome?: string | null
          etapa_atual?: number
          extracao_anexo1?: Json | null
          extracao_anexo1_em?: string | null
          extracao_anexo1_texto?: Json | null
          extracao_anexo1_texto_em?: string | null
          faixas_etarias?: Json | null
          grupo_contrato?: string | null
          id?: string
          implantado_em?: string | null
          implantado_por?: string | null
          implantado_por_nome?: string | null
          inicio_atendimento?: string | null
          inscricao_estadual?: string | null
          inscricao_municipal?: string | null
          modalidade?: string | null
          motivo_correcao?: string | null
          nome_empresa?: string | null
          observacao_diretoria?: string | null
          percentual_agenciamento?: number | null
          percentual_vitalicio?: number | null
          periodo_movimentacao?: string | null
          progresso?: number
          relatorio_validacao?: Json | null
          responsavel_cadastro_nome?: string | null
          responsavel_cadastro_user_id?: string | null
          status?: Database["public"]["Enums"]["implantacao_status"]
          telefone?: string | null
          ticket?: string | null
          ticket_auto_sync?: boolean
          tipo_contrato?: string | null
          total_vidas?: number | null
          updated_at?: string
          validacao_cruzada_em?: string | null
          valor_apartamento_centavos?: number | null
          valor_enfermaria_centavos?: number | null
          vidas_apartamento?: number | null
          vidas_dependentes?: number | null
          vidas_enfermaria?: number | null
          vidas_titulares?: number | null
        }
        Relationships: []
      }
      importacoes: {
        Row: {
          created_at: string
          id: string
          importado_por: string | null
          importado_por_nome: string | null
          nome_arquivo: string
          total_registros: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          importado_por?: string | null
          importado_por_nome?: string | null
          nome_arquivo: string
          total_registros?: number
        }
        Update: {
          created_at?: string
          id?: string
          importado_por?: string | null
          importado_por_nome?: string | null
          nome_arquivo?: string
          total_registros?: number
        }
        Relationships: []
      }
      inclusoes_vigencia: {
        Row: {
          beneficiario_nome: string | null
          contrato_id: string
          cpf: string
          created_at: string
          criado_por: string | null
          data_adesao: string
          data_identificacao: string
          empresa_id: string
          fechamento_id: string
          id: string
          origem: string
          status: string
        }
        ComputedFields: never
        Insert: {
          beneficiario_nome?: string | null
          contrato_id: string
          cpf: string
          created_at?: string
          criado_por?: string | null
          data_adesao: string
          data_identificacao?: string
          empresa_id: string
          fechamento_id: string
          id?: string
          origem?: string
          status?: string
        }
        Update: {
          beneficiario_nome?: string | null
          contrato_id?: string
          cpf?: string
          created_at?: string
          criado_por?: string | null
          data_adesao?: string
          data_identificacao?: string
          empresa_id?: string
          fechamento_id?: string
          id?: string
          origem?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "inclusoes_vigencia_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inclusoes_vigencia_fechamento_id_fkey"
            columns: ["fechamento_id"]
            isOneToOne: false
            referencedRelation: "movimentacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      indicador_metas: {
        Row: {
          atencao: number
          critico: number
          descricao: string | null
          direcao: string
          id: string
          indicador: string
          label: string
          meta: number
          unidade: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          atencao: number
          critico: number
          descricao?: string | null
          direcao?: string
          id?: string
          indicador: string
          label: string
          meta: number
          unidade?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          atencao?: number
          critico?: number
          descricao?: string | null
          direcao?: string
          id?: string
          indicador?: string
          label?: string
          meta?: number
          unidade?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      lock_desbloqueios: {
        Row: {
          expira_em: string
          lock_key: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          expira_em: string
          lock_key: string
          user_id: string
        }
        Update: {
          expira_em?: string
          lock_key?: string
          user_id?: string
        }
        Relationships: []
      }
      mailing_brindes: {
        Row: {
          cargo: string | null
          cep: string | null
          cidade: string | null
          contato_nome: string | null
          created_at: string
          created_by: string | null
          data_nascimento: string | null
          email: string | null
          empresa_nome: string
          endereco: string | null
          entregue_em: string | null
          enviado_em: string | null
          executiva: string | null
          id: string
          observacoes: string | null
          rastreio_codigo: string | null
          status: string
          telefone: string | null
          tipo_cesta: string | null
          transportadora: string | null
          uf: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cargo?: string | null
          cep?: string | null
          cidade?: string | null
          contato_nome?: string | null
          created_at?: string
          created_by?: string | null
          data_nascimento?: string | null
          email?: string | null
          empresa_nome: string
          endereco?: string | null
          entregue_em?: string | null
          enviado_em?: string | null
          executiva?: string | null
          id?: string
          observacoes?: string | null
          rastreio_codigo?: string | null
          status?: string
          telefone?: string | null
          tipo_cesta?: string | null
          transportadora?: string | null
          uf?: string | null
          updated_at?: string
        }
        Update: {
          cargo?: string | null
          cep?: string | null
          cidade?: string | null
          contato_nome?: string | null
          created_at?: string
          created_by?: string | null
          data_nascimento?: string | null
          email?: string | null
          empresa_nome?: string
          endereco?: string | null
          entregue_em?: string | null
          enviado_em?: string | null
          executiva?: string | null
          id?: string
          observacoes?: string | null
          rastreio_codigo?: string | null
          status?: string
          telefone?: string | null
          tipo_cesta?: string | null
          transportadora?: string | null
          uf?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      movimentacao_email_envios: {
        Row: {
          anexos: NonNullable<Json>
          assunto: string
          cc: string | null
          cenario: string
          cenario_sugerido: string
          competencia: string | null
          contrato: string | null
          corpo: string
          destinatarios: string
          editado_no_envio: boolean
          empresa_id: string | null
          empresa_nome: string | null
          enviado_em: string
          envio_id: string
          id: string
          justificativa: string | null
          modelo: string
          modelo_id: string | null
          modelo_versao: number | null
          motivo_alteracao: string | null
          movimentacao_id: string
          periodo: string | null
          usuario_id: string | null
          usuario_nome: string | null
        }
        ComputedFields: never
        Insert: {
          anexos?: NonNullable<Json>
          assunto: string
          cc?: string | null
          cenario: string
          cenario_sugerido: string
          competencia?: string | null
          contrato?: string | null
          corpo: string
          destinatarios: string
          editado_no_envio?: boolean
          empresa_id?: string | null
          empresa_nome?: string | null
          enviado_em?: string
          envio_id: string
          id?: string
          justificativa?: string | null
          modelo: string
          modelo_id?: string | null
          modelo_versao?: number | null
          motivo_alteracao?: string | null
          movimentacao_id: string
          periodo?: string | null
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Update: {
          anexos?: NonNullable<Json>
          assunto?: string
          cc?: string | null
          cenario?: string
          cenario_sugerido?: string
          competencia?: string | null
          contrato?: string | null
          corpo?: string
          destinatarios?: string
          editado_no_envio?: boolean
          empresa_id?: string | null
          empresa_nome?: string | null
          enviado_em?: string
          envio_id?: string
          id?: string
          justificativa?: string | null
          modelo?: string
          modelo_id?: string | null
          modelo_versao?: number | null
          motivo_alteracao?: string | null
          movimentacao_id?: string
          periodo?: string | null
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Relationships: []
      }
      movimentacao_fechamento_historico: {
        Row: {
          anexo_id: string | null
          competencia: string
          contrato: string
          criado_em: string
          evento: string
          id: string
          movimentacao_id: string
          nome_arquivo: string | null
          origem: string
          pendencias: string[]
          periodo: string | null
          tipo_relatorio: string | null
          usuario_id: string
          usuario_nome: string
        }
        ComputedFields: never
        Insert: {
          anexo_id?: string | null
          competencia?: string
          contrato?: string
          criado_em?: string
          evento: string
          id?: string
          movimentacao_id: string
          nome_arquivo?: string | null
          origem?: string
          pendencias?: string[]
          periodo?: string | null
          tipo_relatorio?: string | null
          usuario_id?: string
          usuario_nome?: string
        }
        Update: {
          anexo_id?: string | null
          competencia?: string
          contrato?: string
          criado_em?: string
          evento?: string
          id?: string
          movimentacao_id?: string
          nome_arquivo?: string | null
          origem?: string
          pendencias?: string[]
          periodo?: string | null
          tipo_relatorio?: string | null
          usuario_id?: string
          usuario_nome?: string
        }
        Relationships: []
      }
      movimentacao_financeira: {
        Row: {
          created_at: string
          data: string
          descricao: string | null
          empresa_id: string
          id: string
          tipo: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data?: string
          descricao?: string | null
          empresa_id: string
          id?: string
          tipo: string
          valor: number
        }
        Update: {
          created_at?: string
          data?: string
          descricao?: string | null
          empresa_id?: string
          id?: string
          tipo?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "movimentacao_financeira_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      movimentacao_relatorio_arquivos: {
        Row: {
          created_at: string
          id: string
          mime_type: string | null
          movimentacao_id: string
          nome_arquivo: string
          storage_path: string
          tamanho_bytes: number
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          mime_type?: string | null
          movimentacao_id: string
          nome_arquivo: string
          storage_path: string
          tamanho_bytes: number
          uploaded_by?: string
        }
        Update: {
          created_at?: string
          id?: string
          mime_type?: string | null
          movimentacao_id?: string
          nome_arquivo?: string
          storage_path?: string
          tamanho_bytes?: number
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "movimentacao_relatorio_arquivos_movimentacao_id_fkey"
            columns: ["movimentacao_id"]
            isOneToOne: false
            referencedRelation: "movimentacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      movimentacao_relatorio_envios: {
        Row: {
          enviado_em: string
          enviado_por: string
          envio_id: string
          id: string
          movimentacao_id: string
          nome_remetente: string | null
          principal_movimentacao_id: string
        }
        ComputedFields: never
        Insert: {
          enviado_em?: string
          enviado_por: string
          envio_id: string
          id?: string
          movimentacao_id: string
          nome_remetente?: string | null
          principal_movimentacao_id: string
        }
        Update: {
          enviado_em?: string
          enviado_por?: string
          envio_id?: string
          id?: string
          movimentacao_id?: string
          nome_remetente?: string | null
          principal_movimentacao_id?: string
        }
        Relationships: []
      }
      movimentacao_relatorios: {
        Row: {
          atualizado_em: string
          atualizado_por: string
          cc: string
          confirmacao: string
          data_envio: string | null
          destinatarios: string
          movimentacao_id: string
          observacoes: string
          status: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por?: string
          cc?: string
          confirmacao?: string
          data_envio?: string | null
          destinatarios?: string
          movimentacao_id: string
          observacoes?: string
          status?: string
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string
          cc?: string
          confirmacao?: string
          data_envio?: string | null
          destinatarios?: string
          movimentacao_id?: string
          observacoes?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "movimentacao_relatorios_movimentacao_id_fkey"
            columns: ["movimentacao_id"]
            isOneToOne: true
            referencedRelation: "movimentacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      movimentacao_suspensos_encaminhamentos: {
        Row: {
          codigo_contrato: string | null
          empresa_id: string
          empresa_nome: string
          encaminhado_em: string
          encaminhado_por: string | null
          encaminhado_por_nome: string
          financeiro_movimentacao_id: string | null
          id: string
          mes_referencia: string
          movimentacao_id: string | null
          observacao: string | null
          periodo: string
          reativado_em: string | null
          resolvido_em: string | null
          situacao: string
          status: string
        }
        ComputedFields: never
        Insert: {
          codigo_contrato?: string | null
          empresa_id: string
          empresa_nome: string
          encaminhado_em?: string
          encaminhado_por?: string | null
          encaminhado_por_nome?: string
          financeiro_movimentacao_id?: string | null
          id?: string
          mes_referencia: string
          movimentacao_id?: string | null
          observacao?: string | null
          periodo: string
          reativado_em?: string | null
          resolvido_em?: string | null
          situacao?: string
          status?: string
        }
        Update: {
          codigo_contrato?: string | null
          empresa_id?: string
          empresa_nome?: string
          encaminhado_em?: string
          encaminhado_por?: string | null
          encaminhado_por_nome?: string
          financeiro_movimentacao_id?: string | null
          id?: string
          mes_referencia?: string
          movimentacao_id?: string | null
          observacao?: string | null
          periodo?: string
          reativado_em?: string | null
          resolvido_em?: string | null
          situacao?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "movimentacao_suspensos_encaminhamentos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      movimentacoes: {
        Row: {
          cc_email: string | null
          created_at: string
          data_envio_empresa: string | null
          data_envio_financeiro: string | null
          data_retorno_empresa: string | null
          dentro_prazo: boolean | null
          empresa_id: string
          id: string
          mes_referencia: string
          motivo_fechamento_sem_ok: string | null
          observacoes: string | null
          periodo: string
          responsavel_movimentacao: string | null
          tipo_movimentacao: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cc_email?: string | null
          created_at?: string
          data_envio_empresa?: string | null
          data_envio_financeiro?: string | null
          data_retorno_empresa?: string | null
          dentro_prazo?: boolean | null
          empresa_id: string
          id?: string
          mes_referencia: string
          motivo_fechamento_sem_ok?: string | null
          observacoes?: string | null
          periodo: string
          responsavel_movimentacao?: string | null
          tipo_movimentacao?: string | null
          updated_at?: string
        }
        Update: {
          cc_email?: string | null
          created_at?: string
          data_envio_empresa?: string | null
          data_envio_financeiro?: string | null
          data_retorno_empresa?: string | null
          dentro_prazo?: boolean | null
          empresa_id?: string
          id?: string
          mes_referencia?: string
          motivo_fechamento_sem_ok?: string | null
          observacoes?: string | null
          periodo?: string
          responsavel_movimentacao?: string | null
          tipo_movimentacao?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "movimentacoes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      natal_config: {
        Row: {
          id: boolean
          mensagem: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          mensagem?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: boolean
          mensagem?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      nfse_central_config: {
        Row: {
          auto_anexar_reais: boolean
          id: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auto_anexar_reais?: boolean
          id?: number
          updated_at?: string
        }
        Update: {
          auto_anexar_reais?: boolean
          id?: number
          updated_at?: string
        }
        Relationships: []
      }
      nfse_central_credenciais: {
        Row: {
          created_at: string
          criada_por: string | null
          id: string
          nome: string
          revogada_em: string | null
          revogada_por: string | null
          token_hash: string
          ultimo_uso_em: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criada_por?: string | null
          id?: string
          nome: string
          revogada_em?: string | null
          revogada_por?: string | null
          token_hash: string
          ultimo_uso_em?: string | null
        }
        Update: {
          created_at?: string
          criada_por?: string | null
          id?: string
          nome?: string
          revogada_em?: string | null
          revogada_por?: string | null
          token_hash?: string
          ultimo_uso_em?: string | null
        }
        Relationships: []
      }
      nfse_recebimentos: {
        Row: {
          anexo_financeiro_id: string | null
          chave_acesso: string
          chave_validacao: string | null
          cnpj_prestador: string
          cnpj_tomador: string
          competencia_fiscal: string | null
          created_at: string
          diferenca_centavos: number | null
          documento_origem_id: string | null
          emitida_em: string
          entrega_id: string
          estado: string
          faturamento_revisao: string | null
          gerador_versao: string | null
          homologacao: boolean
          id: string
          motivo: string | null
          movimentacao_destino_id: string | null
          movimentacao_sugerida_id: string | null
          nome_arquivo: string | null
          numero_nfse: string | null
          origem: string
          pdf_sha256: string
          pdf_tamanho_bytes: number
          pdf_tipo: string | null
          proxima_tentativa_em: string
          reservado_ate: string | null
          status_observado: string | null
          storage_path: string | null
          tentativas: number
          updated_at: string
          validacao: Json | null
          validado_em: string | null
          validado_por: string | null
          validador_versao: string | null
          valor_excel_centavos: number | null
          valor_pdf_centavos: number | null
        }
        ComputedFields: never
        Insert: {
          anexo_financeiro_id?: string | null
          chave_acesso: string
          chave_validacao?: string | null
          cnpj_prestador: string
          cnpj_tomador: string
          competencia_fiscal?: string | null
          created_at?: string
          diferenca_centavos?: number | null
          documento_origem_id?: string | null
          emitida_em: string
          entrega_id: string
          estado?: string
          faturamento_revisao?: string | null
          gerador_versao?: string | null
          homologacao?: boolean
          id?: string
          motivo?: string | null
          movimentacao_destino_id?: string | null
          movimentacao_sugerida_id?: string | null
          nome_arquivo?: string | null
          numero_nfse?: string | null
          origem?: string
          pdf_sha256: string
          pdf_tamanho_bytes: number
          pdf_tipo?: string | null
          proxima_tentativa_em?: string
          reservado_ate?: string | null
          status_observado?: string | null
          storage_path?: string | null
          tentativas?: number
          updated_at?: string
          validacao?: Json | null
          validado_em?: string | null
          validado_por?: string | null
          validador_versao?: string | null
          valor_excel_centavos?: number | null
          valor_pdf_centavos?: number | null
        }
        Update: {
          anexo_financeiro_id?: string | null
          chave_acesso?: string
          chave_validacao?: string | null
          cnpj_prestador?: string
          cnpj_tomador?: string
          competencia_fiscal?: string | null
          created_at?: string
          diferenca_centavos?: number | null
          documento_origem_id?: string | null
          emitida_em?: string
          entrega_id?: string
          estado?: string
          faturamento_revisao?: string | null
          gerador_versao?: string | null
          homologacao?: boolean
          id?: string
          motivo?: string | null
          movimentacao_destino_id?: string | null
          movimentacao_sugerida_id?: string | null
          nome_arquivo?: string | null
          numero_nfse?: string | null
          origem?: string
          pdf_sha256?: string
          pdf_tamanho_bytes?: number
          pdf_tipo?: string | null
          proxima_tentativa_em?: string
          reservado_ate?: string | null
          status_observado?: string | null
          storage_path?: string | null
          tentativas?: number
          updated_at?: string
          validacao?: Json | null
          validado_em?: string | null
          validado_por?: string | null
          validador_versao?: string | null
          valor_excel_centavos?: number | null
          valor_pdf_centavos?: number | null
        }
        Relationships: []
      }
      notificacoes: {
        Row: {
          codigo_contrato: string | null
          created_at: string
          data_implantacao: string | null
          empresa_id: string
          id: string
          nome_empresa: string
          responsavel_contrato: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          codigo_contrato?: string | null
          created_at?: string
          data_implantacao?: string | null
          empresa_id: string
          id?: string
          nome_empresa: string
          responsavel_contrato?: string | null
          tipo: string
        }
        Update: {
          codigo_contrato?: string | null
          created_at?: string
          data_implantacao?: string | null
          empresa_id?: string
          id?: string
          nome_empresa?: string
          responsavel_contrato?: string | null
          tipo?: string
        }
        Relationships: []
      }
      notificacoes_lidas: {
        Row: {
          created_at: string
          id: string
          notificacao_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          notificacao_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          notificacao_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notificacoes_lidas_notificacao_id_fkey"
            columns: ["notificacao_id"]
            isOneToOne: false
            referencedRelation: "notificacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      notificacoes_saude: {
        Row: {
          campanha: string | null
          created_at: string
          data_evento: string | null
          empresa_id: string | null
          event_id: string
          event_source: string
          event_type: string
          executiva: string | null
          hora_fim: string | null
          hora_inicio: string | null
          id: string
          local: string | null
          mensagem: string | null
          motivo_cancelamento: string | null
          nome_empresa: string
          responsavel: string | null
          status_notif: string
          tema: string | null
          titulo: string
        }
        ComputedFields: never
        Insert: {
          campanha?: string | null
          created_at?: string
          data_evento?: string | null
          empresa_id?: string | null
          event_id: string
          event_source: string
          event_type: string
          executiva?: string | null
          hora_fim?: string | null
          hora_inicio?: string | null
          id?: string
          local?: string | null
          mensagem?: string | null
          motivo_cancelamento?: string | null
          nome_empresa: string
          responsavel?: string | null
          status_notif: string
          tema?: string | null
          titulo: string
        }
        Update: {
          campanha?: string | null
          created_at?: string
          data_evento?: string | null
          empresa_id?: string | null
          event_id?: string
          event_source?: string
          event_type?: string
          executiva?: string | null
          hora_fim?: string | null
          hora_inicio?: string | null
          id?: string
          local?: string | null
          mensagem?: string | null
          motivo_cancelamento?: string | null
          nome_empresa?: string
          responsavel?: string | null
          status_notif?: string
          tema?: string | null
          titulo?: string
        }
        Relationships: []
      }
      notificacoes_saude_lidas: {
        Row: {
          created_at: string
          id: string
          notificacao_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          notificacao_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          notificacao_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notificacoes_saude_lidas_notificacao_id_fkey"
            columns: ["notificacao_id"]
            isOneToOne: false
            referencedRelation: "notificacoes_saude"
            referencedColumns: ["id"]
          },
        ]
      }
      orbit_envios: {
        Row: {
          competencia: string | null
          contrato: string | null
          created_at: string
          empresa_nome: string
          enviado_em: string
          enviado_por: string | null
          id: string
          orbit_user: string
        }
        ComputedFields: never
        Insert: {
          competencia?: string | null
          contrato?: string | null
          created_at?: string
          empresa_nome: string
          enviado_em?: string
          enviado_por?: string | null
          id?: string
          orbit_user: string
        }
        Update: {
          competencia?: string | null
          contrato?: string | null
          created_at?: string
          empresa_nome?: string
          enviado_em?: string
          enviado_por?: string | null
          id?: string
          orbit_user?: string
        }
        Relationships: []
      }
      painel_tv_meta_diaria: {
        Row: {
          created_at: string
          data: string
          empresas_snapshot: NonNullable<Json>
          iniciada_em: string
          updated_at: string
          usuarios: NonNullable<Json>
          valor: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: string
          empresas_snapshot?: NonNullable<Json>
          iniciada_em?: string
          updated_at?: string
          usuarios?: NonNullable<Json>
          valor: number
        }
        Update: {
          created_at?: string
          data?: string
          empresas_snapshot?: NonNullable<Json>
          iniciada_em?: string
          updated_at?: string
          usuarios?: NonNullable<Json>
          valor?: number
        }
        Relationships: []
      }
      palestra_pesquisa_perguntas: {
        Row: {
          created_at: string
          id: string
          obrigatoria: boolean
          opcoes: NonNullable<Json>
          ordem: number
          pesquisa_id: string | null
          template_id: string | null
          texto: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          obrigatoria?: boolean
          opcoes?: NonNullable<Json>
          ordem?: number
          pesquisa_id?: string | null
          template_id?: string | null
          texto: string
          tipo?: string
        }
        Update: {
          created_at?: string
          id?: string
          obrigatoria?: boolean
          opcoes?: NonNullable<Json>
          ordem?: number
          pesquisa_id?: string | null
          template_id?: string | null
          texto?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "palestra_pesquisa_perguntas_pesquisa_id_fkey"
            columns: ["pesquisa_id"]
            isOneToOne: false
            referencedRelation: "palestra_pesquisas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "palestra_pesquisa_perguntas_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "palestra_pesquisa_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      palestra_pesquisa_respostas: {
        Row: {
          empresa_nome: string | null
          id: string
          pesquisa_id: string
          respondido_em: string
          teste: boolean
        }
        ComputedFields: never
        Insert: {
          empresa_nome?: string | null
          id?: string
          pesquisa_id: string
          respondido_em?: string
          teste?: boolean
        }
        Update: {
          empresa_nome?: string | null
          id?: string
          pesquisa_id?: string
          respondido_em?: string
          teste?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "palestra_pesquisa_respostas_pesquisa_id_fkey"
            columns: ["pesquisa_id"]
            isOneToOne: false
            referencedRelation: "palestra_pesquisas"
            referencedColumns: ["id"]
          },
        ]
      }
      palestra_pesquisa_respostas_itens: {
        Row: {
          created_at: string
          id: string
          pergunta_id: string
          resposta_id: string
          valor_nota: number | null
          valor_texto: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          pergunta_id: string
          resposta_id: string
          valor_nota?: number | null
          valor_texto?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          pergunta_id?: string
          resposta_id?: string
          valor_nota?: number | null
          valor_texto?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "palestra_pesquisa_respostas_itens_pergunta_id_fkey"
            columns: ["pergunta_id"]
            isOneToOne: false
            referencedRelation: "palestra_pesquisa_perguntas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "palestra_pesquisa_respostas_itens_resposta_id_fkey"
            columns: ["resposta_id"]
            isOneToOne: false
            referencedRelation: "palestra_pesquisa_respostas"
            referencedColumns: ["id"]
          },
        ]
      }
      palestra_pesquisa_templates: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          nome: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome?: string
          updated_at?: string
        }
        Relationships: []
      }
      palestra_pesquisas: {
        Row: {
          aberta: boolean
          created_at: string
          criado_por: string | null
          geral: boolean
          id: string
          palestra_id: string | null
          tipo: string
          titulo: string | null
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aberta?: boolean
          created_at?: string
          criado_por?: string | null
          geral?: boolean
          id?: string
          palestra_id?: string | null
          tipo?: string
          titulo?: string | null
          token?: string
          updated_at?: string
        }
        Update: {
          aberta?: boolean
          created_at?: string
          criado_por?: string | null
          geral?: boolean
          id?: string
          palestra_id?: string | null
          tipo?: string
          titulo?: string | null
          token?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "palestra_pesquisas_palestra_id_fkey"
            columns: ["palestra_id"]
            isOneToOne: true
            referencedRelation: "palestras_saude"
            referencedColumns: ["id"]
          },
        ]
      }
      palestras_programacao_anual: {
        Row: {
          ano: number
          atualizado_por: string | null
          atualizado_por_nome: string | null
          cor_hex: string
          cor_nome: string
          created_at: string
          descricao: string
          id: string
          mes: number
          secao: string
          tema: string
          titulo: string
          updated_at: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          ano: number
          atualizado_por?: string | null
          atualizado_por_nome?: string | null
          cor_hex?: string
          cor_nome?: string
          created_at?: string
          descricao?: string
          id?: string
          mes: number
          secao: string
          tema?: string
          titulo?: string
          updated_at?: string
          versao?: number
        }
        Update: {
          ano?: number
          atualizado_por?: string | null
          atualizado_por_nome?: string | null
          cor_hex?: string
          cor_nome?: string
          created_at?: string
          descricao?: string
          id?: string
          mes?: number
          secao?: string
          tema?: string
          titulo?: string
          updated_at?: string
          versao?: number
        }
        Relationships: []
      }
      palestras_programacao_historico: {
        Row: {
          ano: number
          antes: NonNullable<Json>
          created_at: string
          depois: NonNullable<Json>
          id: string
          mes: number
          programacao_id: string
          secao: string
          usuario_id: string | null
          usuario_nome: string
          usuario_perfil: string
        }
        ComputedFields: never
        Insert: {
          ano: number
          antes: NonNullable<Json>
          created_at?: string
          depois: NonNullable<Json>
          id?: string
          mes: number
          programacao_id: string
          secao: string
          usuario_id?: string | null
          usuario_nome: string
          usuario_perfil: string
        }
        Update: {
          ano?: number
          antes?: NonNullable<Json>
          created_at?: string
          depois?: NonNullable<Json>
          id?: string
          mes?: number
          programacao_id?: string
          secao?: string
          usuario_id?: string | null
          usuario_nome?: string
          usuario_perfil?: string
        }
        Relationships: [
          {
            foreignKeyName: "palestras_programacao_historico_programacao_id_fkey"
            columns: ["programacao_id"]
            isOneToOne: false
            referencedRelation: "palestras_programacao_anual"
            referencedColumns: ["id"]
          },
        ]
      }
      palestras_saude: {
        Row: {
          created_at: string
          criado_por: string | null
          data: string
          editado_por: string | null
          empresa: string
          endereco: string
          executiva: string
          horario_fim: string | null
          horario_inicio: string | null
          id: string
          motivo_cancelamento: string | null
          observacao: string | null
          status: Database["public"]["Enums"]["palestra_status"]
          tema: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criado_por?: string | null
          data: string
          editado_por?: string | null
          empresa: string
          endereco: string
          executiva: string
          horario_fim?: string | null
          horario_inicio?: string | null
          id?: string
          motivo_cancelamento?: string | null
          observacao?: string | null
          status?: Database["public"]["Enums"]["palestra_status"]
          tema?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          criado_por?: string | null
          data?: string
          editado_por?: string | null
          empresa?: string
          endereco?: string
          executiva?: string
          horario_fim?: string | null
          horario_inicio?: string | null
          id?: string
          motivo_cancelamento?: string | null
          observacao?: string | null
          status?: Database["public"]["Enums"]["palestra_status"]
          tema?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      palestras_saude_historico: {
        Row: {
          acao: string
          created_at: string
          dados: NonNullable<Json>
          data: string
          id: string
          palestra_id: string
          usuario_id: string | null
          usuario_nome: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          created_at?: string
          dados: NonNullable<Json>
          data: string
          id?: string
          palestra_id: string
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Update: {
          acao?: string
          created_at?: string
          dados?: NonNullable<Json>
          data?: string
          id?: string
          palestra_id?: string
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Relationships: []
      }
      plantao_bi_classificacao_historico: {
        Row: {
          anterior: NonNullable<Json>
          atendimento_id: string
          criado_em: string
          id: string
          novo: NonNullable<Json>
          perfil: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          anterior: NonNullable<Json>
          atendimento_id: string
          criado_em?: string
          id?: string
          novo: NonNullable<Json>
          perfil: string
          usuario_id: string
        }
        Update: {
          anterior?: NonNullable<Json>
          atendimento_id?: string
          criado_em?: string
          id?: string
          novo?: NonNullable<Json>
          perfil?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plantao_bi_classificacao_historico_atendimento_id_fkey"
            columns: ["atendimento_id"]
            isOneToOne: false
            referencedRelation: "plantoes_atendimentos"
            referencedColumns: ["id"]
          },
        ]
      }
      plantao_bi_dicionario: {
        Row: {
          aprovado_por: string
          atualizado_em: string
          chave: string
          especialidade: string | null
          motivo: string
          origem: string
        }
        ComputedFields: never
        Insert: {
          aprovado_por: string
          atualizado_em?: string
          chave: string
          especialidade?: string | null
          motivo: string
          origem?: string
        }
        Update: {
          aprovado_por?: string
          atualizado_em?: string
          chave?: string
          especialidade?: string | null
          motivo?: string
          origem?: string
        }
        Relationships: []
      }
      plantoes: {
        Row: {
          created_at: string
          created_by: string | null
          data: string
          empresa_id: string
          hora_fim: string | null
          hora_inicio: string | null
          id: string
          observacao: string | null
          plantonista: string | null
          status: string
          turno: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          data: string
          empresa_id: string
          hora_fim?: string | null
          hora_inicio?: string | null
          id?: string
          observacao?: string | null
          plantonista?: string | null
          status?: string
          turno?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          data?: string
          empresa_id?: string
          hora_fim?: string | null
          hora_inicio?: string | null
          id?: string
          observacao?: string | null
          plantonista?: string | null
          status?: string
          turno?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "plantoes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "plantoes_empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      plantoes_atendimentos: {
        Row: {
          assunto: string | null
          classificacao_origem: string | null
          classificado_em: string | null
          cpf: string | null
          created_at: string
          created_by: string | null
          demanda_id: string | null
          especialidade: string | null
          hora: string | null
          id: string
          motivo: string | null
          nome_cliente: string
          observacao: string | null
          plantao_id: string
          resolvido: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assunto?: string | null
          classificacao_origem?: string | null
          classificado_em?: string | null
          cpf?: string | null
          created_at?: string
          created_by?: string | null
          demanda_id?: string | null
          especialidade?: string | null
          hora?: string | null
          id?: string
          motivo?: string | null
          nome_cliente: string
          observacao?: string | null
          plantao_id: string
          resolvido?: boolean
          updated_at?: string
        }
        Update: {
          assunto?: string | null
          classificacao_origem?: string | null
          classificado_em?: string | null
          cpf?: string | null
          created_at?: string
          created_by?: string | null
          demanda_id?: string | null
          especialidade?: string | null
          hora?: string | null
          id?: string
          motivo?: string | null
          nome_cliente?: string
          observacao?: string | null
          plantao_id?: string
          resolvido?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "plantoes_atendimentos_demanda_id_fkey"
            columns: ["demanda_id"]
            isOneToOne: false
            referencedRelation: "demandas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plantoes_atendimentos_plantao_id_fkey"
            columns: ["plantao_id"]
            isOneToOne: false
            referencedRelation: "plantoes"
            referencedColumns: ["id"]
          },
        ]
      }
      plantoes_empresas: {
        Row: {
          ativo: boolean
          created_at: string
          created_by: string | null
          id: string
          nome: string
          observacao: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          nome: string
          observacao?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          nome?: string
          observacao?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      portal_acessos: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          cc: string
          criado_em: string
          email_destino: string | null
          empresa_id: string
          enviado_em: string | null
          id: string
          rastreamento_id: string | null
          senha_inicial: string
          usuario: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          cc?: string
          criado_em?: string
          email_destino?: string | null
          empresa_id: string
          enviado_em?: string | null
          id?: string
          rastreamento_id?: string | null
          senha_inicial: string
          usuario: string
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          cc?: string
          criado_em?: string
          email_destino?: string | null
          empresa_id?: string
          enviado_em?: string | null
          id?: string
          rastreamento_id?: string | null
          senha_inicial?: string
          usuario?: string
        }
        Relationships: [
          {
            foreignKeyName: "portal_acessos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: true
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      process_jobs: {
        Row: {
          completed_at: string | null
          created_at: string
          error: string | null
          id: string
          job_type: string
          message: string | null
          payload: NonNullable<Json>
          progress: number
          result: Json | null
          started_at: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          error?: string | null
          id?: string
          job_type: string
          message?: string | null
          payload?: NonNullable<Json>
          progress?: number
          result?: Json | null
          started_at?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          error?: string | null
          id?: string
          job_type?: string
          message?: string | null
          payload?: NonNullable<Json>
          progress?: number
          result?: Json | null
          started_at?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      produtos_planos: {
        Row: {
          acomodacao: string
          ativo: boolean
          codigo_produto: number
          nome_produto: string
        }
        ComputedFields: never
        Insert: {
          acomodacao?: string
          ativo?: boolean
          codigo_produto: number
          nome_produto: string
        }
        Update: {
          acomodacao?: string
          ativo?: boolean
          codigo_produto?: number
          nome_produto?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          must_change_password: boolean
          updated_at: string
          user_id: string
          username: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          id?: string
          must_change_password?: boolean
          updated_at?: string
          user_id: string
          username: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          must_change_password?: boolean
          updated_at?: string
          user_id?: string
          username?: string
        }
        Relationships: []
      }
      reajuste_faixas: {
        Row: {
          created_at: string
          id: string
          idade_final: number
          idade_inicial: number
          modalidade: string
          percentual: number
          reajuste_id: string
          updated_at: string
          valor_atual_centavos: number
          valor_final_centavos: number
          valor_reajustado_centavos: number
          valor_retroativo_centavos: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          idade_final: number
          idade_inicial: number
          modalidade: string
          percentual?: number
          reajuste_id: string
          updated_at?: string
          valor_atual_centavos?: number
          valor_final_centavos?: number
          valor_reajustado_centavos?: number
          valor_retroativo_centavos?: number
        }
        Update: {
          created_at?: string
          id?: string
          idade_final?: number
          idade_inicial?: number
          modalidade?: string
          percentual?: number
          reajuste_id?: string
          updated_at?: string
          valor_atual_centavos?: number
          valor_final_centavos?: number
          valor_reajustado_centavos?: number
          valor_retroativo_centavos?: number
        }
        Relationships: [
          {
            foreignKeyName: "reajuste_faixas_reajuste_id_fkey"
            columns: ["reajuste_id"]
            isOneToOne: false
            referencedRelation: "reajustes_anuais"
            referencedColumns: ["id"]
          },
        ]
      }
      reajustes: {
        Row: {
          competencia: string
          created_at: string
          created_by: string | null
          empresa_id: string
          financeiro_movimentacao_id: string | null
          id: string
          parcelas: number
          parcelas_aporte: number | null
          possui_aporte: boolean
          updated_at: string
          valor_aporte_centavos: number | null
          valor_centavos: number
        }
        ComputedFields: never
        Insert: {
          competencia: string
          created_at?: string
          created_by?: string | null
          empresa_id: string
          financeiro_movimentacao_id?: string | null
          id?: string
          parcelas: number
          parcelas_aporte?: number | null
          possui_aporte?: boolean
          updated_at?: string
          valor_aporte_centavos?: number | null
          valor_centavos: number
        }
        Update: {
          competencia?: string
          created_at?: string
          created_by?: string | null
          empresa_id?: string
          financeiro_movimentacao_id?: string | null
          id?: string
          parcelas?: number
          parcelas_aporte?: number | null
          possui_aporte?: boolean
          updated_at?: string
          valor_aporte_centavos?: number | null
          valor_centavos?: number
        }
        Relationships: [
          {
            foreignKeyName: "reajustes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reajustes_financeiro_movimentacao_id_fkey"
            columns: ["financeiro_movimentacao_id"]
            isOneToOne: false
            referencedRelation: "financeiro_movimentacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      reajustes_anuais: {
        Row: {
          ano: number
          aprovado_em: string | null
          aprovado_por_nome: string | null
          aprovado_por_user_id: string | null
          competencia: string | null
          confirmado_por: string | null
          confirmado_por_nome: string | null
          created_at: string
          data_aplicacao: string | null
          data_confirmacao: string | null
          data_liberacao: string | null
          empresa_id: string
          id: string
          indexador_financeiro: string | null
          liberado_por: string | null
          liberado_por_nome: string | null
          mes_reajuste: number | null
          meses_retroativos: number
          motivo_rejeicao: string | null
          observacao: string | null
          percentual: number | null
          percentual_unico_apartamento: boolean
          percentual_unico_enfermaria: boolean
          possui_apartamento: boolean
          possui_enfermaria: boolean
          rejeitado_em: string | null
          rejeitado_por_nome: string | null
          rejeitado_por_user_id: string | null
          retroativo_aplicado_em: string | null
          retroativo_aplicado_por_nome: string | null
          retroativo_aplicado_por_user_id: string | null
          sinistralidade_percentual: number | null
          status: string
          status_reajuste: string
          updated_at: string
          usa_faixa_etaria_apartamento: boolean
          usa_faixa_etaria_enfermaria: boolean
          usuario_id: string | null
          usuario_nome: string | null
          valor_antigo_apartamento_centavos: number | null
          valor_antigo_centavos: number | null
          valor_antigo_enfermaria_centavos: number | null
          valor_final_apartamento_centavos: number
          valor_final_centavos: number
          valor_final_enfermaria_centavos: number
          valor_reajustado_apartamento_centavos: number | null
          valor_reajustado_centavos: number | null
          valor_reajustado_enfermaria_centavos: number | null
          valor_retroativo_apartamento_centavos: number
          valor_retroativo_centavos: number
          valor_retroativo_enfermaria_centavos: number
        }
        ComputedFields: never
        Insert: {
          ano: number
          aprovado_em?: string | null
          aprovado_por_nome?: string | null
          aprovado_por_user_id?: string | null
          competencia?: string | null
          confirmado_por?: string | null
          confirmado_por_nome?: string | null
          created_at?: string
          data_aplicacao?: string | null
          data_confirmacao?: string | null
          data_liberacao?: string | null
          empresa_id: string
          id?: string
          indexador_financeiro?: string | null
          liberado_por?: string | null
          liberado_por_nome?: string | null
          mes_reajuste?: number | null
          meses_retroativos?: number
          motivo_rejeicao?: string | null
          observacao?: string | null
          percentual?: number | null
          percentual_unico_apartamento?: boolean
          percentual_unico_enfermaria?: boolean
          possui_apartamento?: boolean
          possui_enfermaria?: boolean
          rejeitado_em?: string | null
          rejeitado_por_nome?: string | null
          rejeitado_por_user_id?: string | null
          retroativo_aplicado_em?: string | null
          retroativo_aplicado_por_nome?: string | null
          retroativo_aplicado_por_user_id?: string | null
          sinistralidade_percentual?: number | null
          status?: string
          status_reajuste?: string
          updated_at?: string
          usa_faixa_etaria_apartamento?: boolean
          usa_faixa_etaria_enfermaria?: boolean
          usuario_id?: string | null
          usuario_nome?: string | null
          valor_antigo_apartamento_centavos?: number | null
          valor_antigo_centavos?: number | null
          valor_antigo_enfermaria_centavos?: number | null
          valor_final_apartamento_centavos?: number
          valor_final_centavos?: number
          valor_final_enfermaria_centavos?: number
          valor_reajustado_apartamento_centavos?: number | null
          valor_reajustado_centavos?: number | null
          valor_reajustado_enfermaria_centavos?: number | null
          valor_retroativo_apartamento_centavos?: number
          valor_retroativo_centavos?: number
          valor_retroativo_enfermaria_centavos?: number
        }
        Update: {
          ano?: number
          aprovado_em?: string | null
          aprovado_por_nome?: string | null
          aprovado_por_user_id?: string | null
          competencia?: string | null
          confirmado_por?: string | null
          confirmado_por_nome?: string | null
          created_at?: string
          data_aplicacao?: string | null
          data_confirmacao?: string | null
          data_liberacao?: string | null
          empresa_id?: string
          id?: string
          indexador_financeiro?: string | null
          liberado_por?: string | null
          liberado_por_nome?: string | null
          mes_reajuste?: number | null
          meses_retroativos?: number
          motivo_rejeicao?: string | null
          observacao?: string | null
          percentual?: number | null
          percentual_unico_apartamento?: boolean
          percentual_unico_enfermaria?: boolean
          possui_apartamento?: boolean
          possui_enfermaria?: boolean
          rejeitado_em?: string | null
          rejeitado_por_nome?: string | null
          rejeitado_por_user_id?: string | null
          retroativo_aplicado_em?: string | null
          retroativo_aplicado_por_nome?: string | null
          retroativo_aplicado_por_user_id?: string | null
          sinistralidade_percentual?: number | null
          status?: string
          status_reajuste?: string
          updated_at?: string
          usa_faixa_etaria_apartamento?: boolean
          usa_faixa_etaria_enfermaria?: boolean
          usuario_id?: string | null
          usuario_nome?: string | null
          valor_antigo_apartamento_centavos?: number | null
          valor_antigo_centavos?: number | null
          valor_antigo_enfermaria_centavos?: number | null
          valor_final_apartamento_centavos?: number
          valor_final_centavos?: number
          valor_final_enfermaria_centavos?: number
          valor_reajustado_apartamento_centavos?: number | null
          valor_reajustado_centavos?: number | null
          valor_reajustado_enfermaria_centavos?: number | null
          valor_retroativo_apartamento_centavos?: number
          valor_retroativo_centavos?: number
          valor_retroativo_enfermaria_centavos?: number
        }
        Relationships: []
      }
      reajustes_historico: {
        Row: {
          created_at: string
          dados: Json | null
          empresa_id: string
          evento: string
          id: string
          observacao: string | null
          reajuste_id: string
          usuario_id: string | null
          usuario_nome: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dados?: Json | null
          empresa_id: string
          evento: string
          id?: string
          observacao?: string | null
          reajuste_id: string
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Update: {
          created_at?: string
          dados?: Json | null
          empresa_id?: string
          evento?: string
          id?: string
          observacao?: string | null
          reajuste_id?: string
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reajustes_historico_reajuste_id_fkey"
            columns: ["reajuste_id"]
            isOneToOne: false
            referencedRelation: "reajustes_anuais"
            referencedColumns: ["id"]
          },
        ]
      }
      robo_faturamento_log: {
        Row: {
          anexo_id: string | null
          codigo_contrato: string | null
          competencia_movimentacao: string | null
          correlation_id: string | null
          created_at: string
          financeiro_movimentacao_id: string | null
          funcao: string
          id: string
          lote: string | null
          periodo: string | null
          resultado: string
          status_http: number
        }
        ComputedFields: never
        Insert: {
          anexo_id?: string | null
          codigo_contrato?: string | null
          competencia_movimentacao?: string | null
          correlation_id?: string | null
          created_at?: string
          financeiro_movimentacao_id?: string | null
          funcao: string
          id?: string
          lote?: string | null
          periodo?: string | null
          resultado: string
          status_http: number
        }
        Update: {
          anexo_id?: string | null
          codigo_contrato?: string | null
          competencia_movimentacao?: string | null
          correlation_id?: string | null
          created_at?: string
          financeiro_movimentacao_id?: string | null
          funcao?: string
          id?: string
          lote?: string | null
          periodo?: string | null
          resultado?: string
          status_http?: number
        }
        Relationships: []
      }
      security_locks: {
        Row: {
          created_at: string
          lock_key: string
          password_hash: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          lock_key: string
          password_hash: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          lock_key?: string
          password_hash?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      sinistralidade_mensal: {
        Row: {
          administrativo_in_company: number
          aporte_financeiro: number | null
          be_meta: number | null
          created_at: string
          created_by: string | null
          distorcao: number | null
          empresa_id: string
          empresa_nome: string | null
          fisioterapia_in_company: number
          guias: NonNullable<Json>
          hm_in_company: number
          id: string
          meta_sinistralidade: number
          observacao: string | null
          periodo: string
          premio_continuidade: number
          premio_empresa: number
          premio_total: number | null
          sinistralidade: number | null
          sinistro: number | null
          sinistro_total: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          administrativo_in_company?: number
          aporte_financeiro?: never
          be_meta?: never
          created_at?: string
          created_by?: string | null
          distorcao?: never
          empresa_id: string
          empresa_nome?: string | null
          fisioterapia_in_company?: number
          guias?: NonNullable<Json>
          hm_in_company?: number
          id?: string
          meta_sinistralidade?: number
          observacao?: string | null
          periodo: string
          premio_continuidade?: number
          premio_empresa?: number
          premio_total?: never
          sinistralidade?: never
          sinistro?: number | null
          sinistro_total?: never
          updated_at?: string
        }
        Update: {
          administrativo_in_company?: number
          aporte_financeiro?: never
          be_meta?: never
          created_at?: string
          created_by?: string | null
          distorcao?: never
          empresa_id?: string
          empresa_nome?: string | null
          fisioterapia_in_company?: number
          guias?: NonNullable<Json>
          hm_in_company?: number
          id?: string
          meta_sinistralidade?: number
          observacao?: string | null
          periodo?: string
          premio_continuidade?: number
          premio_empresa?: number
          premio_total?: never
          sinistralidade?: never
          sinistro?: number | null
          sinistro_total?: never
          updated_at?: string
        }
        Relationships: []
      }
      triagens: {
        Row: {
          acao_id: string
          agua_corporal_pct: number | null
          altura_cm: number | null
          bebida_alcoolica: boolean | null
          cargo: string | null
          circ_abdominal_cm: number | null
          circ_quadril_cm: number | null
          classificacao_glicemia: string | null
          classificacao_pa: string | null
          cpf: string | null
          created_at: string
          created_by: string | null
          data_nascimento: string | null
          email: string | null
          empresa_id: string
          enviado_email_em: string | null
          freq_cardiaca: number | null
          fumante: boolean | null
          glicemia_mg_dl: number | null
          gordura_corporal_kg: number | null
          gordura_pct: number | null
          gordura_subcutanea_pct: number | null
          gordura_visceral: number | null
          id: string
          idade: number | null
          idade_metabolica: number | null
          imc: number | null
          jejum: boolean
          massa_muscular_kg: number | null
          massa_ossea_kg: number | null
          medicamentos: string | null
          musculo_pct: number | null
          nome: string
          pad_mmhg: number | null
          pas_mmhg: number | null
          peso_kg: number | null
          pratica_esportes: boolean | null
          rcq: number | null
          recomendacao: string | null
          risco_geral: string | null
          sat_o2: number | null
          score_corporal: number | null
          setor: string | null
          sexo: string | null
          telefone: string | null
          tem_bio: boolean
          tem_dm: boolean
          tem_has: boolean
          temperatura_c: number | null
          tmb_kcal: number | null
          updated_at: string
          usa_medicacao: boolean
        }
        ComputedFields: never
        Insert: {
          acao_id: string
          agua_corporal_pct?: number | null
          altura_cm?: number | null
          bebida_alcoolica?: boolean | null
          cargo?: string | null
          circ_abdominal_cm?: number | null
          circ_quadril_cm?: number | null
          classificacao_glicemia?: string | null
          classificacao_pa?: string | null
          cpf?: string | null
          created_at?: string
          created_by?: string | null
          data_nascimento?: string | null
          email?: string | null
          empresa_id: string
          enviado_email_em?: string | null
          freq_cardiaca?: number | null
          fumante?: boolean | null
          glicemia_mg_dl?: number | null
          gordura_corporal_kg?: number | null
          gordura_pct?: number | null
          gordura_subcutanea_pct?: number | null
          gordura_visceral?: number | null
          id?: string
          idade?: number | null
          idade_metabolica?: number | null
          imc?: number | null
          jejum?: boolean
          massa_muscular_kg?: number | null
          massa_ossea_kg?: number | null
          medicamentos?: string | null
          musculo_pct?: number | null
          nome: string
          pad_mmhg?: number | null
          pas_mmhg?: number | null
          peso_kg?: number | null
          pratica_esportes?: boolean | null
          rcq?: number | null
          recomendacao?: string | null
          risco_geral?: string | null
          sat_o2?: number | null
          score_corporal?: number | null
          setor?: string | null
          sexo?: string | null
          telefone?: string | null
          tem_bio?: boolean
          tem_dm?: boolean
          tem_has?: boolean
          temperatura_c?: number | null
          tmb_kcal?: number | null
          updated_at?: string
          usa_medicacao?: boolean
        }
        Update: {
          acao_id?: string
          agua_corporal_pct?: number | null
          altura_cm?: number | null
          bebida_alcoolica?: boolean | null
          cargo?: string | null
          circ_abdominal_cm?: number | null
          circ_quadril_cm?: number | null
          classificacao_glicemia?: string | null
          classificacao_pa?: string | null
          cpf?: string | null
          created_at?: string
          created_by?: string | null
          data_nascimento?: string | null
          email?: string | null
          empresa_id?: string
          enviado_email_em?: string | null
          freq_cardiaca?: number | null
          fumante?: boolean | null
          glicemia_mg_dl?: number | null
          gordura_corporal_kg?: number | null
          gordura_pct?: number | null
          gordura_subcutanea_pct?: number | null
          gordura_visceral?: number | null
          id?: string
          idade?: number | null
          idade_metabolica?: number | null
          imc?: number | null
          jejum?: boolean
          massa_muscular_kg?: number | null
          massa_ossea_kg?: number | null
          medicamentos?: string | null
          musculo_pct?: number | null
          nome?: string
          pad_mmhg?: number | null
          pas_mmhg?: number | null
          peso_kg?: number | null
          pratica_esportes?: boolean | null
          rcq?: number | null
          recomendacao?: string | null
          risco_geral?: string | null
          sat_o2?: number | null
          score_corporal?: number | null
          setor?: string | null
          sexo?: string | null
          telefone?: string | null
          tem_bio?: boolean
          tem_dm?: boolean
          tem_has?: boolean
          temperatura_c?: number | null
          tmb_kcal?: number | null
          updated_at?: string
          usa_medicacao?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "triagens_acao_id_fkey"
            columns: ["acao_id"]
            isOneToOne: false
            referencedRelation: "acoes_saude"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "triagens_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      uber_alertas_config: {
        Row: {
          custo_ativo: boolean
          custo_limite: number
          fds_ativo: boolean
          id: boolean
          noturno_ativo: boolean
          noturno_fim: string
          noturno_inicio: string
          repetida_ativo: boolean
          repetida_min: number
          rota_preco_ativo: boolean
          rota_preco_min: number
          rota_preco_pct: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          custo_ativo?: boolean
          custo_limite?: number
          fds_ativo?: boolean
          id?: boolean
          noturno_ativo?: boolean
          noturno_fim?: string
          noturno_inicio?: string
          repetida_ativo?: boolean
          repetida_min?: number
          rota_preco_ativo?: boolean
          rota_preco_min?: number
          rota_preco_pct?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          custo_ativo?: boolean
          custo_limite?: number
          fds_ativo?: boolean
          id?: boolean
          noturno_ativo?: boolean
          noturno_fim?: string
          noturno_inicio?: string
          repetida_ativo?: boolean
          repetida_min?: number
          rota_preco_ativo?: boolean
          rota_preco_min?: number
          rota_preco_pct?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      uber_corridas: {
        Row: {
          cancelada: boolean
          colaborador: string
          created_at: string
          created_by: string | null
          criado_por: string | null
          data: string
          destino: string | null
          empresa: string | null
          forma_pagamento: string | null
          horario: string | null
          id: string
          importacao_id: string | null
          motivo: string | null
          observacao: string | null
          origem: string | null
          passageiro_id: string | null
          reembolso: number | null
          responsavel: string | null
          servico_uber: string | null
          setor_solicitante: string | null
          status_importacao: string | null
          tem_reembolso: boolean
          tipo: string | null
          uber_trip_id: string | null
          updated_at: string
          valor: number | null
          valor_reembolso: number
        }
        ComputedFields: never
        Insert: {
          cancelada?: boolean
          colaborador: string
          created_at?: string
          created_by?: string | null
          criado_por?: string | null
          data: string
          destino?: string | null
          empresa?: string | null
          forma_pagamento?: string | null
          horario?: string | null
          id?: string
          importacao_id?: string | null
          motivo?: string | null
          observacao?: string | null
          origem?: string | null
          passageiro_id?: string | null
          reembolso?: number | null
          responsavel?: string | null
          servico_uber?: string | null
          setor_solicitante?: string | null
          status_importacao?: string | null
          tem_reembolso?: boolean
          tipo?: string | null
          uber_trip_id?: string | null
          updated_at?: string
          valor?: number | null
          valor_reembolso?: number
        }
        Update: {
          cancelada?: boolean
          colaborador?: string
          created_at?: string
          created_by?: string | null
          criado_por?: string | null
          data?: string
          destino?: string | null
          empresa?: string | null
          forma_pagamento?: string | null
          horario?: string | null
          id?: string
          importacao_id?: string | null
          motivo?: string | null
          observacao?: string | null
          origem?: string | null
          passageiro_id?: string | null
          reembolso?: number | null
          responsavel?: string | null
          servico_uber?: string | null
          setor_solicitante?: string | null
          status_importacao?: string | null
          tem_reembolso?: boolean
          tipo?: string | null
          uber_trip_id?: string | null
          updated_at?: string
          valor?: number | null
          valor_reembolso?: number
        }
        Relationships: [
          {
            foreignKeyName: "uber_corridas_importacao_fk"
            columns: ["importacao_id"]
            isOneToOne: false
            referencedRelation: "uber_importacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      uber_funcoes: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          nome: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome?: string
          updated_at?: string
        }
        Relationships: []
      }
      uber_importacoes: {
        Row: {
          arquivos: NonNullable<Json>
          created_at: string
          desfeita_em: string | null
          id: string
          ignoradas: number
          importadas: number
          removidas: number | null
          servicos_atualizados: number
          usuario_id: string
          usuario_nome: string
        }
        ComputedFields: never
        Insert: {
          arquivos: NonNullable<Json>
          created_at?: string
          desfeita_em?: string | null
          id?: string
          ignoradas?: number
          importadas?: number
          removidas?: number | null
          servicos_atualizados?: number
          usuario_id: string
          usuario_nome: string
        }
        Update: {
          arquivos?: NonNullable<Json>
          created_at?: string
          desfeita_em?: string | null
          id?: string
          ignoradas?: number
          importadas?: number
          removidas?: number | null
          servicos_atualizados?: number
          usuario_id?: string
          usuario_nome?: string
        }
        Relationships: []
      }
      uber_passageiros: {
        Row: {
          ativo: boolean
          created_at: string
          created_by: string | null
          endereco: string
          funcao_id: string | null
          id: string
          motivo_padrao: string | null
          nome: string
          origem_padrao: string | null
          setor: string
          tem_corrida_padrao: boolean
          tipo_padrao: string | null
          updated_at: string
          usar_endereco_origem: boolean
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          endereco: string
          funcao_id?: string | null
          id?: string
          motivo_padrao?: string | null
          nome: string
          origem_padrao?: string | null
          setor: string
          tem_corrida_padrao?: boolean
          tipo_padrao?: string | null
          updated_at?: string
          usar_endereco_origem?: boolean
          whatsapp: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          endereco?: string
          funcao_id?: string | null
          id?: string
          motivo_padrao?: string | null
          nome?: string
          origem_padrao?: string | null
          setor?: string
          tem_corrida_padrao?: boolean
          tipo_padrao?: string | null
          updated_at?: string
          usar_endereco_origem?: boolean
          whatsapp?: string
        }
        Relationships: []
      }
      uber_unificacao_log: {
        Row: {
          alterado_em: string
          colaborador_anterior: string | null
          colaborador_novo: string | null
          corrida_id: string
          id: string
          motivo_anterior: string | null
          observacao_anterior: string | null
          passageiro_id_anterior: string | null
        }
        ComputedFields: never
        Insert: {
          alterado_em?: string
          colaborador_anterior?: string | null
          colaborador_novo?: string | null
          corrida_id: string
          id?: string
          motivo_anterior?: string | null
          observacao_anterior?: string | null
          passageiro_id_anterior?: string | null
        }
        Update: {
          alterado_em?: string
          colaborador_anterior?: string | null
          colaborador_novo?: string | null
          corrida_id?: string
          id?: string
          motivo_anterior?: string | null
          observacao_anterior?: string | null
          passageiro_id_anterior?: string | null
        }
        Relationships: []
      }
      uea_dependente_historico: {
        Row: {
          created_at: string
          created_by: string | null
          dependente_id: string
          faixa_anterior: string | null
          faixa_nova: string | null
          id: string
          margem_restante_momento: number | null
          margem_titular_momento: number | null
          motivo: string | null
          tipo: string
          valor_anterior: number | null
          valor_mensal_momento: number | null
          valor_novo: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          dependente_id: string
          faixa_anterior?: string | null
          faixa_nova?: string | null
          id?: string
          margem_restante_momento?: number | null
          margem_titular_momento?: number | null
          motivo?: string | null
          tipo?: string
          valor_anterior?: number | null
          valor_mensal_momento?: number | null
          valor_novo?: number | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          dependente_id?: string
          faixa_anterior?: string | null
          faixa_nova?: string | null
          id?: string
          margem_restante_momento?: number | null
          margem_titular_momento?: number | null
          motivo?: string | null
          tipo?: string
          valor_anterior?: number | null
          valor_mensal_momento?: number | null
          valor_novo?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "uea_dependente_historico_dependente_id_fkey"
            columns: ["dependente_id"]
            isOneToOne: false
            referencedRelation: "uea_dependentes"
            referencedColumns: ["id"]
          },
        ]
      }
      uea_dependentes: {
        Row: {
          carteirinha: string | null
          cobranca_validada: boolean
          cobranca_validada_em: string | null
          cobranca_validada_por: string | null
          cpf: string | null
          created_at: string
          data_adesao: string | null
          data_desligamento: string | null
          data_nascimento: string | null
          data_reativacao: string | null
          faixa_etaria: string | null
          faixa_sequencia: string | null
          id: string
          motivo_desligamento: string | null
          nome_completo: string
          observacao: string | null
          parentesco: string | null
          plano: string | null
          situacao: string | null
          status: string
          titular_id: string
          updated_at: string
          valor_mensal: number
        }
        ComputedFields: never
        Insert: {
          carteirinha?: string | null
          cobranca_validada?: boolean
          cobranca_validada_em?: string | null
          cobranca_validada_por?: string | null
          cpf?: string | null
          created_at?: string
          data_adesao?: string | null
          data_desligamento?: string | null
          data_nascimento?: string | null
          data_reativacao?: string | null
          faixa_etaria?: string | null
          faixa_sequencia?: string | null
          id?: string
          motivo_desligamento?: string | null
          nome_completo: string
          observacao?: string | null
          parentesco?: string | null
          plano?: string | null
          situacao?: string | null
          status?: string
          titular_id: string
          updated_at?: string
          valor_mensal?: number
        }
        Update: {
          carteirinha?: string | null
          cobranca_validada?: boolean
          cobranca_validada_em?: string | null
          cobranca_validada_por?: string | null
          cpf?: string | null
          created_at?: string
          data_adesao?: string | null
          data_desligamento?: string | null
          data_nascimento?: string | null
          data_reativacao?: string | null
          faixa_etaria?: string | null
          faixa_sequencia?: string | null
          id?: string
          motivo_desligamento?: string | null
          nome_completo?: string
          observacao?: string | null
          parentesco?: string | null
          plano?: string | null
          situacao?: string | null
          status?: string
          titular_id?: string
          updated_at?: string
          valor_mensal?: number
        }
        Relationships: [
          {
            foreignKeyName: "uea_dependentes_titular_id_fkey"
            columns: ["titular_id"]
            isOneToOne: false
            referencedRelation: "uea_titulares"
            referencedColumns: ["id"]
          },
        ]
      }
      uea_faixas: {
        Row: {
          created_at: string
          id: string
          idade_final: number | null
          idade_inicial: number
          observacao: string | null
          plano: string | null
          sequencia: string | null
          tabela_nome: string | null
          updated_at: string
          valor_mensal: number
          vigencia_fim: string | null
          vigencia_inicio: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          idade_final?: number | null
          idade_inicial: number
          observacao?: string | null
          plano?: string | null
          sequencia?: string | null
          tabela_nome?: string | null
          updated_at?: string
          valor_mensal?: number
          vigencia_fim?: string | null
          vigencia_inicio?: string
        }
        Update: {
          created_at?: string
          id?: string
          idade_final?: number | null
          idade_inicial?: number
          observacao?: string | null
          plano?: string | null
          sequencia?: string | null
          tabela_nome?: string | null
          updated_at?: string
          valor_mensal?: number
          vigencia_fim?: string | null
          vigencia_inicio?: string
        }
        Relationships: []
      }
      uea_permissoes: {
        Row: {
          created_at: string
          pode_editar: boolean
          pode_visualizar: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          pode_editar?: boolean
          pode_visualizar?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          pode_editar?: boolean
          pode_visualizar?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      uea_titular_historico: {
        Row: {
          created_at: string
          created_by: string | null
          dependente_id: string | null
          dependente_nome: string | null
          descricao: string | null
          id: string
          margem_momento: number | null
          margem_restante_momento: number | null
          motivo: string | null
          tipo: string
          titular_id: string
          valor_anterior: number | null
          valor_novo: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          dependente_id?: string | null
          dependente_nome?: string | null
          descricao?: string | null
          id?: string
          margem_momento?: number | null
          margem_restante_momento?: number | null
          motivo?: string | null
          tipo: string
          titular_id: string
          valor_anterior?: number | null
          valor_novo?: number | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          dependente_id?: string | null
          dependente_nome?: string | null
          descricao?: string | null
          id?: string
          margem_momento?: number | null
          margem_restante_momento?: number | null
          motivo?: string | null
          tipo?: string
          titular_id?: string
          valor_anterior?: number | null
          valor_novo?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "uea_titular_historico_titular_id_fkey"
            columns: ["titular_id"]
            isOneToOne: false
            referencedRelation: "uea_titulares"
            referencedColumns: ["id"]
          },
        ]
      }
      uea_titulares: {
        Row: {
          carteirinha: string | null
          cobranca_validada: boolean
          cobranca_validada_em: string | null
          cobranca_validada_por: string | null
          contrato: string | null
          cpf: string
          created_at: string
          created_by: string | null
          data_nascimento: string | null
          faixa_sequencia: string | null
          id: string
          matricula: string | null
          nome_completo: string
          observacao: string | null
          plano: string | null
          situacao: string | null
          updated_at: string
          valor_margem: number
        }
        ComputedFields: never
        Insert: {
          carteirinha?: string | null
          cobranca_validada?: boolean
          cobranca_validada_em?: string | null
          cobranca_validada_por?: string | null
          contrato?: string | null
          cpf: string
          created_at?: string
          created_by?: string | null
          data_nascimento?: string | null
          faixa_sequencia?: string | null
          id?: string
          matricula?: string | null
          nome_completo: string
          observacao?: string | null
          plano?: string | null
          situacao?: string | null
          updated_at?: string
          valor_margem?: number
        }
        Update: {
          carteirinha?: string | null
          cobranca_validada?: boolean
          cobranca_validada_em?: string | null
          cobranca_validada_por?: string | null
          contrato?: string | null
          cpf?: string
          created_at?: string
          created_by?: string | null
          data_nascimento?: string | null
          faixa_sequencia?: string | null
          id?: string
          matricula?: string | null
          nome_completo?: string
          observacao?: string | null
          plano?: string | null
          situacao?: string | null
          updated_at?: string
          valor_margem?: number
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          created_at: string
          idioma: string
          tema: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          idioma?: string
          tema?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          idioma?: string
          tema?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vidas_ativas: {
        Row: {
          created_at: string
          data_inclusao: string
          empresa_id: string
          id: string
          nome_beneficiario: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_inclusao?: string
          empresa_id: string
          id?: string
          nome_beneficiario: string
          status?: string
        }
        Update: {
          created_at?: string
          data_inclusao?: string
          empresa_id?: string
          id?: string
          nome_beneficiario?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "vidas_ativas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      vidas_historico_administradoras: {
        Row: {
          calculado_em: string
          empresa_id: string
          entradas: number
          id: string
          mes_referencia: string
          reativacoes: number
          saidas: number
          total_anterior: number
          total_atual: number
        }
        ComputedFields: never
        Insert: {
          calculado_em?: string
          empresa_id: string
          entradas?: number
          id?: string
          mes_referencia: string
          reativacoes?: number
          saidas?: number
          total_anterior?: number
          total_atual?: number
        }
        Update: {
          calculado_em?: string
          empresa_id?: string
          entradas?: number
          id?: string
          mes_referencia?: string
          reativacoes?: number
          saidas?: number
          total_anterior?: number
          total_atual?: number
        }
        Relationships: [
          {
            foreignKeyName: "vidas_historico_administradoras_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      vw_avaliacoes_unificadas: {
        Row: {
          comentario: string | null
          data_envio: string | null
          data_resposta: string | null
          empresa_id: string | null
          empresa_nome: string | null
          envio_id: string | null
          executiva_nome: string | null
          id: string | null
          lembrete_enviado_em: string | null
          nota_media: number | null
          resposta_id: string | null
          respostas: Json | null
          sem_executiva_vinculada: boolean | null
          status: string | null
          tipo: string | null
          unidade: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      _anexo_movimentacao_existe: { Args: { _path: string }; Returns: boolean }
      _criar_alerta_reajuste_role: {
        Args: { p_reajuste: string; p_role: string; p_tipo: string }
        Returns: undefined
      }
      _dashboard_movimentacoes_core: {
        Args: { p_mes_fim?: string; p_mes_ini: string }
        Returns: {
          data_envio_empresa: string
          data_envio_financeiro: string
          empresa_id: string
          empresa_nome: string
          id: string
          mes_referencia: string
          periodo: string
          responsavel_contrato: string
          responsavel_user_id: string
          tipo_movimentacao: string
        }[]
      }
      _historico_nome_usuario: { Args: { _id: string }; Returns: string }
      _historico_usuario: {
        Args: Record<PropertyKey, never>
        Returns: Record<string, unknown>
      }
      _lock_liberado: { Args: { _lock_key: string }; Returns: boolean }
      _log_impl: {
        Args: { _acao: string; _detalhes: Json; _impl: string }
        Returns: undefined
      }
      _log_processo_evento: {
        Args: {
          p_acao: string
          p_detalhes?: Json
          p_observacao?: string
          p_processo_id: string
        }
        Returns: undefined
      }
      _log_reajuste: {
        Args: {
          p_dados?: Json
          p_evento: string
          p_obs?: string
          p_reajuste: string
        }
        Returns: undefined
      }
      _periodo_fim_dia: { Args: { p: string }; Returns: number }
      _periodo_para_empresa: {
        Args: {
          p_empresa: Omit<
            Database["public"]["Tables"]["empresas"]["Row"],
            Database["public"]["Tables"]["empresas"]["ComputedFields"]
          >
        }
        Returns: string
      }
      acao_saude_pertence_empresa: {
        Args: { _acao_id: string; _empresa_id: string }
        Returns: boolean
      }
      adicionar_contrato_grupo: {
        Args: { p_empresa_id: string; p_grupo_id: string }
        Returns: string
      }
      admin_list_usernames: {
        Args: Record<PropertyKey, never>
        Returns: {
          user_id: string
          username: string
        }[]
      }
      alertar_financeiro_nota: {
        Args: {
          p_empresa_id: string
          p_mes_referencia: string
          p_periodo: string
        }
        Returns: string
      }
      aplicar_cancelar_faturamento_grupo: {
        Args: { p_mov_id: string }
        Returns: number
      }
      aplicar_dda_grupo: {
        Args: {
          p_boleto_dda: boolean
          p_mov_id: string
          p_pagamento_deposito: boolean
        }
        Returns: number
      }
      aplicar_dia_emissao_grupo: {
        Args: { p_dia_emissao: number; p_mov_id: string }
        Returns: number
      }
      aplicar_envio_nota_grupo: {
        Args: { p_data_envio: string; p_mov_id: string }
        Returns: number
      }
      aplicar_ferias_programadas: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      aplicar_iniciar_faturamento_grupo: {
        Args: { p_mov_id: string }
        Returns: number
      }
      aplicar_iniciar_faturamento_grupo_com_usuario: {
        Args: { p_mov_id: string; p_usuario: string }
        Returns: number
      }
      aplicar_retroativo_reajuste: {
        Args: { p_id: string; p_obs?: string }
        Returns: undefined
      }
      aplicar_vencimento_grupo: {
        Args: { p_data_vencimento: string; p_mov_id: string }
        Returns: number
      }
      aprovar_implantacao:
        | { Args: { p_impl: string; p_observacao?: string }; Returns: string }
        | {
            Args: {
              p_impl: string
              p_observacao?: string
              p_responsavel?: string
              p_responsavel_nome?: string
            }
            Returns: string
          }
      aprovar_reajuste: {
        Args: { p_id: string; p_obs?: string }
        Returns: undefined
      }
      ativar_contratos_pendentes: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      avaliacao_tipo_por_token: { Args: { p_token: string }; Returns: string }
      avisos_cirurgia_pendentes_executivo: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          data_cirurgia: string
          demanda_id: string
          empresa: string
          id: string
          nome_medico: string
          nome_paciente: string
        }[]
      }
      calc_pascoa: { Args: { _ano: number }; Returns: string }
      calcular_idade: { Args: { p_nasc: string }; Returns: number }
      calcular_imc: {
        Args: { p_altura_cm: number; p_peso: number }
        Returns: number
      }
      calcular_primeira_competencia: {
        Args: { p_empresa_id: string }
        Returns: string
      }
      calcular_rcq: { Args: { p_abd: number; p_qua: number }; Returns: number }
      can_access_honda_exclusoes: {
        Args: { _user_id: string }
        Returns: boolean
      }
      can_access_triagem_row: {
        Args: {
          _acao_id: string
          _created_by: string
          _empresa_id: string
          _uid: string
        }
        Returns: boolean
      }
      can_manage_coleta: { Args: { _uid: string }; Returns: boolean }
      can_read_triagem: {
        Args: { _empresa_id: string; _uid: string }
        Returns: boolean
      }
      can_update_triagem_row: {
        Args: { _acao_id: string; _empresa_id: string; _uid: string }
        Returns: boolean
      }
      cancelar_ferias_cadastro: { Args: { p_ferias_id: string }; Returns: Json }
      classificar_glicemia: {
        Args: { g: number; jejum: boolean }
        Returns: string
      }
      classificar_pa: { Args: { pad: number; pas: number }; Returns: string }
      confirmar_reajuste_cadastro: {
        Args: { p_id: string }
        Returns: undefined
      }
      confirmar_retroativa_com_usuario: {
        Args: {
          p_id: string
          p_lote: string
          p_seq_mensalidade: string
          p_usuario: string
          p_valor_centavos: number
        }
        Returns: Json
      }
      consultar_boas_festas: {
        Args: {
          p_abertura?: string
          p_ano: number
          p_busca?: string
          p_pagina?: number
          p_situacao?: string
        }
        Returns: Json
      }
      criar_contrato_processo: {
        Args: {
          p_cnpj?: string
          p_empresa_id?: string
          p_implantacao_id?: string
          p_nome_empresa?: string
        }
        Returns: {
          cnpj: string | null
          codigo: string
          created_at: string
          created_by: string | null
          created_by_nome: string | null
          data_entrada_setor: string
          empresa_id: string | null
          id: string
          implantacao_id: string | null
          nome_empresa: string | null
          observacao: string | null
          pendencias_abertas: number
          proxima_acao: string | null
          responsavel_atual_id: string | null
          responsavel_atual_nome: string | null
          resultado_final: string
          setor_atual: string
          status: string
          status_geral: string
          ultima_movimentacao_em: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "contrato_processos"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      criar_ferias_cadastro: {
        Args: {
          p_atribuicoes: Json
          p_data_fim: string
          p_data_inicio: string
          p_nome: string
          p_user_id: string
        }
        Returns: string
      }
      criar_programacao_anual: {
        Args: { p_ano: number; p_copiar_de?: number }
        Returns: number
      }
      dashboard_movimentacoes: {
        Args: { p_mes_fim: string; p_mes_ini: string }
        Returns: {
          data_envio_empresa: string
          data_envio_financeiro: string
          empresa_id: string
          empresa_nome: string
          id: string
          mes_referencia: string
          periodo: string
          responsavel_contrato: string
          responsavel_user_id: string
          tipo_movimentacao: string
        }[]
      }
      demanda_can_edit: { Args: { _executiva: string }; Returns: boolean }
      empresa_plantao_do_usuario: {
        Args: { _empresa_id: string; _user_id: string }
        Returns: boolean
      }
      empresa_sem_executiva_unica: {
        Args: { _empresa_id: string }
        Returns: boolean
      }
      encaminhar_contrato_processo: {
        Args: {
          p_observacao?: string
          p_processo_id: string
          p_proxima_acao?: string
          p_responsavel_id?: string
          p_responsavel_nome?: string
          p_setor_destino: string
          p_status?: string
        }
        Returns: string
      }
      ensure_plantao_empresa:
        | { Args: { _id: string; _nome: string }; Returns: undefined }
        | { Args: { p_nome: string }; Returns: string }
      enviar_implantacao_diretoria: {
        Args: { p_impl: string }
        Returns: string
      }
      enviar_movimentacao_ao_financeiro: {
        Args: { p_mov_id: string }
        Returns: string
      }
      excluir_implantacao: { Args: { p_id: string }; Returns: Json }
      executar_validacao_cruzada: {
        Args: { p_itens: Json; p_processo_id: string }
        Returns: Json
      }
      fin_arq_categoria_auto: {
        Args: { _mime: string; _nome: string }
        Returns: string
      }
      finalizar_implantacao_cadastro: {
        Args: { p_impl: string }
        Returns: string
      }
      gerar_codigo_contrato_processo: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      gerar_feriados_ano: { Args: { _ano: number }; Returns: undefined }
      gerar_primeira_cobranca_financeira: {
        Args: { p_empresa_id: string }
        Returns: number
      }
      get_avaliacao_envio_por_token: {
        Args: { p_token: string }
        Returns: {
          data_resposta: string
          empresa_id: string
          empresa_nome: string
          executiva_nome: string
          formulario_id: string
          id: string
          mes_referencia: string
        }[]
      }
      get_avaliacao_formulario_por_token: {
        Args: { p_token: string }
        Returns: {
          id: string
          instrucoes: string
          perguntas: Json
          tipo: string
          titulo: string
        }[]
      }
      get_avaliacao_plantao_detalhes_por_token: {
        Args: { p_token: string }
        Returns: Json
      }
      get_avaliacao_plantao_por_token: {
        Args: { p_token: string }
        Returns: {
          empresa_nome: string
          formulario_id: string
          id: string
          instrucoes: string
          perguntas: Json
          titulo: string
          unidade: string
        }[]
      }
      get_cadastro_workload: {
        Args: Record<PropertyKey, never>
        Returns: {
          display_name: string
          empresas: number
          implantacoes: number
          user_id: string
        }[]
      }
      get_coleta_por_token: { Args: { p_token: string }; Returns: Json }
      get_comum_users_empresa_count: {
        Args: Record<PropertyKey, never>
        Returns: {
          display_name: string
          empresa_count: number
          empresa_count_atual: number
          user_id: string
        }[]
      }
      get_email_by_username: { Args: { _username: string }; Returns: string }
      get_minha_corretora: {
        Args: Record<PropertyKey, never>
        Returns: {
          corretora_id: string
          nome: string
          portal_ativo: boolean
          portal_secoes: Json
        }[]
      }
      get_my_username: { Args: Record<PropertyKey, never>; Returns: string }
      get_pesquisa_por_token: { Args: { p_token: string }; Returns: Json }
      get_user_display_names: {
        Args: { _ids: string[] }
        Returns: {
          display_name: string
          user_id: string
        }[]
      }
      gravar_relatorio_cliente: {
        Args: {
          p_fonte: string
          p_hash: string
          p_nome: string
          p_path: string
          p_tamanho: number
          p_usuario?: string
        }
        Returns: Json
      }
      has_any_role: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_uea_access: {
        Args: { _nivel: string; _user_id: string }
        Returns: boolean
      }
      inscrever_coleta: {
        Args: {
          p_consentimento: boolean
          p_cpf: string
          p_nascimento: string
          p_nome: string
          p_setor: string
          p_telefone: string
          p_token: string
        }
        Returns: Json
      }
      integracao_contratos_suspensos: {
        Args: { p_competencia: string }
        Returns: Json
      }
      integracao_historico_movimentacao: {
        Args: { p_id: string }
        Returns: Json
      }
      integracao_listar_anexos: {
        Args: { p_movimentacao_id: string }
        Returns: Json
      }
      integracao_listar_movimentacoes: {
        Args: {
          p_after_id?: string
          p_cnpj?: string
          p_competencia: string
          p_contrato?: string
          p_limit?: number
          p_periodo?: string
          p_status?: string
          p_tipo_contrato?: string
        }
        Returns: Json
      }
      integracao_obter_movimentacao: { Args: { p_id: string }; Returns: Json }
      integracao_resumo_periodos: {
        Args: { p_competencia: string; p_tipo_contrato?: string }
        Returns: Json
      }
      is_admin_interno: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_saude_editor: { Args: { _uid: string }; Returns: boolean }
      is_saude_reader: { Args: { _uid: string }; Returns: boolean }
      liberar_reajuste_financeiro: {
        Args: { p_id: string }
        Returns: undefined
      }
      listar_responsaveis_cadastro: {
        Args: Record<PropertyKey, never>
        Returns: {
          display_name: string
          user_id: string
          username: string
        }[]
      }
      map_implantacao_processo: {
        Args: { p_status: string }
        Returns: {
          proxima_acao: string
          setor: string
          status: string
        }[]
      }
      marcar_prioridade_maxima: {
        Args: { p_empresa_id: string; p_motivo: string; p_observacoes?: string }
        Returns: string
      }
      nfse_central_candidatos: {
        Args: { _cnpj: string }
        Returns: {
          cnpj: string
          empresa_id: string
          origem: string
        }[]
      }
      nfse_central_reservar: {
        Args: { _lote: number }
        Returns: {
          anexo_financeiro_id: string | null
          chave_acesso: string
          chave_validacao: string | null
          cnpj_prestador: string
          cnpj_tomador: string
          competencia_fiscal: string | null
          created_at: string
          diferenca_centavos: number | null
          documento_origem_id: string | null
          emitida_em: string
          entrega_id: string
          estado: string
          faturamento_revisao: string | null
          gerador_versao: string | null
          homologacao: boolean
          id: string
          motivo: string | null
          movimentacao_destino_id: string | null
          movimentacao_sugerida_id: string | null
          nome_arquivo: string | null
          numero_nfse: string | null
          origem: string
          pdf_sha256: string
          pdf_tamanho_bytes: number
          pdf_tipo: string | null
          proxima_tentativa_em: string
          reservado_ate: string | null
          status_observado: string | null
          storage_path: string | null
          tentativas: number
          updated_at: string
          validacao: Json | null
          validado_em: string | null
          validado_por: string | null
          validador_versao: string | null
          valor_excel_centavos: number | null
          valor_pdf_centavos: number | null
        }[]
        SetofOptions: {
          from: "*"
          to: "nfse_recebimentos"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      nfse_central_revisao: { Args: { _mov: string }; Returns: string }
      nfse_central_vincular: {
        Args: {
          _nome: string
          _recebimento: string
          _revisao: string
          _storage_path: string
          _tamanho: number
        }
        Returns: Json
      }
      plantao_do_usuario: {
        Args: { _plantao_id: string; _user_id: string }
        Returns: boolean
      }
      processar_avaliacoes_envios: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      processar_contratos_suspensos: {
        Args: { p_empresa_id?: string }
        Returns: Json
      }
      processar_retorno_ferias: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      reatribuir_ferias_empresa: {
        Args: { p_fce_id: string; p_new_user_id: string }
        Returns: Json
      }
      registrar_ciencia_cirurgia: {
        Args: { _notificacao_id: string; _observacao: string }
        Returns: undefined
      }
      registrar_documento_fechamento: {
        Args: {
          p_competencia: string
          p_contrato: string
          p_empresa: string
          p_mime: string
          p_movimentacao: string
          p_nome: string
          p_path: string
          p_periodo: string
          p_substituir?: boolean
          p_tamanho: number
          p_tipo: string
          p_usuario: string
        }
        Returns: string
      }
      registrar_envio_empresa_arquivos: {
        Args: {
          p_envio_id: string
          p_itens: Json
          p_nome: string
          p_usuario: string
        }
        Returns: undefined
      }
      registrar_envio_relatorio_concluido: {
        Args: {
          p_cc: string
          p_contrato: string
          p_destinatarios: string
          p_envio_id: string
          p_movimentacoes: string[]
          p_nome: string
          p_principal: string
          p_usuario: string
        }
        Returns: undefined
      }
      registrar_evento_email: {
        Args: { p_agente: string; p_tipo: string; p_token: string }
        Returns: string
      }
      registrar_movimentacao_processo:
        | {
            Args: {
              p_acao: string
              p_detalhes?: Json
              p_observacao?: string
              p_processo_id: string
              p_responsavel_id?: string
              p_responsavel_nome?: string
              p_resultado_novo?: string
              p_setor_destino?: string
              p_status_novo?: string
            }
            Returns: string
          }
        | {
            Args: {
              p_acao: string
              p_detalhes?: Json
              p_observacao?: string
              p_processo_id: string
              p_proxima_acao?: string
              p_responsavel_id?: string
              p_responsavel_nome?: string
              p_resultado_novo?: string
              p_setor_destino?: string
              p_status_detalhado?: string
              p_status_novo?: string
            }
            Returns: string
          }
      rejeitar_implantacao: {
        Args: { p_impl: string; p_motivo: string }
        Returns: string
      }
      rejeitar_reajuste: {
        Args: { p_id: string; p_motivo: string }
        Returns: undefined
      }
      remover_contrato_grupo: {
        Args: { p_vinculo_id: string }
        Returns: undefined
      }
      remover_prioridade_maxima: {
        Args: { p_empresa_id: string; p_motivo_remocao?: string }
        Returns: undefined
      }
      reservar_sync_cirurgias: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      responder_avaliacao_plantao_com_executiva_por_token: {
        Args: {
          p_comentario: string
          p_data_atendimento: string
          p_executiva_informada?: string
          p_nota_media: number
          p_respostas: Json
          p_token: string
          p_unidade: string
        }
        Returns: string
      }
      responder_avaliacao_plantao_por_token: {
        Args: {
          p_comentario: string
          p_data_atendimento: string
          p_nota_media: number
          p_respostas: Json
          p_token: string
          p_unidade: string
        }
        Returns: string
      }
      responder_avaliacao_por_token: {
        Args: {
          p_comentario: string
          p_executiva_informada?: string
          p_nota_media: number
          p_respostas: Json
          p_token: string
        }
        Returns: string
      }
      responder_avaliacao_publica: {
        Args: {
          p_comentario: string
          p_formulario_id: string
          p_nome_empresa: string
          p_nome_executiva: string
          p_nota_media: number
          p_respostas: Json
        }
        Returns: string
      }
      responder_pesquisa_por_token:
        | { Args: { p_respostas: Json; p_token: string }; Returns: string }
        | {
            Args: { p_empresa?: string; p_respostas: Json; p_token: string }
            Returns: string
          }
        | {
            Args: {
              p_empresa?: string
              p_respostas: Json
              p_teste?: boolean
              p_token: string
            }
            Returns: string
          }
      resumo_financeiro_arquivos: {
        Args: Record<PropertyKey, never>
        Returns: {
          categoria: string
          empresa_id: string
          total: number
        }[]
      }
      robo_resolver_usuario: {
        Args: { p_username: string }
        Returns: {
          display_name: string
          user_id: string
          username: string
        }[]
      }
      robo_status_faturamento: { Args: { p_mov: string }; Returns: string }
      salvar_programacao_anual: {
        Args: { p_ano: number; p_itens: Json }
        Returns: {
          ano: number
          atualizado_por: string | null
          atualizado_por_nome: string | null
          cor_hex: string
          cor_nome: string
          created_at: string
          descricao: string
          id: string
          mes: number
          secao: string
          tema: string
          titulo: string
          updated_at: string
          versao: number
        }[]
        SetofOptions: {
          from: "*"
          to: "palestras_programacao_anual"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      set_lock_password: {
        Args: { _lock_key: string; _new_password: string }
        Returns: undefined
      }
      simular_redistribuicao_ferias: {
        Args: { p_user_id: string }
        Returns: Json
      }
      solicitar_correcao_implantacao: {
        Args: { p_impl: string; p_motivo: string }
        Returns: string
      }
      solicitar_reajuste: { Args: { p_empresa_id: string }; Returns: string }
      status_faturamento_competencia: {
        Args: { p_mes: string }
        Returns: {
          data_envio_nota: string
          empresa_id: string
          faturamento_por: string
          periodo: string
          status: string
        }[]
      }
      tem_movimentacao_pendente: {
        Args: { p_empresa_id: string }
        Returns: boolean
      }
      uber_confirmar_importacao: {
        Args: { p_arquivos: Json; p_linhas: Json; p_lote: string }
        Returns: Json
      }
      uber_desfazer_importacao: { Args: { p_lote: string }; Returns: number }
      uber_responsaveis_importacao: {
        Args: Record<PropertyKey, never>
        Returns: {
          nome: string
        }[]
      }
      user_pode_ver_empresa: { Args: { _empresa: string }; Returns: boolean }
      verify_lock_password: {
        Args: { _lock_key: string; _password: string }
        Returns: boolean
      }
      vincular_empresas_por_responsavel: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
    }
    Enums: {
      acao_preventiva_status:
        | "a_confirmar"
        | "confirmado"
        | "concluido"
        | "cancelado"
      acao_preventiva_tipo: "sinais_vitais" | "preventivo" | "psa"
      acao_saude_status: "agendada" | "em_andamento" | "concluida" | "cancelada"
      acao_saude_tipo:
        | "triagem"
        | "palestra"
        | "preventiva"
        | "bioimpedancia"
        | "outro"
      agendamento_plantao_status:
        | "a_confirmar"
        | "confirmado"
        | "concluido"
        | "cancelado"
      app_role:
        | "admin"
        | "comum"
        | "executivo"
        | "visualizacao"
        | "enfermeira"
        | "financeiro"
        | "diretora"
        | "vendas"
        | "administradoras"
        | "coordenadora"
        | "diretora_saude"
        | "executivo_externo"
        | "admin_interno"
        | "tec_enfermagem"
      bloqueio_periodo: "dia_todo" | "manha" | "tarde" | "horario"
      ferias_empresa_status:
        | "pendente_inicio"
        | "redistribuida"
        | "aguardando_fechamento"
        | "retornada"
      ferias_status:
        | "programada"
        | "em_andamento"
        | "encerrada"
        | "aguardando_retorno_contratos"
      implantacao_status:
        | "em_implantacao"
        | "aguardando_documentos"
        | "em_validacao"
        | "implantado"
        | "pendente_ajuste"
        | "documentacao_pendente"
        | "em_analise_diretoria"
        | "aprovado_diretoria"
        | "enviado_cadastro"
        | "rejeitado"
        | "necessita_correcao"
      palestra_status: "a_confirmar" | "confirmado" | "concluido" | "cancelado"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      acao_preventiva_status: [
        "a_confirmar",
        "confirmado",
        "concluido",
        "cancelado",
      ],
      acao_preventiva_tipo: ["sinais_vitais", "preventivo", "psa"],
      acao_saude_status: ["agendada", "em_andamento", "concluida", "cancelada"],
      acao_saude_tipo: [
        "triagem",
        "palestra",
        "preventiva",
        "bioimpedancia",
        "outro",
      ],
      agendamento_plantao_status: [
        "a_confirmar",
        "confirmado",
        "concluido",
        "cancelado",
      ],
      app_role: [
        "admin",
        "comum",
        "executivo",
        "visualizacao",
        "enfermeira",
        "financeiro",
        "diretora",
        "vendas",
        "administradoras",
        "coordenadora",
        "diretora_saude",
        "executivo_externo",
        "admin_interno",
        "tec_enfermagem",
      ],
      bloqueio_periodo: ["dia_todo", "manha", "tarde", "horario"],
      ferias_empresa_status: [
        "pendente_inicio",
        "redistribuida",
        "aguardando_fechamento",
        "retornada",
      ],
      ferias_status: [
        "programada",
        "em_andamento",
        "encerrada",
        "aguardando_retorno_contratos",
      ],
      implantacao_status: [
        "em_implantacao",
        "aguardando_documentos",
        "em_validacao",
        "implantado",
        "pendente_ajuste",
        "documentacao_pendente",
        "em_analise_diretoria",
        "aprovado_diretoria",
        "enviado_cadastro",
        "rejeitado",
        "necessita_correcao",
      ],
      palestra_status: ["a_confirmar", "confirmado", "concluido", "cancelado"],
    },
  },
} as const
