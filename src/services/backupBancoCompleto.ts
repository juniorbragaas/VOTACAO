import { DatabaseState } from '../domain/types';
import { escaparSqlString } from './backupConsultas';
import { descreverConexaoAtiva, loadConexaoConfig } from './conexaoConfig';
import { loadDb } from './database';

export interface ResumoBackupBanco {
  participantes: number;
  jurados: number;
  criterios: number;
  votos: number;
  auditoria: number;
  consultas: number;
  totalRegistros: number;
}

export function contarRegistrosBanco(state: DatabaseState): ResumoBackupBanco {
  const participantes = state.Participantes.length;
  const jurados = state.Jurados.length;
  const criterios = state.Criterios.length;
  const votos = state.Voto.length;
  const auditoria = state.Auditoria.length;
  const consultas = state.Consultas.length;

  return {
    participantes,
    jurados,
    criterios,
    votos,
    auditoria,
    consultas,
    totalRegistros: participantes + jurados + criterios + votos + auditoria + consultas,
  };
}

function sqlTexto(valor: string): string {
  return `'${escaparSqlString(valor)}'`;
}

export function gerarSqlBackupBancoCompleto(
  state: DatabaseState,
  opcoes?: {
    dataGeracao?: Date;
    descricaoConexao?: string;
  }
): string {
  const dataGeracao = opcoes?.dataGeracao ?? new Date();
  const dataFormatada = dataGeracao.toLocaleString('pt-BR');
  const resumo = contarRegistrosBanco(state);
  const conexaoInfo = opcoes?.descricaoConexao ?? 'Armazenamento Local Conectado';

  const participantes = [...state.Participantes].sort((a, b) => a.Id - b.Id);
  const jurados = [...state.Jurados].sort((a, b) => a.Id - b.Id);
  const criterios = [...state.Criterios].sort((a, b) => a.Id - b.Id);
  const votos = [...state.Voto].sort((a, b) => a.Id - b.Id);
  const auditoria = [...state.Auditoria].sort((a, b) => a.Id - b.Id);
  const consultas = [...state.Consultas].sort((a, b) => a.Id - b.Id);

  const linhas: string[] = [
    '-- ============================================================================',
    '-- BACKUP COMPLETO DO BANCO DE DADOS - AVALIAÇÃO DE MODELOS (VOTACAO)',
    `-- Gerado em: ${dataFormatada}`,
    `-- Conexão ativa: ${conexaoInfo}`,
    `-- Registros: Participantes=${resumo.participantes}, Jurados=${resumo.jurados}, Criterios=${resumo.criterios}, Voto=${resumo.votos}, Auditoria=${resumo.auditoria}, Consultas=${resumo.consultas} (Total: ${resumo.totalRegistros})`,
    '-- ============================================================================',
    '',
    'CREATE TABLE IF NOT EXISTS Participantes (Id INTEGER PRIMARY KEY AUTOINCREMENT, Nome TEXT NOT NULL, DataNascimento TEXT NOT NULL, Categoria INTEGER NOT NULL);',
    'CREATE TABLE IF NOT EXISTS Jurados (Id INTEGER PRIMARY KEY AUTOINCREMENT, Nome TEXT NOT NULL, Descricao TEXT NOT NULL);',
    'CREATE TABLE IF NOT EXISTS Criterios (Id INTEGER PRIMARY KEY AUTOINCREMENT, Nome TEXT NOT NULL);',
    'CREATE TABLE IF NOT EXISTS Voto (Id INTEGER PRIMARY KEY AUTOINCREMENT, IdJurado INTEGER NOT NULL, IdParticipante INTEGER NOT NULL, IdCriterio INTEGER NOT NULL, Nota INTEGER NOT NULL);',
    'CREATE TABLE IF NOT EXISTS Auditoria (Id INTEGER PRIMARY KEY AUTOINCREMENT, Acao TEXT NOT NULL, Detalhes TEXT NOT NULL, Usuario TEXT NOT NULL, DataHora TEXT NOT NULL);',
    'CREATE TABLE IF NOT EXISTS Consultas (Id INTEGER PRIMARY KEY AUTOINCREMENT, Titulo TEXT NOT NULL, SQL TEXT NOT NULL);',
    '',
    'BEGIN TRANSACTION;',
    '',
    '-- Limpeza prévia para restauração completa sem conflitos de chave',
    'DELETE FROM Voto;',
    'DELETE FROM Auditoria;',
    'DELETE FROM Consultas;',
    'DELETE FROM Criterios;',
    'DELETE FROM Jurados;',
    'DELETE FROM Participantes;',
    '',
    `-- 1. Participantes (${participantes.length})`,
  ];

  for (const p of participantes) {
    linhas.push(
      `INSERT INTO Participantes (Id, Nome, DataNascimento, Categoria) VALUES (${p.Id}, ${sqlTexto(p.Nome)}, ${sqlTexto(p.DataNascimento)}, ${p.Categoria});`
    );
  }

  linhas.push('', `-- 2. Jurados (${jurados.length})`);
  for (const j of jurados) {
    linhas.push(
      `INSERT INTO Jurados (Id, Nome, Descricao) VALUES (${j.Id}, ${sqlTexto(j.Nome)}, ${sqlTexto(j.Descricao)});`
    );
  }

  linhas.push('', `-- 3. Criterios (${criterios.length})`);
  for (const c of criterios) {
    linhas.push(`INSERT INTO Criterios (Id, Nome) VALUES (${c.Id}, ${sqlTexto(c.Nome)});`);
  }

  linhas.push('', `-- 4. Voto (${votos.length})`);
  for (const v of votos) {
    linhas.push(
      `INSERT INTO Voto (Id, IdJurado, IdParticipante, IdCriterio, Nota) VALUES (${v.Id}, ${v.IdJurado}, ${v.IdParticipante}, ${v.IdCriterio}, ${v.Nota});`
    );
  }

  linhas.push('', `-- 5. Auditoria (${auditoria.length})`);
  for (const a of auditoria) {
    linhas.push(
      `INSERT INTO Auditoria (Id, Acao, Detalhes, Usuario, DataHora) VALUES (${a.Id}, ${sqlTexto(a.Acao)}, ${sqlTexto(a.Detalhes)}, ${sqlTexto(a.Usuario)}, ${sqlTexto(a.DataHora)});`
    );
  }

  linhas.push('', `-- 6. Consultas (${consultas.length})`);
  for (const q of consultas) {
    linhas.push(
      `INSERT INTO Consultas (Id, Titulo, SQL) VALUES (${q.Id}, ${sqlTexto(q.Titulo)}, ${sqlTexto(q.SQL)});`
    );
  }

  linhas.push('', 'COMMIT;', '');

  return linhas.join('\n');
}

