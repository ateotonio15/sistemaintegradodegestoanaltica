import type { ClassificacaoBI } from '../plantao-bi';
export const MOTIVOS_BI = ['Consulta com especialista','Dificuldade com o app Samel','Exames','Guia de autorização','Alteração cadastral','Agendamento em telemedicina','Reclamação (vaga/encaixe)','Outros'];
export const ESPECIALIDADES_BI = ['Ortopedia','Endocrinologia','Ginecologia','Saúde mental (psiquiatria, psicologia, neuropsicologia)','Cirurgias','Urologia','Oncologia','Neuropediatria','Dermatologia','Cardiologia','Outras especialidades'];
export function classificarBI(motivo:string|null, especialidade:string|null, origem:string|null):ClassificacaoBI {
  if(origem!=='manual'||!motivo||!MOTIVOS_BI.includes(motivo))return {assunto:'Não classificado',natureza:'Não classificado',origem:origem==='ia'?'IA — aguardando validação':'Sem validação'};
  const natureza:Record<string,string>={'Consulta com especialista':'Consultas','Dificuldade com o app Samel':'Suporte/App','Exames':'Exames','Guia de autorização':'Autorização/Guia','Alteração cadastral':'Cadastro','Agendamento em telemedicina':'Consultas','Reclamação (vaga/encaixe)':'Acesso/Reclamação','Outros':'Outros'};
  const assunto=motivo==='Consulta com especialista'?(especialidade&&ESPECIALIDADES_BI.includes(especialidade)?especialidade:'Outras especialidades'):motivo==='Dificuldade com o app Samel'?'Acesso ao aplicativo':motivo;
  return {assunto,natureza:natureza[motivo]??'Outros',origem:'Validação humana'};
}
export function podeExportarCompletoBI(roles:string[]){return roles.includes('admin')||roles.includes('executivo');}
