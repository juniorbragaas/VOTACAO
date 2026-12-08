import { ConsultaSalva } from '../domain/types';

export function escaparSqlString(valor: string): string {
  return valor.replace(/\r\n/g, '\n').replace(/'/g, "''");
}

export function gerarSqlBackupConsultas(
  consultas: ConsultaSalva[],
  dataGeracao: Date = new Date()
): string {
  const ordenadas = [...consultas].sort((a, b) => a.Id - b.Id);
  const dataFormatada = dataGeracao.toLocaleString('pt-BR');

  const linhas: string[] = [
    '-- ============================================================================',
    '-- BACKUP DA TABELA DE CONSULTAS - AVALIAÇÃO DE MODELOS',
    `-- Gerado em: ${dataFormatada}`,
    `-- Total de registros: ${ordenadas.length}`,
    '-- ============================================================================',
    '',
    '-- Estrutura de referência da tabela Consultas:',
    '-- CREATE TABLE Consultas (Id INTEGER PRIMARY KEY, Titulo TEXT NOT NULL, SQL TEXT NOT NULL);',
    '',
  ];

  for (const consulta of ordenadas) {
    const tituloEscapado = escaparSqlString(consulta.Titulo);
    const sqlEscapado = escaparSqlString(consulta.SQL);
    linhas.push(`-- Consulta ID ${consulta.Id}: ${consulta.Titulo.replace(/[\r\n]+/g, ' ')}`);
    linhas.push(
      `INSERT INTO Consultas (Id, Titulo, SQL) VALUES (${consulta.Id}, '${tituloEscapado}', '${sqlEscapado}');`
    );
    linhas.push('');
  }

  return linhas.join('\n');
}

export function gerarNomeArquivoBackupConsultas(dataGeracao: Date = new Date()): string {
  const yyyy = dataGeracao.getFullYear();
  const mm = String(dataGeracao.getMonth() + 1).padStart(2, '0');
  const dd = String(dataGeracao.getDate()).padStart(2, '0');
  const hh = String(dataGeracao.getHours()).padStart(2, '0');
  const min = String(dataGeracao.getMinutes()).padStart(2, '0');
  const ss = String(dataGeracao.getSeconds()).padStart(2, '0');
  return `backup_consultas_${yyyy}-${mm}-${dd}_${hh}-${min}-${ss}.sql`;
}

export function baixarBackupConsultasSql(consultas: ConsultaSalva[]): {
  arquivo: string;
  conteudo: string;
  totalRegistros: number;
} {
  const agora = new Date();
  const conteudo = gerarSqlBackupConsultas(consultas, agora);
  const arquivo = gerarNomeArquivoBackupConsultas(agora);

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
    totalRegistros: consultas.length,
  };
}