export function gerarNomeArquivoBackupBancoCompleto(dataGeracao: Date = new Date()): string {
  const yyyy = dataGeracao.getFullYear();
  const mm = String(dataGeracao.getMonth() + 1).padStart(2, '0');
  const dd = String(dataGeracao.getDate()).padStart(2, '0');
  const hh = String(dataGeracao.getHours()).padStart(2, '0');
  const min = String(dataGeracao.getMinutes()).padStart(2, '0');
  const ss = String(dataGeracao.getSeconds()).padStart(2, '0');
  return `backup_banco_completo_${yyyy}-${mm}-${dd}_${hh}-${min}-${ss}.sql`;
}

export function baixarBackupBancoCompletoSql(): {
  arquivo: string;
  conteudo: string;
  resumo: ResumoBackupBanco;
} {
  const agora = new Date();
  const state = loadDb();
  const resumo = contarRegistrosBanco(state);
  const descricaoConexao = descreverConexaoAtiva(loadConexaoConfig());
  const conteudo = gerarSqlBackupBancoCompleto(state, {
    dataGeracao: agora,
    descricaoConexao,
  });
  const arquivo = gerarNomeArquivoBackupBancoCompleto(agora);

  const blob = new Blob([conteudo], { type: 'application/sql;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = arquivo;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return {
    arquivo,
    conteudo,
    resumo,
  };
}
